import { env } from "cloudflare:test";
import { expect, test, vi } from "vitest";

import { localDate, trialEnd } from "../../app/billing/domain";
import { startTrial } from "../../app/billing/repository.server";
import { DEFAULT_CONFIG, readConfig } from "../../app/config";
import {
  configurationSnapshot,
  recordLatestConfiguration,
} from "../../app/configuration-history.server";
import { chooseKeeper } from "../../app/validation/duplicates.server";
import {
  acquireValidationLock,
  releaseValidationLockBestEffort,
} from "../../app/validation/lock.server";
import { reconcile } from "../../app/validation/reconcile.server";
import { saveValidationConfig } from "../../app/validation/write.server";
import {
  FUSO,
  insertShop,
  shopContext,
  SENZA_ADDEBITI,
  adminStub,
  appState,
} from "../support/lifecycle";

const ELIMINATA = { data: { validationDelete: { deletedId: "x", userErrors: [] } } };
const RIFIUTATA = {
  data: { validationDelete: { deletedId: null, userErrors: [{ message: "no" }] } },
};

function withManualCopy(context: ReturnType<typeof shopContext>, enabled: boolean) {
  // Una regola aggiunta dal merchant in Impostazioni › Check-out non ha il metafield CF Ready.
  context.data.validations.nodes.push({
    ...context.data.validations.nodes[0],
    id: "gid://shopify/Validation/2",
    enabled,
    metafield: null as never,
  });
  return context;
}

function only(context: ReturnType<typeof shopContext>, id: string) {
  const copy = structuredClone(context);
  copy.data.validations.nodes = copy.data.validations.nodes.filter((node) => node.id === id);
  return copy;
}

async function events(shopDomain: string) {
  const { results } = await env.DB.prepare(
    `SELECT e.event_name, e.metadata_json FROM app_events e
       JOIN shops s ON s.id = e.shop_id
      WHERE s.shop_domain = ? AND e.event_name LIKE 'validation_duplicates_%'
      ORDER BY e.id`,
  )
    .bind(shopDomain)
    .all<{ event_name: string; metadata_json: string }>();
  return results.map(({ event_name, metadata_json }) => [event_name, JSON.parse(metadata_json)]);
}

test("una copia aggiunta dal merchant viene eliminata e resta la Validation configurata", async () => {
  const shop = await insertShop("duplicati.example.myshopify.com");
  const context = withManualCopy(shopContext("IT", true), true);
  const admin = adminStub([
    context,
    context,
    ELIMINATA,
    only(context, "gid://shopify/Validation/1"),
    SENZA_ADDEBITI,
  ]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.validation?.id).toBe("gid://shopify/Validation/1");
  expect(state.errorCode).toBeNull();
  expect(admin.calls).toEqual(["context", "context", "delete", "context", "billing"]);
  expect(await appState(shop)).toMatchObject({
    validation_gid: "gid://shopify/Validation/1",
    validation_enabled: 1,
    last_error_code: null,
  });
  expect(await events(shop)).toEqual([
    ["validation_duplicates_detected", { found_count: 2 }],
    ["validation_duplicates_repaired", { found_count: 2, deleted_count: 1, enabled: true }],
  ]);
});

test("dopo il vecchio fail-open la riparazione riattiva il controllo se c'è un diritto", async () => {
  const shop = await insertShop("duplicati-spenti.example.myshopify.com");
  await startTrial(env.DB, shop, { today: localDate(FUSO) });
  const entitlement = { kind: "trial", validThrough: trialEnd(localDate(FUSO)) };
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
       SELECT id, 'validation_enabled', 'validation', '2026-12-03T11:08:42.669Z'
         FROM shops WHERE shop_domain = ?`,
    ).bind(shop),
    env.DB.prepare(
      `INSERT INTO app_state (shop_id, validation_enabled, last_error_code, updated_at)
       SELECT id, 0, 'duplicate_validations', '2026-12-04T11:10:50.134Z'
         FROM shops WHERE shop_domain = ?`,
    ).bind(shop),
  ]);
  // Il duplicato più vecchio è la copia manuale: resta comunque quella configurata.
  const context = shopContext("IT", false, entitlement);
  context.data.validations.nodes[0].id = "gid://shopify/Validation/9";
  context.data.validations.nodes.unshift({
    ...context.data.validations.nodes[0],
    id: "gid://shopify/Validation/2",
    metafield: null as never,
  });
  const kept = only(context, "gid://shopify/Validation/9");
  const enabled = structuredClone(kept);
  enabled.data.validations.nodes[0].enabled = true;
  const admin = adminStub([
    context,
    context,
    ELIMINATA,
    kept,
    SENZA_ADDEBITI,
    kept,
    { data: { validationUpdate: { userErrors: [] } } },
    enabled,
  ]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.errorCode).toBeNull();
  expect(state.validation).toMatchObject({ id: "gid://shopify/Validation/9", enabled: true });
  expect(admin.calls).toEqual([
    "context",
    "context",
    "delete",
    "context",
    "billing",
    "context",
    "update",
    "context",
  ]);
  expect(admin.updates).toEqual([
    {
      id: "gid://shopify/Validation/9",
      validation: expect.objectContaining({ enable: true }),
    },
  ]);
  expect(await appState(shop)).toMatchObject({ validation_enabled: 1, last_error_code: null });
  // Il duplicato era già segnalato dal fail-open: si notifica soltanto la riparazione.
  expect(await events(shop)).toEqual([
    ["validation_duplicates_repaired", { found_count: 2, deleted_count: 1, enabled: true }],
  ]);
});

test("se un'altra richiesta ha già riparato non si eliminano risorse né si notifica", async () => {
  const shop = await insertShop("duplicati-concorrenti.example.myshopify.com");
  const context = withManualCopy(shopContext("IT", true), true);
  const repaired = only(context, "gid://shopify/Validation/1");
  const admin = adminStub([context, repaired, repaired, SENZA_ADDEBITI]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.validation?.id).toBe("gid://shopify/Validation/1");
  expect(admin.calls).toEqual(["context", "context", "context", "billing"]);
  expect(await events(shop)).toEqual([]);
});

test("se nessuna copia ha la configurazione la ricostruisce dall'ultimo snapshot", async () => {
  const shop = await insertShop("duplicati-senza-config.example.myshopify.com");
  await recordLatestConfiguration(env.DB, shop, {
    rules: { ...DEFAULT_CONFIG.rules, taxCode: "required_validated" },
    messages: DEFAULT_CONFIG.messages,
  });
  const context = withManualCopy(shopContext("IT", false), false);
  context.data.validations.nodes[0]!.metafield = null as never;
  const admin = adminStub([
    context,
    context,
    ELIMINATA,
    { data: { validationUpdate: { userErrors: [] } } },
    only(shopContext("IT", false), "gid://shopify/Validation/1"),
    SENZA_ADDEBITI,
  ]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.validation?.id).toBe("gid://shopify/Validation/1");
  expect(admin.calls).toEqual(["context", "context", "delete", "update", "context", "billing"]);
  const [restore] = admin.updates as {
    id: string;
    validation: { enable: boolean; metafields: { value: string }[] };
  }[];
  expect(restore!.id).toBe("gid://shopify/Validation/1");
  expect(restore!.validation.enable).toBe(false);
  expect(JSON.parse(restore!.validation.metafields[0]!.value)).toMatchObject({
    schemaVersion: 3,
    rules: { taxCode: "required_validated" },
  });
});

test("con il lock di un'altra operazione i duplicati restano intatti e si ritenta", async () => {
  const shop = await insertShop("duplicati-lock.example.myshopify.com");
  const token = await acquireValidationLock(env.DB, shop);
  const context = withManualCopy(shopContext("IT", true), true);
  const admin = adminStub([context, context, SENZA_ADDEBITI]);

  try {
    const state = await reconcile(admin, env.DB, shop);

    expect(state.errorCode).toBe("duplicate_validations_active");
    expect(state.retryable).toBe(true);
    expect(admin.calls).toEqual(["context", "context", "billing"]);
    expect(await events(shop)).toEqual([]);
  } finally {
    await releaseValidationLockBestEffort(env.DB, shop, token!);
  }
});

test("una lease persa durante l'eliminazione ferma le scritture successive", async () => {
  vi.useFakeTimers();
  const shop = await insertShop("duplicati-lease-persa.example.myshopify.com");
  const context = withManualCopy(shopContext("IT", true), true);
  context.data.validations.nodes.push({
    ...context.data.validations.nodes[1]!,
    id: "gid://shopify/Validation/3",
  });
  const admin = adminStub([context, context, ELIMINATA, context, context, SENZA_ADDEBITI]);
  const graphql = admin.graphql;
  admin.graphql = async (query, options) => {
    const response = await graphql(query, options);
    if (admin.calls.at(-1) === "delete") {
      await env.DB.prepare(
        `UPDATE validation_operation_locks SET owner_token = 'intruso', expires_at = ?
          WHERE shop_domain = ?`,
      )
        .bind(Date.now() + 60_000, shop)
        .run();
      await vi.advanceTimersByTimeAsync(20_000);
    }
    return response;
  };

  try {
    const state = await reconcile(admin, env.DB, shop);

    // Una sola eliminazione su due: senza lease anche il fail-open si limita a rileggere.
    expect(admin.calls).toEqual(["context", "context", "delete", "context", "context", "billing"]);
    expect(state.errorCode).toBe("duplicate_validations_active");
  } finally {
    await env.DB.prepare("DELETE FROM validation_operation_locks WHERE shop_domain = ?")
      .bind(shop)
      .run();
    vi.useRealTimers();
  }
});

test("tra copie configurate resta quella con l'ultima configurazione salvata", async () => {
  const [older, newer] = shopContext("IT", true).data.validations.nodes.flatMap((node) => [
    { ...node, metafield: { jsonValue: { schemaVersion: 3, rules: { taxCode: "optional" } } } },
    { ...node, id: "gid://shopify/Validation/2" },
  ]);
  const history = configurationSnapshot(readConfig(newer!.metafield.jsonValue));

  expect((await chooseKeeper([older!, newer!], history)).id).toBe("gid://shopify/Validation/2");
  expect((await chooseKeeper([newer!, older!], null)).id).toBe("gid://shopify/Validation/1");
});

test("se Shopify non elimina le copie resta il fail-open che le disattiva", async () => {
  const shop = await insertShop("duplicati-rifiutati.example.myshopify.com");
  const context = withManualCopy(shopContext("IT", true), true);
  const disabled = structuredClone(context);
  disabled.data.validations.nodes.forEach((validation) => {
    validation.enabled = false;
  });
  const admin = adminStub([
    context,
    context,
    RIFIUTATA,
    context,
    { data: { validationUpdate: { userErrors: [] } } },
    { data: { validationUpdate: { userErrors: [] } } },
    disabled,
    SENZA_ADDEBITI,
  ]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.validation).toBeUndefined();
  expect(state.errorCode).toBe("duplicate_validations");
  expect(admin.calls).toEqual([
    "context",
    "context",
    "delete",
    "context",
    "update",
    "update",
    "context",
    "billing",
  ]);
  expect(await appState(shop)).toMatchObject({
    validation_gid: null,
    validation_enabled: 0,
    last_error_code: "duplicate_validations",
  });
  expect(await events(shop)).toEqual([["validation_duplicates_detected", { found_count: 2 }]]);
});

test("il rifiuto della disattivazione duplicati resta visibile senza cancellare risorse", async () => {
  const shop = await insertShop("duplicati-attivi.example.myshopify.com");
  const context = shopContext("IT", true);
  context.data.validations.nodes.push({
    ...context.data.validations.nodes[0],
    id: "gid://shopify/Validation/2",
  });
  context.data.validations.nodes.push({
    ...context.data.validations.nodes[0],
    id: "gid://shopify/Validation/3",
  });
  const readback = structuredClone(context);
  readback.data.validations.nodes[1].enabled = false;
  readback.data.validations.nodes[2].enabled = false;
  const admin = adminStub([
    context,
    context,
    RIFIUTATA,
    RIFIUTATA,
    context,
    { data: { validationUpdate: { userErrors: [{ message: "non disponibile" }] } } },
    { data: { validationUpdate: { userErrors: [] } } },
    { data: { validationUpdate: { userErrors: [] } } },
    readback,
    SENZA_ADDEBITI,
  ]);

  const state = await reconcile(admin, env.DB, shop);

  expect(state.validationEnabled).toBe(true);
  expect(state.errorCode).toBe("duplicate_validations_active");
  expect(admin.calls).toEqual([
    "context",
    "context",
    "delete",
    "delete",
    "context",
    "update",
    "update",
    "update",
    "context",
    "billing",
  ]);
  expect(await appState(shop)).toMatchObject({
    validation_gid: null,
    validation_enabled: 1,
    last_error_code: "duplicate_validations_active",
  });
});

test("saveValidationConfig segnala duplicati presenti prima o dopo la scrittura", async () => {
  const shop = await insertShop("save-duplicati.example.myshopify.com");
  const duplicateContext = shopContext("IT", false);
  duplicateContext.data.validations.nodes.push({
    ...duplicateContext.data.validations.nodes[0],
    id: "gid://shopify/Validation/2",
    enabled: false,
  });

  const beforeWrite = await saveValidationConfig(
    adminStub([duplicateContext, SENZA_ADDEBITI]),
    env.DB,
    shop,
    { update: { rules: { taxCode: "required_validated", pec: "unmanaged" } } },
  );
  expect(beforeWrite).toEqual({ ok: false, errorCode: "duplicate_validations" });

  const singleContext = shopContext("IT", true);
  const duplicateReadback = shopContext("IT", true);
  duplicateReadback.data.validations.nodes.push({
    ...duplicateReadback.data.validations.nodes[0],
    id: "gid://shopify/Validation/2",
    enabled: false,
  });
  const afterWrite = await saveValidationConfig(
    adminStub([
      singleContext,
      SENZA_ADDEBITI,
      { data: { validationUpdate: { userErrors: [] } } },
      duplicateReadback,
    ]),
    env.DB,
    shop,
    { update: { rules: { taxCode: "required_validated", pec: "unmanaged" } } },
  );
  expect(afterWrite).toEqual({ ok: false, errorCode: "duplicate_validations_active" });
  expect(await appState(shop)).toMatchObject({
    validation_gid: null,
    validation_enabled: 1,
    last_error_code: "duplicate_validations_active",
  });
});
