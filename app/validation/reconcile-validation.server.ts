import type { Admin } from "../admin-graphql";
import type { AppErrorCode } from "../app-error";
import type { Entitlement } from "../config";
import { configWithEntitlement, entitlementDiffers, validationInput } from "./domain";
import { repairDuplicateValidations, type DuplicateRepair } from "./duplicates.server";
import { withValidationLock } from "./lock.server";
import { markValidationEnabledSince } from "./repository.server";
import {
  UPDATE_VALIDATION,
  duplicateValidationError,
  mutationError,
  queryContext,
  readValidationReadback,
  validationsForApp,
} from "./shopify.server";
import type { MutationResult, Validation } from "./types";

type ValidationInventoryPhase = {
  errorCode: AppErrorCode | null;
  matches: Validation[];
  retryable: boolean;
  validation: Validation | undefined;
  repair?: DuplicateRepair;
};

export async function reconcileValidationInventory(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  nodes: Validation[],
): Promise<ValidationInventoryPhase> {
  let matches = validationsForApp(nodes);
  let repair: DuplicateRepair | undefined;
  let locked = false;

  if (matches.length > 1) {
    try {
      const repaired = await repairDuplicateValidations(admin, db, shopDomain, matches);
      matches = repaired.matches;
      repair = repaired.repair;
      locked = !repaired.acquired;
    } catch {
      // Senza riparazione resta il fail-open sull'ultima lettura certa.
    }
  }

  if (!locked && matches.length > 1 && matches.some(({ enabled }) => enabled)) {
    try {
      await disableDuplicateValidations(admin, db, shopDomain, matches);
      matches = (await readValidationReadback(admin)) ?? matches;
    } catch {
      // Il banner operativo resta disponibile usando l'ultima lettura certa.
    }
  }

  const validation = matches.length === 1 ? matches[0] : undefined;
  const errorCode = duplicateValidationError(matches) ?? (locked ? "validation_locked" : null);

  return {
    errorCode,
    matches,
    retryable: locked,
    validation,
    ...(repair?.deleted && validation ? { repair } : {}),
  };
}

export async function reconcileValidationEntitlement(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  phase: ValidationInventoryPhase,
  entitlement: Entitlement,
): Promise<ValidationInventoryPhase> {
  let { errorCode, matches, retryable, validation } = phase;
  // D-242: dopo la riparazione di un duplicato il controllo torna attivo solo con un diritto.
  const enable = Boolean(
    phase.repair?.restoreEnabled &&
    validation &&
    !validation.enabled &&
    entitlement.kind !== "none",
  );
  if (
    !validation ||
    (!enable && !entitlementDiffers(validation.metafield?.jsonValue, entitlement))
  ) {
    return phase;
  }

  const write = await writeEntitlement(admin, db, shopDomain, validation, entitlement, enable);

  if (!write.acquired) {
    return { ...phase, errorCode: "validation_locked", retryable: true };
  }

  const readback = await readValidationReadback(admin);
  if (readback !== null) {
    matches = readback;
    validation = readback.length === 1 ? readback[0] : undefined;
    errorCode = duplicateValidationError(readback) ?? errorCode;
  }
  if (write.result === "validation_locked") {
    errorCode ??= "validation_locked";
    retryable = true;
  } else if (write.result) {
    errorCode ??= "entitlement_write_failed";
  } else if (
    readback === null ||
    entitlementDiffers(validation?.metafield?.jsonValue, entitlement)
  ) {
    errorCode ??= "entitlement_readback_failed";
  }

  return { ...phase, errorCode, matches, retryable, validation };
}

type EntitlementWriteResult = "entitlement_write_failed" | "validation_locked" | null;

function writeEntitlement(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  validation: Validation,
  entitlement: Entitlement,
  enable: boolean,
) {
  return withValidationLock<EntitlementWriteResult>(db, shopDomain, async (heartbeat) => {
    const context = await queryContext(admin);
    const current = validationsForApp(context.validations.nodes).find(
      ({ id }) => id === validation.id,
    );
    if (!current) return "entitlement_write_failed";
    if (!(await heartbeat.isHeld())) return "validation_locked";

    const enabled = current.enabled || enable;
    const config = configWithEntitlement(current.metafield?.jsonValue, entitlement);
    const response = await admin.graphql(UPDATE_VALIDATION, {
      variables: {
        id: current.id,
        validation: validationInput(enabled, enable ? { ...config, enabled } : config),
      },
    });
    const result = (await response.json()) as MutationResult;
    if (mutationError(result, "validationUpdate")) return "entitlement_write_failed";
    if (enable && !current.enabled) await markValidationEnabledSince(db, shopDomain);
    return null;
  }).catch(() => ({ acquired: true as const, result: "entitlement_write_failed" as const }));
}

async function disableDuplicateValidations(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  validations: Validation[],
) {
  return withValidationLock(db, shopDomain, async (heartbeat) => {
    for (const { id, enabled } of validations) {
      if (!enabled) continue;
      // Le mutation restano seriali: ogni scrittura parte solo se la lease è ancora nostra.
      // react-doctor-disable-next-line react-doctor/async-await-in-loop
      if (!(await heartbeat.isHeld())) throw new Error("Validation lock persa");
      try {
        const response = await admin.graphql(UPDATE_VALIDATION, {
          variables: { id, validation: validationInput(false) },
        });
        await response.json();
      } catch {
        // Il readback aggrega l'esito; un duplicato guasto non impedisce gli altri tentativi.
      }
    }
  });
}
