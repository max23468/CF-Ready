import type { Admin } from "../admin-graphql";
import type { AppErrorCode } from "../app-error";
import type { Rules } from "../config";
import type { ValidationLockHeartbeat } from "../validation/lock.server";
import {
  automaticFiscalSlots,
  findStoredSlot,
  matchesLastWrite,
  translationInput,
  checkoutLabelsError,
} from "./decisions";
import {
  checkoutLabelValuesMatch,
  proposedLabelForSlot,
  type CheckoutLabelSlot,
  type CheckoutLabelsSnapshot,
  type StoredCheckoutLabelSlot,
} from "./domain";
import {
  readStoredCheckoutLabelSlots,
  claimCheckoutLabelSlot,
  saveCheckoutLabelWrite,
} from "./repository.server";
import {
  readCheckoutLabels,
  registerCheckoutLabelTranslations,
  removeCheckoutLabelTranslation,
} from "./shopify.server";

type SlotWrite = { slot: CheckoutLabelSlot; target: string };

export async function writeClaimedSlots(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  resourceId: string,
  writes: SlotWrite[],
) {
  await registerCheckoutLabelTranslations(
    admin,
    resourceId,
    writes.map(({ slot, target }) => translationInput(slot, target)),
  );
  await Promise.all(
    writes.map(({ slot, target }) => saveCheckoutLabelWrite(db, shopDomain, slot, target)),
  );
}

export async function synchronizeFiscalPhase(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  initialSnapshot: CheckoutLabelsSnapshot,
  rules: Rules,
  epoch: string,
  phase: "before_validation" | "after_validation",
  heartbeat: ValidationLockHeartbeat,
): Promise<{ ok: true; written: boolean } | { ok: false; errorCode: AppErrorCode }> {
  let snapshot = initialSnapshot;
  let written = false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const stored = await readStoredCheckoutLabelSlots(db, shopDomain);
      const writes = automaticFiscalSlots(snapshot.slots).filter((slot) =>
        phase === "before_validation"
          ? rules[slot.name] === "required_validated"
          : rules[slot.name] !== "required_validated",
      );
      const pending = new Map<string, SlotWrite[]>();
      for (const slot of writes) {
        if (!(await heartbeat.isHeld())) {
          return { ok: false, errorCode: "validation_locked" };
        }
        const previous = findStoredSlot(stored, slot);
        if (previous?.managementEpoch === epoch && !matchesLastWrite(slot.currentValue, previous)) {
          return { ok: false, errorCode: "checkout_labels_conflict" };
        }

        if (rules[slot.name] === "unmanaged") {
          if (previous?.managementEpoch !== epoch) continue;
          await restoreSlot(admin, db, shopDomain, slot, previous);
          written = true;
          continue;
        }

        const target = proposedLabelForSlot(slot, rules);
        if (!target || checkoutLabelValuesMatch(slot.currentValue, target)) continue;
        await claimCheckoutLabelSlot(db, shopDomain, slot, epoch);
        const group = pending.get(slot.resourceId) ?? [];
        group.push({ slot, target });
        pending.set(slot.resourceId, group);
      }
      for (const [resourceId, group] of pending) {
        if (!(await heartbeat.isHeld())) {
          return { ok: false, errorCode: "validation_locked" };
        }
        await writeClaimedSlots(admin, db, shopDomain, resourceId, group);
        written = true;
      }
      return { ok: true, written };
    } catch (error) {
      const errorCode = checkoutLabelsError(error);
      // Il digest Shopify scade se il testo sorgente cambia dopo la lettura: si rilegge una volta.
      if (errorCode !== "checkout_labels_stale_digest" || attempt === 1) {
        return { ok: false, errorCode };
      }
      try {
        snapshot = await readCheckoutLabels(admin);
      } catch (retryError) {
        return { ok: false, errorCode: checkoutLabelsError(retryError) };
      }
    }
  }
  return { ok: false, errorCode: "checkout_labels_partial_sync" };
}

export async function restoreOwnedFiscalLabels(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  snapshot: CheckoutLabelsSnapshot,
  epoch: string | null,
  heartbeat: ValidationLockHeartbeat,
) {
  if (!epoch) return { ok: true as const };
  try {
    const stored = await readStoredCheckoutLabelSlots(db, shopDomain);
    for (const slot of automaticFiscalSlots(snapshot.slots)) {
      const previous = findStoredSlot(stored, slot);
      if (previous?.managementEpoch !== epoch) continue;
      if (!matchesLastWrite(slot.currentValue, previous)) {
        return { ok: false as const, errorCode: "checkout_labels_conflict" as const };
      }
      if (!(await heartbeat.isHeld())) {
        return { ok: false as const, errorCode: "validation_locked" as const };
      }
      await restoreSlot(admin, db, shopDomain, slot, previous);
    }
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, errorCode: checkoutLabelsError(error) };
  }
}

async function restoreSlot(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  slot: CheckoutLabelSlot,
  previous: StoredCheckoutLabelSlot,
) {
  if (previous.originalPresent && previous.originalValue !== null) {
    await writeClaimedSlots(admin, db, shopDomain, slot.resourceId, [
      { slot, target: previous.originalValue },
    ]);
  } else {
    await removeCheckoutLabelTranslation(admin, slot);
    await saveCheckoutLabelWrite(db, shopDomain, slot, null);
  }
}
