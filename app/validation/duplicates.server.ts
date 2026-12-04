import type { Admin } from "../admin-graphql";
import { CONFIG_SCHEMA_VERSION, readConfig } from "../config";
import { configurationSnapshot } from "../configuration-history.server";
import { recordEvent, recordedEventSql } from "../events.server";
import { isRecord } from "../primitives";
import { configHash, validationInput } from "./domain";
import { withValidationLock } from "./lock.server";
import {
  DELETE_VALIDATION,
  UPDATE_VALIDATION,
  mutationError,
  queryContext,
  readValidationReadback,
  validationsForApp,
} from "./shopify.server";
import type { MutationResult, Validation } from "./types";

type ConfigurationSnapshot = ReturnType<typeof configurationSnapshot>;

export type DuplicateRepair = {
  found: number;
  deleted: number;
  // Il controllo era attivo prima del duplicato: la fase del diritto lo riattiva se può.
  restoreEnabled: boolean;
};

// D-242: una regola aggiunta dal merchant in Impostazioni › Check-out usa la stessa Function.
// Si tiene la Validation configurata da CF Ready e si eliminano le altre, solo con il nostro
// handle; se l'eliminazione non è confermata resta il fail-open che le disattiva tutte.
export async function repairDuplicateValidations(
  admin: Admin,
  db: D1Database,
  shopDomain: string,
  matches: Validation[],
) {
  const [history, previous] = await Promise.all([
    readLatestSnapshot(db, shopDomain),
    readPreviousState(db, shopDomain),
  ]);
  const restoreEnabled = matches.some(({ enabled }) => enabled) || previous.enabled;
  const locked = await withValidationLock(db, shopDomain, async (heartbeat) => {
    // Una richiesta concorrente può aver già riparato: eventi solo da chi trova le copie.
    const current = validationsForApp((await queryContext(admin)).validations.nodes);
    if (current.length < 2) return { found: current.length, deleted: 0 };
    if (!previous.duplicateReported) {
      await recordEvent(db, {
        shopDomain,
        name: "validation_duplicates_detected",
        class: "validation",
        metadata: { found_count: current.length },
      });
    }
    const keeper = await chooseKeeper(current, history);
    let deleted = 0;
    for (const { id } of current) {
      if (id === keeper.id) continue;
      // Le mutation restano seriali: ogni eliminazione parte solo se la lease è ancora nostra.
      // react-doctor-disable-next-line react-doctor/async-await-in-loop
      if (!(await heartbeat.isHeld())) throw new Error("Validation lock persa");
      try {
        const response = await admin.graphql(DELETE_VALIDATION, { variables: { id } });
        const result = (await response.json()) as MutationResult;
        if (!mutationError(result, "validationDelete")) deleted += 1;
      } catch {
        // Il readback decide l'esito; una copia non eliminata riattiva il fail-open.
      }
    }
    if (!hasCfReadyConfig(keeper) && history && (await heartbeat.isHeld())) {
      await restoreConfiguration(admin, keeper, history).catch(() => undefined);
    }
    return { found: current.length, deleted };
  }).catch(() => ({ acquired: true as const, result: { found: matches.length, deleted: 0 } }));

  const readback = (await readValidationReadback(admin)) ?? matches;
  return {
    acquired: locked.acquired,
    matches: readback,
    repair: {
      found: locked.acquired ? locked.result.found : matches.length,
      deleted: locked.acquired ? locked.result.deleted : 0,
      restoreEnabled,
    } satisfies DuplicateRepair,
  };
}

export async function chooseKeeper(
  validations: Validation[],
  history: ConfigurationSnapshot | null,
) {
  const historyHash = history ? await configHash(history) : null;
  const ranked = await Promise.all(
    validations.map(async (validation) => {
      const configured = hasCfReadyConfig(validation);
      const current =
        configured && historyHash !== null
          ? (await configHash(
              configurationSnapshot(readConfig(validation.metafield?.jsonValue)),
            )) === historyHash
          : false;
      return { validation, configured, current, order: gidOrder(validation.id) };
    }),
  );
  ranked.sort(
    (left, right) =>
      Number(right.configured) - Number(left.configured) ||
      Number(right.current) - Number(left.current) ||
      (left.order < right.order ? -1 : left.order > right.order ? 1 : 0),
  );
  return ranked[0]!.validation;
}

function hasCfReadyConfig(validation: Validation) {
  const config = validation.metafield?.jsonValue;
  return isRecord(config) && config.schemaVersion === CONFIG_SCHEMA_VERSION;
}

// Gli ID Shopify crescono con la creazione: a parità di configurazione resta la più vecchia.
function gidOrder(id: string) {
  const digits = /(\d+)$/.exec(id)?.[1];
  return digits ? BigInt(digits) : BigInt(Number.MAX_SAFE_INTEGER) ** 2n;
}

async function restoreConfiguration(
  admin: Admin,
  keeper: Validation,
  history: ConfigurationSnapshot,
) {
  const config = {
    ...readConfig({ schemaVersion: CONFIG_SCHEMA_VERSION, ...history }),
    enabled: keeper.enabled,
  };
  const response = await admin.graphql(UPDATE_VALIDATION, {
    variables: { id: keeper.id, validation: validationInput(keeper.enabled, config) },
  });
  await response.json();
}

async function readLatestSnapshot(
  db: D1Database,
  shopDomain: string,
): Promise<ConfigurationSnapshot | null> {
  const row = await db
    .prepare(
      `SELECT h.rules_json, h.messages_json
         FROM configuration_history h
         JOIN shops s ON s.id = h.shop_id
        WHERE s.shop_domain = ?
        ORDER BY h.created_at DESC, h.id DESC
        LIMIT 1`,
    )
    .bind(shopDomain)
    .first<{ rules_json: string; messages_json: string }>();
  if (!row) return null;
  try {
    return configurationSnapshot(
      readConfig({
        schemaVersion: CONFIG_SCHEMA_VERSION,
        rules: JSON.parse(row.rules_json),
        messages: JSON.parse(row.messages_json),
      }),
    );
  } catch {
    return null;
  }
}

// Lo stato D1 precedente decide se il duplicato è nuovo e se il controllo era attivo: dopo il
// fail-open di una versione precedente le Validation risultano tutte spente.
async function readPreviousState(db: D1Database, shopDomain: string) {
  const row = await db
    .prepare(
      `SELECT a.validation_enabled, a.last_error_code, (
                SELECT event.event_name = 'validation_enabled'
                       OR json_extract(event.metadata_json, '$.enabled') = 1
                  FROM app_events event
                 WHERE event.shop_id = s.id
                   AND event.event_name IN (${recordedEventSql(
                     "validation_enabled",
                     "validation_disabled",
                     "validation_duplicates_repaired",
                   )})
                 ORDER BY event.occurred_at DESC, event.id DESC
                 LIMIT 1) AS last_enabled
         FROM shops s
         LEFT JOIN app_state a ON a.shop_id = s.id
        WHERE s.shop_domain = ?`,
    )
    .bind(shopDomain)
    .first<{
      validation_enabled: number | null;
      last_error_code: string | null;
      last_enabled: number | null;
    }>();
  return {
    enabled: Boolean(row?.validation_enabled) || Boolean(row?.last_enabled),
    duplicateReported:
      row?.last_error_code === "duplicate_validations" ||
      row?.last_error_code === "duplicate_validations_active",
  };
}
