import { env } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { callbackData, type OwnerControlAction } from "../../app/owner-control/actions";
import { renderOwnerControlAction } from "../../app/owner-control/commands.server";
import { usageMessage } from "../../app/owner-control/presentation-usage";
import {
  findShops,
  readBilling,
  readDashboard,
  readErrors,
  readHealth,
  readIssues,
  readNotificationStatus,
  readPerformance,
  readPerformanceOverall,
  readShops,
  readTrials,
} from "../../app/owner-control/queries.server";
import { readShopifyPlans } from "../../app/owner-control/shopify-plans.server";
import { countShopOrders, readStoreUsage } from "../../app/owner-control/usage.server";
import {
  PERFORMANCE_LATEST_VERSIONS_QUERY,
  PERFORMANCE_OVERALL_QUERY,
  PERFORMANCE_QUERY,
  PERFORMANCE_TIMING_QUERY,
  comparePerformanceVersions,
  parsePerformanceRows,
  performanceCutoff,
} from "../../app/reporting/performance";
import { unauthenticated } from "../../app/shopify.server";
import { NOW, shopFixture, growthResponse } from "../support/owner-control";
import { controlConfig, insertStore, resetOwnerControl } from "../support/owner-control-db";
import { withInstantBackoff } from "../support/timers";

beforeEach(resetOwnerControl);

describe("offerta di pagamento unico", () => {
  const render = (argument: string) =>
    renderOwnerControlAction(env.DB, { view: "lifetime", argument }, controlConfig(), {
      now: NOW,
    }).then((message) => JSON.stringify(message));
  const offer = () =>
    env.DB.prepare("SELECT status, amount_minor FROM one_time_offers WHERE shop_id = 7").first();

  test("assegna, aggiorna e revoca solo sul dominio esatto", async () => {
    await insertStore(7, "atelier.myshopify.com");

    expect(await render("atelier 99,90")).toContain("Store non trovato");
    expect(await offer()).toBeNull();

    expect(await render("atelier.myshopify.com 99,90")).toContain("99,90");
    expect(await offer()).toEqual({ status: "active", amount_minor: 9990 });
    await render("ATELIER.myshopify.com 120");
    expect(await offer()).toEqual({ status: "active", amount_minor: 12000 });
    expect((await findShops(env.DB, "atelier.myshopify.com"))[0].one_time_offer_minor).toBe(12000);

    expect(await render("atelier.myshopify.com off")).toContain("Offerta revocata");
    expect(await offer()).toEqual({ status: "revoked", amount_minor: 12000 });
    expect(await render("atelier.myshopify.com off")).toContain("non aveva");
  });

  test.each(["atelier.myshopify.com", "atelier.myshopify.com 0", "atelier.myshopify.com 9,999"])(
    "rifiuta un argomento non valido: %s",
    async (argument) => {
      await insertStore(7, "atelier.myshopify.com");
      expect(await render(argument)).toContain("Usa /lifetime");
      expect(await offer()).toBeNull();
    },
  );
});
describe("utilizzo degli store", () => {
  const session = (shopId: number, scope: string | null, isOnline = 0) =>
    env.DB.prepare(
      `INSERT INTO shopify_sessions
         (id, shop_id, is_online, scope, session_payload_ciphertext, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'x', '2026-09-01', '2026-09-01')`,
    )
      .bind(`s-${shopId}-${isOnline}`, shopId, isOnline, scope)
      .run();
  const order = (...keys: string[]) => ({
    localizedFields: { nodes: keys.map((key) => ({ key })) },
  });
  const page = (nodes: unknown[], endCursor: string | null) =>
    Response.json({
      data: { orders: { nodes, pageInfo: { hasNextPage: endCursor !== null, endCursor } } },
    });

  test("conta per 60 giorni solo gli store con permesso ordini e li ordina per CF o PEC", async () => {
    await insertStore(1, "piccolo.myshopify.com");
    await insertStore(2, "grande.myshopify.com");
    await insertStore(3, "senza-ordini.myshopify.com");
    await insertStore(4, "revocato.myshopify.com");
    await Promise.all([
      session(1, "write_validations,read_orders,write_orders"),
      session(2, "write_validations, write_orders"),
      session(3, "write_validations"),
      session(3, "read_orders", 1),
      session(4, "write_validations,read_orders"),
    ]);
    const variables: unknown[] = [];
    const adminForShop = vi.fn(async (shopDomain: string) => ({
      graphql: vi.fn(async (query: string, options?: { variables?: { after?: string } }) => {
        expect(query).toContain("query FiscalOrderUsage");
        expect(query).not.toContain("value");
        variables.push(options?.variables);
        if (shopDomain === "revocato.myshopify.com") {
          return Response.json({ errors: [{ extensions: { code: "ACCESS_DENIED" } }] });
        }
        if (shopDomain === "piccolo.myshopify.com") {
          return page([order("TAX_CREDENTIAL_IT"), order()], null);
        }
        return options?.variables?.after
          ? page([order("TAX_EMAIL_IT")], null)
          : page([order("TAX_CREDENTIAL_IT", "TAX_EMAIL_IT"), order("TAX_CREDENTIAL_IT")], "c1");
      }),
    }));

    const report = await readStoreUsage(env.DB, adminForShop, { now: NOW });

    expect(adminForShop).toHaveBeenCalledTimes(3);
    expect(variables[0]).toMatchObject({ query: "created_at:>='2026-07-10'" });
    expect(report.rows).toEqual([
      expect.objectContaining({ name: "Store 2", orders: 3, taxCode: 2, pec: 2, either: 3 }),
      expect.objectContaining({ name: "Store 1", orders: 2, taxCode: 1, pec: 0, either: 1 }),
      expect.objectContaining({ name: "Store 4", status: "no_scope", orders: 0 }),
    ]);
    const message = messageText(usageMessage(report));
    expect(message).toContain("1. Store 2");
    expect(message).toContain("Permesso ordini revocato");

    // La cache conserva solo ID e numeri: nomi e domini restano fuori (D-189).
    const cached = await env.DB.prepare(
      "SELECT state_value FROM owner_control_state WHERE state_key = 'store_usage_v1'",
    ).first<{ state_value: string }>();
    expect(cached?.state_value).not.toContain("Store");
    expect(cached?.state_value).not.toContain("myshopify");
  });

  test("segna come parziale uno store con troppe pagine", async () => {
    let calls = 0;
    const row = await countShopOrders(
      { id: 9, shop_domain: "enorme.myshopify.com" },
      async () => ({
        graphql: vi.fn(async () => {
          calls += 1;
          return page([order("TAX_CREDENTIAL_IT")], `c${calls}`);
        }),
      }),
      "2026-07-10",
    );
    expect(row).toMatchObject({ truncated: true, orders: 30, either: 30 });
    const message = usageMessage({
      since: "2026-07-10",
      days: 60,
      cachedAt: NOW.toISOString(),
      rows: [{ ...row, name: "Enorme" }],
    });
    expect(messageText(message)).toContain("oltre 30 su oltre 30 ordini");
  });

  test.each([
    [
      "un 403",
      async () => ({ graphql: async () => new Response("", { status: 403 }) }),
      "no_scope",
    ],
    [
      "una risposta senza ordini",
      async () => ({ graphql: async () => Response.json({}) }),
      "unavailable",
    ],
    [
      "un client che lancia ACCESS_DENIED",
      async () => ({
        graphql: async () => {
          throw Object.assign(new Error("GraphQL"), {
            body: { errors: [{ extensions: { code: "ACCESS_DENIED" } }] },
          });
        },
      }),
      "no_scope",
    ],
    [
      "uno store senza sessione",
      async () => {
        throw new Error("sessione assente");
      },
      "unavailable",
    ],
    [
      "un errore di accesso dal resolver della sessione",
      async () => {
        throw new Error("ACCESS_DENIED");
      },
      "no_scope",
    ],
    ["un rifiuto privo di motivo", vi.fn().mockRejectedValue(undefined), "unavailable"],
  ])("con %s lo store resta nel report come %s", async (_case, adminForShop, status) => {
    const row = await countShopOrders(
      { id: 7, shop_domain: "guasto.myshopify.com" },
      adminForShop as never,
      "2026-07-10",
    );
    expect(row).toMatchObject({ shopId: 7, status, orders: 0 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const expectPlanQuery = (query: string) => {
  expect(query).toContain("query OwnerShopifyPlan");
  expect(query).toContain("publicDisplayName");
  expect(query).toContain("partnerDevelopment");
};
const messageText = (message: { richMessage: unknown }) => JSON.stringify(message.richMessage);
const keyboard = (message: { replyMarkup?: { inline_keyboard: { callback_data: string }[][] } }) =>
  message.replyMarkup?.inline_keyboard.flat().map((key) => key.callback_data) ?? [];

describe("query D1 e run-rate", () => {
  test("include gli errori etichette nei contatori e nei filtri senza contare le conferme guidate", async () => {
    await insertStore(1, "labels-error.myshopify.com");
    await insertStore(2, "labels-guided.myshopify.com");
    await insertStore(3, "labels-off.myshopify.com");
    await env.DB.batch([
      env.DB.prepare(`UPDATE app_state SET checkout_labels_mode = 'partial',
        checkout_labels_last_error_code = 'checkout_labels_partial_sync' WHERE shop_id = 1`),
      env.DB.prepare(`UPDATE app_state SET checkout_labels_mode = 'guided',
        checkout_labels_last_error_code = 'checkout_labels_confirmation_pending' WHERE shop_id = 2`),
      env.DB.prepare(`UPDATE app_state SET checkout_labels_mode = 'off',
        checkout_labels_last_error_code = 'checkout_labels_partial_sync' WHERE shop_id = 3`),
    ]);
    expect(await readDashboard(env.DB)).toMatchObject({ shops_with_error: 1 });
    expect(await readIssues(env.DB)).toMatchObject({ stores: { count: 1 } });
    expect(await readErrors(env.DB)).toContainEqual(
      expect.objectContaining({ error_code: "checkout_labels_partial_sync", count: 1 }),
    );
    expect(await readShops(env.DB, "issues", 0)).toMatchObject({
      count: 1,
      shops: [{ checkout_labels_last_error_code: "checkout_labels_partial_sync" }],
    });
  });

  test("legge i piani Shopify senza bloccare gli altri store per un errore", async () => {
    const shops = [
      shopFixture({ id: 1, shop_domain: "store-1.myshopify.com" }),
      shopFixture({ id: 2, shop_domain: "store-2.myshopify.com" }),
      shopFixture({ id: 3, shop_domain: "store-3.myshopify.com" }),
      shopFixture({ id: 4, installation_status: "uninstalled" }),
    ];
    const adminForShop = vi.fn(async (shopDomain: string) => {
      if (shopDomain === "store-2.myshopify.com") throw new Error("sessione non disponibile");
      return {
        graphql: vi.fn(async (query: string) => {
          expectPlanQuery(query);
          return shopDomain === "store-3.myshopify.com"
            ? Response.json({ errors: [{ message: "errore" }] })
            : Response.json({ data: { shop: { plan: { publicDisplayName: "Plus" } } } });
        }),
      };
    });

    expect(await readShopifyPlans(shops, adminForShop)).toEqual([
      { shopId: 1, plan: "Plus" },
      { shopId: 2, plan: null },
      { shopId: 3, plan: null },
      { shopId: 4, plan: null },
    ]);
    expect(adminForShop).toHaveBeenCalledTimes(3);
  });

  test("normalizza timestamp ISO nelle soglie e nelle finestre statistiche", async () => {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO owner_notifications
           (dedupe_key, notification_kind, shop_domain, subject, body_text,
            source_occurred_at, status, available_at, sent_at, created_at, updated_at)
         VALUES
           ('stale-same-day', 'operational', NULL, 'A', 'A',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour'), 'pending',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL,
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
           ('stale-boundary', 'operational', NULL, 'B', 'B',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-15 minutes'), 'pending',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL,
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-15 minutes'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
           ('stale-midnight', 'operational', NULL, 'C', 'C',
            strftime('%Y-%m-%dT00:00:00.000Z', 'now', '-1 day'), 'pending',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL,
            strftime('%Y-%m-%dT00:00:00.000Z', 'now', '-1 day'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
           ('sent-window', 'operational', NULL, 'D', 'D',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days', '+1 second'), 'sent',
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days', '+1 second'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days', '+1 second'),
            strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
      ),
      env.DB.prepare(
        `INSERT INTO app_events (event_name, event_class, occurred_at)
         VALUES ('iso_same_day_error', 'error', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour'))`,
      ),
      env.DB.prepare(
        `INSERT INTO webhook_events (webhook_id, topic, status, received_at)
         VALUES ('iso-boundary-webhook', 'APP_UNINSTALLED', 'processing',
                 strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 minutes'))`,
      ),
    ]);

    expect(await readIssues(env.DB)).toMatchObject({
      notifications: { stale: 3 },
      webhooks: { stale: 1 },
    });
    expect(await readNotificationStatus(env.DB)).toMatchObject({ sent_7d: 1 });
    expect(await readErrors(env.DB)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ error_code: "iso_same_day_error", count: 1 }),
      ]),
    );
  });

  test("calcola dashboard, filtri e run-rate dal catalogo canonico", async () => {
    await insertStore(1, "mensile.myshopify.com", {
      onboarding: "completed",
      validation: 1,
      plan: ["active", "monthly", "balanced"],
      country: "IT",
    });
    await insertStore(2, "annuale.myshopify.com", {
      validation: 1,
      plan: ["active", "annual", "launch"],
    });
    await insertStore(3, "unico.myshopify.com", {
      plan: ["active", "one_time", "balanced"],
      country: "IT",
    });
    await insertStore(4, "ending.myshopify.com", {
      error: "sync_failed",
      plan: ["ending", "monthly", "balanced"],
    });
    await insertStore(5, "omaggio.myshopify.com", { complimentary: true });
    await insertStore(6, "trial.myshopify.com", { trial: true });
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE billing_accounts
            SET shopify_charge_gid = 'gid://shopify/AppSubscription/monthly',
                current_period_start = date('now', '-1 day'),
                sale_observed_at = datetime('now'),
                sale_checked_at = datetime('now'),
                sale_charge_gid = 'gid://shopify/AppSubscription/monthly',
                sale_cycle_start = date('now', '-1 day')
          WHERE shop_id = 1`,
      ),
      env.DB.prepare(
        `UPDATE billing_accounts
            SET shopify_charge_gid = 'gid://shopify/AppSubscription/annual',
                current_period_start = date('now', '-1 day'),
                sale_checked_at = datetime('now')
          WHERE shop_id = 2`,
      ),
      env.DB.prepare(
        `UPDATE billing_accounts
            SET shopify_charge_gid = 'gid://shopify/AppPurchaseOneTime/1',
                sale_observed_at = datetime('now'),
                sale_checked_at = datetime('now'),
                sale_charge_gid = 'gid://shopify/AppPurchaseOneTime/1'
          WHERE shop_id = 3`,
      ),
      env.DB.prepare(
        `UPDATE billing_accounts
            SET shopify_charge_gid = 'gid://shopify/AppSubscription/trial',
                current_period_start = NULL,
                sale_checked_at = datetime('now')
          WHERE shop_id = 4`,
      ),
    ]);

    const dashboard = await readDashboard(env.DB);
    expect(dashboard).toMatchObject({
      active_shops: 6,
      onboarding_completed: 1,
      validation_active: 2,
      shops_with_error: 1,
      trials_active: 1,
      monthly: 1,
      annual: 1,
      one_time: 1,
      complimentary: 1,
      ending: 1,
    });

    const billing = await readBilling(env.DB);
    expect(billing.status).toMatchObject({
      total: 6,
      monthly: 1,
      annual: 1,
      one_time: 1,
      ending: 1,
      complimentary: 1,
      trial: 1,
    });
    expect(billing.mrr).toBeCloseTo(3.99 + 29.9 / 12, 8);
    expect(billing.arr).toBeCloseTo(3.99 * 12 + 29.9, 8);
    // Mensile italiano: 2,9% di elaborazione e 3% regolamentare; annuale senza Paese: solo 2,9%.
    expect(billing.netMrr).toBeCloseTo(3.99 * 0.941 + (29.9 / 12) * 0.971, 8);
    expect(billing.netArr).toBeCloseTo(3.99 * 12 * 0.941 + 29.9 * 0.971, 8);
    expect(billing.regulatoryUnknown).toBe(1);
    expect(billing.reconciliation).toMatchObject({
      paid: 4,
      matched: 2,
      awaiting: 1,
      notDue: 1,
      needsReview: 0,
    });
    expect(billing.shopifyFees).toEqual({
      revenueShare: 0,
      processing: 0.029,
      regulatoryOperating: { IT: 0.03 },
    });
    expect((await readShops(env.DB, "paid", 0)).count).toBe(4);
    expect((await readShops(env.DB, "issues", 0)).shops.map((shop) => shop.id)).toEqual([4]);
    expect((await readTrials(env.DB, 0)).count).toBe(1);
    expect((await findShops(env.DB, "mensile")).map((shop) => shop.id)).toEqual([1]);
  });

  test("esclude i negozi di test e review dai conteggi di installazione e billing", async () => {
    await insertStore(1, "vufbsw-jq.myshopify.com", {
      plan: ["active", "one_time", "balanced"],
      trial: true,
    });
    await insertStore(2, "app-review-esempio.myshopify.com", {
      plan: ["active", "monthly", "balanced"],
    });
    await insertStore(3, "sviluppo.myshopify.com", { trial: true });
    await insertStore(4, "merchant.myshopify.com", { trial: true });
    await insertStore(5, "merchant-acquisto-test.myshopify.com", {
      plan: ["active", "one_time", "balanced"],
    });
    await insertStore(6, "numisleo.myshopify.com", { complimentary: true });
    await env.DB.batch([
      env.DB.prepare("UPDATE billing_accounts SET is_test = 1 WHERE shop_id IN (1, 5)"),
      env.DB.prepare("UPDATE trials SET status = 'converted' WHERE shop_id = 1"),
      env.DB.prepare("UPDATE shops SET partner_development = 1 WHERE id = 3"),
    ]);

    expect(await readDashboard(env.DB)).toMatchObject({
      active_shops: 3,
      monthly: 0,
      one_time: 0,
      trials_active: 1,
      complimentary: 1,
    });
    expect(await readBilling(env.DB)).toMatchObject({
      status: { total: 3, monthly: 0, trial: 1, complimentary: 1, trial_never: 1, other: 0 },
      reconciliation: { paid: 0, awaiting: 0 },
      mrr: 0,
      arr: 0,
    });
    expect((await readShops(env.DB, "paid", 0)).count).toBe(0);
    expect((await readShops(env.DB, "all", 0)).count).toBe(3);
    expect((await readTrials(env.DB, 0)).count).toBe(1);
  });

  test("classifica ogni store attivo in una sola riga di stato billing", async () => {
    await insertStore(1, "mensile.myshopify.com", { plan: ["active", "monthly", "balanced"] });
    await insertStore(2, "omaggio-trial.myshopify.com", { complimentary: true, trial: true });
    await insertStore(3, "trial.myshopify.com", { trial: true });
    await insertStore(4, "scaduto.myshopify.com", { plan: ["expired", "annual", "balanced"] });
    await insertStore(5, "rimborsato.myshopify.com", {
      plan: ["refunded", "one_time", "balanced"],
    });
    await insertStore(6, "prova-scaduta.myshopify.com", { trial: true });
    await insertStore(7, "prova-oltre-termine.myshopify.com", { trial: true });
    await insertStore(8, "mai-avviata.myshopify.com");
    await insertStore(9, "convertita-senza-piano.myshopify.com", { trial: true });
    await insertStore(10, "disinstallato.myshopify.com", {
      plan: ["active", "monthly", "balanced"],
    });
    await env.DB.batch([
      env.DB.prepare("UPDATE trials SET status = 'expired' WHERE shop_id = 6"),
      env.DB.prepare("UPDATE trials SET ends_at = '2020-01-01' WHERE shop_id = 7"),
      env.DB.prepare("UPDATE trials SET status = 'converted' WHERE shop_id = 9"),
      env.DB.prepare("UPDATE shops SET installation_status = 'uninstalled' WHERE id = 10"),
    ]);

    const { status } = await readBilling(env.DB);
    expect(status).toEqual({
      total: 9,
      monthly: 1,
      annual: 0,
      one_time: 0,
      ending: 0,
      complimentary: 1,
      trial: 1,
      expired: 1,
      refunded: 1,
      trial_expired: 2,
      trial_never: 1,
      other: 1,
    });
    const { total, ...categories } = status;
    expect(Object.values(categories).reduce((sum, count) => sum + count, 0)).toBe(total);
    expect(await readDashboard(env.DB)).toMatchObject({ active_shops: total });
  });

  test("mostra soltanto webhook ancora da verificare", async () => {
    await insertStore(1, "recuperato.myshopify.com");
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO owner_notification_state (state_key, state_value, updated_at)
         VALUES ('partner_events_polled_at', datetime('now'), datetime('now'))`,
      ),
      env.DB.prepare(
        `INSERT INTO webhook_events
           (webhook_id, shop_domain, topic, status, received_at, processed_at, error_code)
         VALUES ('failed-recovered', 'recuperato.myshopify.com', 'SHOP_UPDATE', 'failed',
                 datetime('now', '-20 minutes'), datetime('now', '-19 minutes'),
                 'queue_retries_exhausted')`,
      ),
      env.DB.prepare(
        `INSERT INTO webhook_events
           (webhook_id, shop_domain, topic, status, received_at, processed_at)
         VALUES ('recovery', 'recuperato.myshopify.com', 'SHOP_UPDATE', 'processed',
                 datetime('now', '-10 minutes'), datetime('now', '-9 minutes'))`,
      ),
      env.DB.prepare(
        `INSERT INTO webhook_events
           (webhook_id, shop_domain, topic, status, received_at, processed_at, error_code)
         VALUES ('failed-redacted', NULL, 'SHOP_UPDATE', 'failed',
                 datetime('now', '-20 minutes'), datetime('now', '-19 minutes'),
                 'queue_retries_exhausted')`,
      ),
    ]);

    expect(await readDashboard(env.DB)).toMatchObject({
      open_issues: 0,
      unresolved_webhooks: 0,
    });
    expect(await readIssues(env.DB)).toMatchObject({ webhooks: { unresolved: 0, stale: 0 } });
    expect(await readHealth(env.DB)).toMatchObject({ webhooks: { unresolved: 0, stale: 0 } });

    await env.DB.prepare(
      `INSERT INTO webhook_events
         (webhook_id, shop_domain, topic, status, received_at, processed_at, error_code)
       VALUES ('failed-open', 'recuperato.myshopify.com', 'SHOP_UPDATE', 'failed',
               datetime('now', '-5 minutes'), datetime('now', '-4 minutes'),
               'queue_retries_exhausted')`,
    ).run();

    expect(await readDashboard(env.DB)).toMatchObject({
      open_issues: 1,
      unresolved_webhooks: 1,
    });
  });

  test("calcola p75 e confronto come il report completo leggendo solo la finestra", async () => {
    await insertStore(1, "performance.myshopify.com");
    const versions = ["2.0.0", "2.1.0", "2.2.0"];
    await env.DB.batch(
      Array.from({ length: 150 }, (_, index) => {
        const metric = ["LCP", "INP", "CLS", "FCP"][index % 4];
        // Valori ripetuti per il rango con i pareggi; ogni dieci campioni uno è fuori finestra.
        const value = metric === "CLS" ? (index % 7) / 100 : (index % 11) * 100;
        const version = index % 3;
        return env.DB.prepare(
          `INSERT INTO performance_samples
             (shop_id, metric_id, metric_name, metric_value, app_version, app_route, observed_at)
           VALUES (1, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?, ?))`,
        ).bind(
          `sample-${index}`,
          metric,
          value,
          versions[version],
          ["home", "rules", "other"][index % 3 === 0 ? 0 : index % 2],
          index % 10 === 0 ? "-40 days" : `-${(index % 5) + 1} days`,
          `-${2 - version} hours`,
        );
      }),
    );
    const { results } = await env.DB.prepare(PERFORMANCE_QUERY).all();
    const expected = parsePerformanceRows(results);
    const latest = new Set(["2.2.0", "2.1.0"]);
    const cutoff = performanceCutoff(new Date());
    const rowsRead = async (query: string, ...params: string[]) =>
      (
        await env.DB.prepare(query)
          .bind(...params)
          .all()
      ).meta.rows_read;
    // D1 conta come righe lette anche gli ordinamenti: il ciclo owner non deve tornare al report completo.
    const before = (await rowsRead(PERFORMANCE_QUERY)) + (await rowsRead(PERFORMANCE_TIMING_QUERY));
    const overall = await rowsRead(PERFORMANCE_OVERALL_QUERY, cutoff);
    expect(overall).toBeLessThan(before / 4);
    expect(overall + (await rowsRead(PERFORMANCE_LATEST_VERSIONS_QUERY, cutoff))).toBeLessThan(
      before * 0.7,
    );

    const performance = await readPerformance(env.DB);
    expect(performance.groups).toEqual(
      expect.arrayContaining(
        expected.filter(
          (group) =>
            (group.app_version === "all" && group.app_route === "all") ||
            (latest.has(group.app_version) && group.app_route !== "all"),
        ),
      ),
    );
    expect(performance.groups).toHaveLength(
      expected.filter(
        (group) =>
          (group.app_version === "all" && group.app_route === "all") ||
          (latest.has(group.app_version) && group.app_route !== "all"),
      ).length,
    );
    expect(performance.comparison?.comparisons.length).toBeGreaterThan(0);
    expect(performance.comparison).toEqual(
      comparePerformanceVersions(expected, [], "2.1.0", "2.2.0"),
    );
    expect(await readPerformanceOverall(env.DB)).toEqual(
      expected.filter((group) => group.app_version === "all" && group.app_route === "all"),
    );
  });

  test("include nel p75 il campione esattamente al limite dei 28 giorni", async () => {
    await insertStore(1, "performance-boundary.myshopify.com");
    const now = new Date("2026-10-11T12:00:00.000Z");
    const cutoff = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1_000);
    await env.DB.batch(
      [
        ["edge", 900, cutoff.toISOString()],
        ["expired", 100, new Date(cutoff.getTime() - 1).toISOString()],
      ].map(([id, value, observedAt]) =>
        env.DB.prepare(
          `INSERT INTO performance_samples
             (shop_id, metric_id, metric_name, metric_value, app_version, app_route, observed_at)
           VALUES (1, ?, 'LCP', ?, '2.2.0', 'home', ?)`,
        ).bind(id, value, observedAt),
      ),
    );

    expect(await readPerformanceOverall(env.DB, now)).toMatchObject([
      { metric: "LCP", sample_count: 1, p75: 900 },
    ]);
  });

  test("renderizza tutte le viste, apre gli store e confronta le versioni osservate", async () => {
    await insertStore(1, "dashboard.myshopify.com", {
      onboarding: "completed",
      validation: 1,
      plan: ["active", "monthly", "balanced"],
      trial: true,
    });
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
         VALUES (1, 'rules_saved', 'validation', '2026-09-08T10:00:00.000Z')`,
      ),
      env.DB.prepare(
        `INSERT INTO performance_samples
           (shop_id, metric_id, metric_name, metric_value, app_version, app_route, observed_at)
         VALUES (1, 'old-lcp', 'LCP', 1000, '1.5.3', 'home', datetime('now', '-1 day'))`,
      ),
      env.DB.prepare(
        `INSERT INTO performance_samples
           (shop_id, metric_id, metric_name, metric_value, app_version, app_route, observed_at)
         VALUES (1, 'new-lcp', 'LCP', 1300, '1.5.4', 'home', datetime('now'))`,
      ),
    ]);

    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const target = String(input);
      if (target.endsWith("/getWebhookInfo")) {
        return Response.json({
          ok: true,
          result: {
            url: "https://cf-ready-prod.test/internal/telegram/webhook",
            pending_update_count: 1,
          },
        });
      }
      return growthResponse([], false);
    }) as unknown as typeof fetch;
    vi.stubGlobal("fetch", fetcher);
    vi.spyOn(unauthenticated, "admin").mockResolvedValue({
      admin: {
        graphql: vi.fn(async (query: string) => {
          expectPlanQuery(query);
          return Response.json({ data: { shop: { plan: { publicDisplayName: "Basic" } } } });
        }),
      },
    } as never);
    const actions: OwnerControlAction[] = [
      { view: "dashboard" },
      { view: "shops", filter: "all" },
      { view: "shops" },
      { view: "shop", shopId: 1 },
      { view: "shop", argument: "dashboard" },
      { view: "shop" },
      { view: "growth" },
      { view: "billing" },
      { view: "trials" },
      { view: "funnel" },
      { view: "issues" },
      { view: "errors" },
      { view: "notifications" },
      { view: "activity" },
      { view: "health" },
      { view: "performance" },
      { view: "version" },
      { view: "help" },
    ];
    let health = "";
    for (const action of actions) {
      // react-doctor-disable-next-line react-doctor/async-await-in-loop
      const message = await renderOwnerControlAction(env.DB, action, controlConfig(), {
        now: NOW,
      });
      if (action.view === "health") health = JSON.stringify(message);
      expect(message.richMessage.blocks.length).toBeGreaterThan(1);
      for (const row of message.replyMarkup?.inline_keyboard ?? []) {
        for (const button of row)
          expect(new TextEncoder().encode(button.callback_data).byteLength).toBeLessThanOrEqual(64);
      }
    }
    expect(health).toContain("Attivo · nessun arretrato");
    expect(health).toContain("Token offline da rinnovare");
    expect(health).toContain("Lotto rinnovo token");
    expect(await readHealth(env.DB)).toMatchObject({
      tokens: { pending: 0, expired: 0, batchSize: 3 },
    });

    const shops = await renderOwnerControlAction(
      env.DB,
      { view: "shops", filter: "all" },
      controlConfig(),
      { now: NOW },
    );
    expect(
      shops.replyMarkup?.inline_keyboard.flat().some(({ text }) => text.includes("Dashboard")),
    ).toBe(true);
    expect(
      shops.replyMarkup?.inline_keyboard
        .flat()
        .some(({ callback_data }) => callback_data.startsWith("oc1:o:")),
    ).toBe(true);

    const backToDashboard = [callbackData({ view: "dashboard" })];
    for (const action of [
      { view: "shop", shopId: 999 },
      { view: "shop", argument: "assente" },
    ] satisfies OwnerControlAction[]) {
      const notFound = await renderOwnerControlAction(env.DB, action, controlConfig());
      expect(messageText(notFound)).toContain("Store non trovato.");
      expect(keyboard(notFound)).toEqual(backToDashboard);
    }
    await insertStore(2, "dashboard-due.myshopify.com");
    const matches = await renderOwnerControlAction(
      env.DB,
      { view: "shop", argument: "dashboard" },
      controlConfig(),
    );
    expect(matches.replyMarkup?.inline_keyboard).toHaveLength(2);

    const development = controlConfig();
    development.environment = "development";
    delete development.versionMetadata;
    const developmentVersion = await renderOwnerControlAction(
      env.DB,
      { view: "version" },
      development,
    );
    expect(messageText(developmentVersion)).toContain("Development");
    expect(messageText(developmentVersion)).toContain("Non disponibile");
    expect(keyboard(developmentVersion)).toEqual(backToDashboard);
    const custom = controlConfig();
    custom.environment = "preview";
    const customVersion = await renderOwnerControlAction(env.DB, { view: "version" }, custom);
    expect(messageText(customVersion)).toContain("preview");
    expect(keyboard(customVersion)).toEqual(backToDashboard);

    const healthKeyboard = [
      callbackData({ view: "health", refresh: true }),
      callbackData({ view: "dashboard" }),
    ];
    const cachedHealth = vi.fn(() => Promise.reject(new Error("non chiamare")));
    vi.stubGlobal("fetch", cachedHealth);
    const cached = await renderOwnerControlAction(
      env.DB,
      { view: "health", refresh: true },
      controlConfig(),
      { now: new Date(NOW.getTime() + 60_000) },
    );
    expect(messageText(cached)).toContain("Attivo · nessun arretrato");
    expect(keyboard(cached)).toEqual(healthKeyboard);
    expect(cachedHealth).not.toHaveBeenCalled();

    await env.DB.prepare("DELETE FROM owner_control_state").run();
    const unavailable = vi.fn(() => Promise.reject(new Error("provider non disponibile")));
    vi.stubGlobal("fetch", unavailable);
    // Il provider irraggiungibile passa dal backoff Partner: timer finti, non 1,5 s reali.
    const degradedDashboard = await withInstantBackoff(() =>
      renderOwnerControlAction(env.DB, { view: "dashboard" }, controlConfig(), {
        now: new Date(NOW.getTime() + 20 * 60_000),
      }),
    );
    expect(messageText(degradedDashboard)).toContain("Growth non disponibile");
    expect(keyboard(degradedDashboard)).toContain(
      callbackData({ view: "dashboard", refresh: true }),
    );
    const degradedHealth = await withInstantBackoff(() =>
      renderOwnerControlAction(env.DB, { view: "health" }, controlConfig(), {
        now: new Date(NOW.getTime() + 20 * 60_000),
      }),
    );
    expect(messageText(degradedHealth)).toContain("Non verificato");
    expect(keyboard(degradedHealth)).toEqual(healthKeyboard);
    expect(unavailable).toHaveBeenCalled();

    const performance = await readPerformance(env.DB);
    expect(performance.comparison).toMatchObject({
      previous_version: "1.5.3",
      current_version: "1.5.4",
      alerts: [],
    });
  });
});
