import type { Admin } from "../admin-graphql";
import { parseAppErrorCode } from "../app-error";
import {
  readCommercialInputs,
  syncCommercialEntitlement,
} from "../billing/commercial-entitlement.server";
import { conversionCreditEstimate, localDate } from "../billing/domain";
import { convertSubscriptionToOneTime } from "../billing/plan-commands.server";
import { readLatestBillingConversion } from "../billing/repository.server";
import { readBilling } from "../billing/shopify.server";
import type { Entitlement } from "../config";
import { recordEvent } from "../events.server";
import { withValidationLock } from "./lock.server";
import {
  reconcileValidationEntitlement,
  reconcileValidationInventory,
} from "./reconcile-validation.server";
import { persistValidationState, readValidationStateRevision } from "./repository.server";
import { duplicateValidationError, queryContext, queryHomeSnapshot } from "./shopify.server";
import type { ReconcileTiming } from "./types";

export async function reconcile(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  options?: {
    prefetchBilling?: boolean;
    reportTiming?: ReconcileTiming;
    waitUntil?: (promise: Promise<unknown>) => void;
  },
) {
  const reportTiming = options?.reportTiming;
  // Il fence nasce prima della lettura Shopify: una scrittura successiva rende innocuo
  // l'eventuale completamento tardivo della persistenza affidata a waitUntil.
  const expectedRevision = options?.waitUntil
    ? await measureReconcile(reportTiming, "d1_validation_revision", () =>
        readValidationStateRevision(db, shopDomain),
      )
    : undefined;
  const readBillingTimed = async () => {
    const startedAt = performance.now();
    try {
      return { state: await readBilling(admin), error: null };
    } catch (error) {
      return { state: null, error };
    } finally {
      reportTiming?.("shopify_billing", performance.now() - startedAt);
    }
  };
  const contextStartedAt = performance.now();
  const snapshot = options?.prefetchBilling ? await queryHomeSnapshot(admin) : null;
  const { shop, validations } = snapshot ?? (await queryContext(admin));
  reportTiming?.(
    snapshot ? "shopify_snapshot" : "shopify_context",
    performance.now() - contextStartedAt,
  );
  const countryCode = shop.shopAddress.countryCodeV2;
  const today = localDate(shop.ianaTimezone);
  let validationPhase = await reconcileValidationInventory(
    admin,
    db,
    shopDomain,
    validations.nodes,
  );
  let { errorCode, retryable } = validationPhase;

  const commercialStartedAt = performance.now();
  const billingPromise = snapshot ? Promise.resolve(snapshot.billing) : readBillingTimed();
  const commercialInputs = await readCommercialInputs(db, shopDomain, today);
  reportTiming?.("d1_commercial", performance.now() - commercialStartedAt);
  const { trial, complimentary } = commercialInputs;
  let account = commercialInputs.account;
  let creditEstimate: number | null = null;
  let billingConfirmed = false;
  let complimentaryOperational = false;
  let entitlement: Entitlement = { kind: "none", validThrough: null };

  try {
    const initialBilling = await billingPromise;
    if (initialBilling.error) throw initialBilling.error;
    let state = initialBilling.state!;
    if (state.subscription) {
      creditEstimate = conversionCreditEstimate(state.subscription, shop.ianaTimezone, today);
    }

    if (state.oneTime && state.subscription) {
      const oneTimeGid = state.oneTime.id;
      const estimate = creditEstimate;
      const conversion = await withValidationLock(db, shopDomain, (heartbeat) =>
        convertSubscriptionToOneTime(admin, db, shopDomain, {
          heartbeat,
          creditEstimate: estimate,
          oneTimeGid,
        }),
      );

      if (!conversion.acquired) {
        errorCode ??= "validation_locked";
        retryable = true;
      } else {
        state = conversion.result.state;
        if (conversion.result.error) {
          errorCode ??= parseAppErrorCode(conversion.result.error) ?? "subscription_cancel_failed";
          retryable = true;
        }
      }
    }

    const commercial = await measureReconcile(reportTiming, "d1_commercial_sync", () =>
      syncCommercialEntitlement(db, shopDomain, {
        billing: state,
        inputs: commercialInputs,
        timeZone: shop.ianaTimezone,
        today,
      }),
    );
    account = commercial.account;
    billingConfirmed = true;
    complimentaryOperational = commercial.complimentaryOperational;
    entitlement = commercial.entitlement;
  } catch {
    // La cache resta disponibile alla UI, ma non sovrascrive l'entitlement live quando Shopify
    // non risponde: un errore temporaneo di lettura non deve spegnere il checkout dei clienti.
    account = commercialInputs.account;
    errorCode ??= "billing_read_failed";
    retryable = true;
  }

  if (billingConfirmed) {
    validationPhase = await measureReconcile(reportTiming, "validation_entitlement_sync", () =>
      reconcileValidationEntitlement(
        admin,
        db,
        shopDomain,
        { ...validationPhase, errorCode, retryable },
        entitlement,
      ),
    );
    ({ errorCode, retryable } = validationPhase);
  } else {
    entitlement = { kind: "none", validThrough: null };
  }
  const { matches, validation, repair } = validationPhase;
  if (repair && validation) {
    await recordEvent(db, {
      shopDomain,
      name: "validation_duplicates_repaired",
      class: "validation",
      metadata: {
        found_count: repair.found,
        deleted_count: repair.deleted,
        enabled: validation.enabled,
      },
    });
  }

  const validationEnabled =
    validation?.enabled ?? (matches.length > 1 && matches.some(({ enabled }) => enabled));
  retryable ||= duplicateValidationError(matches) === "duplicate_validations_active";
  const persistenceStartedAt = performance.now();
  const persistence = persistValidationState(db, shopDomain, {
    displayName: shop.name,
    countryCode,
    ianaTimezone: shop.ianaTimezone,
    partnerDevelopment: shop.plan.partnerDevelopment,
    validation,
    validationEnabled,
    errorCode,
    expectedRevision,
  });
  if (options?.waitUntil) {
    options.waitUntil(
      persistence.catch(() =>
        recordEvent(db, {
          shopDomain,
          name: "validation_state_persist_failed",
          class: "error",
          metadata: { error_code: "validation_state_persist_failed" },
        }),
      ),
    );
    reportTiming?.("d1_validation_schedule", performance.now() - persistenceStartedAt);
  } else {
    await persistence;
    reportTiming?.("d1_validation_state", performance.now() - persistenceStartedAt);
  }

  const conversionCredit = await readLatestBillingConversion(db, shopDomain);
  return {
    shopName: shop.name,
    countryCode,
    timeZone: shop.ianaTimezone,
    partnerDevelopment: shop.plan.partnerDevelopment,
    today,
    validation,
    validationEnabled,
    trial,
    account,
    complimentary: complimentaryOperational ? complimentary : null,
    entitlement,
    creditEstimate,
    conversionCredit,
    billingConfirmed,
    errorCode,
    retryable,
  };
}

async function measureReconcile<T>(
  reportTiming: ReconcileTiming | undefined,
  name: Parameters<ReconcileTiming>[0],
  operation: () => Promise<T>,
) {
  const startedAt = performance.now();
  try {
    return await operation();
  } finally {
    reportTiming?.(name, performance.now() - startedAt);
  }
}
