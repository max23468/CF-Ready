import { env } from "cloudflare:test";
import { parse, visit } from "graphql";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";

import { readBillingAccount, syncBillingAccount } from "../../app/billing/repository.server";
import { trialLedgerHash } from "../../app/hash.server";
import { reconcileOwnerIncidents } from "../../app/owner-control/incidents.server";
import { deliverOwnerNotifications } from "../../app/owner-notifications/delivery.server";
import { syncPartnerFinancialObservations } from "../../app/owner-notifications/financial-source.server";
import { pollLocalNotifications } from "../../app/owner-notifications/local-billing-source.server";
import { requestPartnerApi } from "../../app/owner-notifications/partner-api.server";
import { pollPartnerEvents } from "../../app/owner-notifications/partner-source.server";
import { operationalSection } from "../../app/owner-notifications/presentation";
import { insertShop } from "../support/lifecycle";
import { withInstantBackoff } from "../support/timers";

const PARTNER_CONFIG = {
  organizationId: "organizzazione",
  appId: "gid://partners/App/cf-ready",
  accessToken: "partner-token-sintetico",
};
const NOW = new Date("2026-08-24T10:00:00.000Z");

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM owner_notifications"),
    env.DB.prepare("DELETE FROM owner_notification_state"),
    env.DB.prepare("DELETE FROM owner_notification_redactions"),
    env.DB.prepare("DELETE FROM billing_events"),
    env.DB.prepare("DELETE FROM app_events"),
    env.DB.prepare("DELETE FROM billing_accounts"),
    env.DB.prepare("DELETE FROM trials"),
    env.DB.prepare("DELETE FROM app_state"),
    env.DB.prepare("DELETE FROM shops"),
  ]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function pollWith(fetcher: unknown, now = NOW) {
  vi.stubGlobal("fetch", fetcher);
  return withInstantBackoff(() => pollPartnerEvents(env.DB, PARTNER_CONFIG, { now }));
}

function requestWith(fetcher: unknown, query = "query { app { id } }", variables = {}) {
  vi.stubGlobal("fetch", fetcher);
  return withInstantBackoff(() => requestPartnerApi(PARTNER_CONFIG, query, variables));
}

async function deliverAt(
  now: Date,
  fetcher: unknown,
  telegram = { botToken: "123456789:abcdefghijklmnopqrstuvwxyz_ABCD", chatId: "987654321" },
) {
  vi.stubGlobal("fetch", fetcher);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  try {
    return await deliverOwnerNotifications(env.DB, telegram);
  } finally {
    vi.useRealTimers();
  }
}

function querySummary(query: string) {
  const enums: string[] = [];
  const fragments: string[] = [];
  const selections: Record<string, string[]> = {};
  visit(parse(query), {
    EnumValue(node) {
      enums.push(node.value);
    },
    InlineFragment(node) {
      fragments.push(node.typeCondition!.name.value);
    },
    Field(node) {
      if (!node.selectionSet) return;
      selections[node.name.value] = node.selectionSet.selections.flatMap((selection) =>
        selection.kind === "Field" ? [selection.name.value] : [],
      );
    },
  });
  return { enums, fragments, selections };
}

test("il poll Partner copre lifecycle e billing con nome store, stato e importo", async () => {
  const shop = await insertShop("ciclo-completo.myshopify.com");
  const testModeSubscription = subscription("SUBSCRIPTION_CHARGE_ACCEPTED", shop, "09:54");
  testModeSubscription.node.charge.test = true;
  const events = [
    relationship("RELATIONSHIP_INSTALLED", shop, "09:50"),
    relationship("RELATIONSHIP_REACTIVATED", shop, "09:51"),
    relationship("RELATIONSHIP_DEACTIVATED", shop, "09:52"),
    relationship("RELATIONSHIP_UNINSTALLED", shop, "09:53"),
    testModeSubscription,
    subscription("SUBSCRIPTION_CHARGE_ACTIVATED", shop, "09:55"),
    subscription("SUBSCRIPTION_CHARGE_CANCELED", shop, "09:56"),
    subscription("SUBSCRIPTION_CHARGE_DECLINED", shop, "09:57"),
    subscription("SUBSCRIPTION_CHARGE_EXPIRED", shop, "09:58"),
    subscription("SUBSCRIPTION_CHARGE_FROZEN", shop, "09:59"),
    subscription("SUBSCRIPTION_CHARGE_UNFROZEN", shop, "09:59:10"),
    oneTime("ONE_TIME_CHARGE_ACCEPTED", shop, "09:59:20"),
    oneTime("ONE_TIME_CHARGE_ACTIVATED", shop, "09:59:30"),
    oneTime("ONE_TIME_CHARGE_DECLINED", shop, "09:59:40"),
    oneTime("ONE_TIME_CHARGE_EXPIRED", shop, "09:59:50"),
  ];
  const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    partnerResponse(events),
  );

  expect(await pollWith(fetcher)).toMatchObject({ inserted: events.length, pages: 1 });
  expect(await pollWith(fetcher)).toMatchObject({ inserted: 0 });

  const { results } = await env.DB.prepare(
    "SELECT notification_kind, subject, body_text, dedupe_key FROM owner_notifications ORDER BY id",
  ).all<{
    notification_kind: string;
    subject: string;
    body_text: string;
    dedupe_key: string;
  }>();
  expect(results.map(({ subject }) => subject)).toEqual([
    "🟢 CF Ready · Nuova installazione",
    "🟢 CF Ready · Reinstallazione",
    "🟡 CF Ready · App disattivata",
    "🔴 CF Ready · Disinstallazione",
    "💳 CF Ready · Acquisto piano accettato",
    "🟢 CF Ready · Piano attivato",
    "🔴 CF Ready · Abbonamento disdetto",
    "🔴 CF Ready · Acquisto piano rifiutato",
    "🟡 CF Ready · Richiesta piano scaduta",
    "🔴 CF Ready · Abbonamento sospeso",
    "🟢 CF Ready · Abbonamento riattivato",
    "💳 CF Ready · Pagamento unico accettato",
    "🟢 CF Ready · Pagamento unico attivato",
    "🔴 CF Ready · Pagamento unico rifiutato",
    "🟡 CF Ready · Pagamento unico scaduto",
  ]);
  for (const notification of results) {
    expect(notification.body_text).toContain("Nome: Negozio CF Ready");
    expect(notification.body_text).toContain(`URL: https://${shop}`);
    expect(notification.body_text).toMatch(/(?:Piano|A): /);
    expect(notification.body_text).toContain("⚙️ Stato operativo");
    expect(notification.body_text).not.toContain("gid://partners/Shop/");
    expect(notification.dedupe_key).toMatch(/^[0-9a-f]{64}$/);
  }
  expect(results.map(({ body_text }) => body_text).join("\n")).toContain(
    "Prossimo addebito: 24 set 2026\n",
  );
  expect(
    results.slice(0, 4).every(({ notification_kind }) => notification_kind === "lifecycle"),
  ).toBe(true);
  expect(results.slice(4).every(({ notification_kind }) => notification_kind === "billing")).toBe(
    true,
  );

  const request = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
  const query = querySummary(request.query);
  expect(query.enums).toEqual(
    expect.arrayContaining([
      "RELATIONSHIP_UNINSTALLED",
      "SUBSCRIPTION_CHARGE_FROZEN",
      "ONE_TIME_CHARGE_ACTIVATED",
    ]),
  );
  expect(query.selections.shop).toEqual(["id", "myshopifyDomain", "name"]);
  expect(query.selections.amount).toEqual(["amount", "currencyCode"]);
  expect(query.fragments).toContain("AppSubscriptionEvent");
  expect(request.variables).toMatchObject({
    appId: PARTNER_CONFIG.appId,
    occurredAtMin: "2026-08-23T10:00:00.000Z",
  });
  expect(fetcher.mock.calls[0][0]).toBe(
    `https://partners.shopify.com/${PARTNER_CONFIG.organizationId}/api/2026-07/graphql.json`,
  );
  expect(fetcher.mock.calls[0][1]).toMatchObject({
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": PARTNER_CONFIG.accessToken,
    },
  });
  expect(
    await env.DB.prepare("SELECT display_name FROM shops WHERE shop_domain = ?").bind(shop).first(),
  ).toMatchObject({ display_name: "Negozio CF Ready" });
});

test("le osservazioni finanziarie distinguono contratto, pagamento e credito pro-rata", async () => {
  const shop = await insertShop("osservazione-finanziaria.myshopify.com");
  const shopId = await shopIdFor(shop);
  const annual = billing("gid://shopify/AppSubscription/annuale-finanza", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_estimate_minor, currency,
       credit_status, requested_at, cancelled_at, is_test, created_at, updated_at
     ) VALUES (?, ?, 'gid://shopify/AppPurchaseOneTime/lifetime-finanza', 2440, 'EUR',
               'pending', '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z', 0,
               '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z')`,
  )
    .bind(shopId, annual.subscription.id)
    .run();
  const fetcher = vi.fn(async () =>
    Response.json({
      data: {
        transactions: {
          edges: [
            {
              cursor: "sale-old-cycle",
              node: {
                __typename: "AppSubscriptionSale",
                id: "gid://partners/AppSubscriptionSale/old-cycle",
                chargeId: annual.subscription.id,
                createdAt: "2025-08-24T10:00:00.000Z",
                grossAmount: { amount: "29.90", currencyCode: "EUR" },
                shop: { myshopifyDomain: shop },
              },
            },
            {
              cursor: "sale-current-earlier",
              node: {
                __typename: "AppSubscriptionSale",
                id: "gid://partners/AppSubscriptionSale/current-earlier",
                chargeId: annual.subscription.id,
                createdAt: "2026-08-24T10:00:00.000Z",
                grossAmount: { amount: "29.90", currencyCode: "EUR" },
                shop: { myshopifyDomain: shop },
              },
            },
            {
              cursor: "sale",
              node: {
                __typename: "AppSubscriptionSale",
                id: "gid://partners/AppSubscriptionSale/1",
                chargeId: annual.subscription.id,
                createdAt: "2026-08-25T10:00:00.000Z",
                grossAmount: { amount: "29.90", currencyCode: "EUR" },
                shop: { myshopifyDomain: shop },
              },
            },
            {
              cursor: "credit",
              node: {
                __typename: "AppSaleAdjustment",
                id: "gid://partners/AppSaleAdjustment/1",
                chargeId: annual.subscription.id,
                createdAt: "2026-08-22T10:00:00.000Z",
                grossAmount: { amount: "-24.40", currencyCode: "EUR" },
                shop: { myshopifyDomain: shop },
              },
            },
            {
              cursor: "vendita-una-tantum",
              node: {
                __typename: "AppOneTimeSale",
                id: "gid://partners/AppOneTimeSale/1",
                chargeId: "gid://shopify/AppPurchaseOneTime/aggiustamento",
                createdAt: "2026-08-23T10:00:01.000Z",
                grossAmount: null,
                shop: { myshopifyDomain: shop },
              },
            },
          ],
          pageInfo: { hasNextPage: false },
        },
      },
    }),
  );

  vi.stubGlobal("fetch", fetcher);
  await expect(
    syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW }),
  ).resolves.toEqual({ observed: 5, checkedAt: NOW.toISOString() });
  expect(
    await env.DB.prepare(
      `SELECT sale_observed_at, sale_checked_at, sale_transaction_gid,
              sale_cycle_start
         FROM billing_accounts WHERE shop_id = ?`,
    )
      .bind(shopId)
      .first(),
  ).toMatchObject({
    sale_observed_at: "2026-08-25T10:00:00.000Z",
    sale_checked_at: NOW.toISOString(),
    sale_transaction_gid: "gid://partners/AppSubscriptionSale/1",
    sale_cycle_start: "2026-08-24",
  });
  expect(
    await env.DB.prepare(
      "SELECT credit_status, credit_observed_at, last_checked_at FROM billing_conversions WHERE shop_id = ?",
    )
      .bind(shopId)
      .first(),
  ).toMatchObject({
    credit_status: "confirmed",
    credit_observed_at: "2026-08-22T10:00:00.000Z",
    last_checked_at: NOW.toISOString(),
  });
});

test("una vendita della prima notte del ciclo in ora italiana resta del ciclo corrente", async () => {
  const shop = await insertShop("vendita-mezzanotte.myshopify.com");
  const shopId = await shopIdFor(shop);
  const annual = billing("gid://shopify/AppSubscription/annuale-mezzanotte", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  // 00:30 del 24 agosto a Roma: la data UTC è ancora il 23, giorno prima dell'inizio locale.
  const sale = financialNode(
    "AppSubscriptionSale",
    "gid://partners/AppSubscriptionSale/mezzanotte",
    annual.subscription.id,
    shop,
    "29.90",
    "EUR",
  );
  sale.node.createdAt = "2026-08-23T22:30:00.000Z";
  const fetcher = vi.fn(async () =>
    Response.json({
      data: { transactions: { edges: [sale], pageInfo: { hasNextPage: false } } },
    }),
  );

  vi.stubGlobal("fetch", fetcher);
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW });

  expect(
    await env.DB.prepare(
      `SELECT sale_transaction_gid, sale_cycle_start FROM billing_accounts WHERE shop_id = ?`,
    )
      .bind(shopId)
      .first(),
  ).toEqual({
    sale_transaction_gid: "gid://partners/AppSubscriptionSale/mezzanotte",
    sale_cycle_start: "2026-08-24",
  });
});

test("una vendita annuale tardiva resta collegata alla conversione dopo il lifetime", async () => {
  const shop = await insertShop("vendita-tardiva.myshopify.com");
  const shopId = await shopIdFor(shop);
  const annual = billing("gid://shopify/AppSubscription/annuale-tardivo", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_estimate_minor, currency,
       credit_status, requested_at, cancelled_at, is_test, created_at, updated_at
     ) VALUES (?, ?, 'gid://shopify/AppPurchaseOneTime/tardivo', 2440, 'EUR',
               'pending', '2026-08-25T10:00:00.000Z', '2026-08-25T10:01:00.000Z', 0,
               '2026-08-25T10:00:00.000Z', '2026-08-25T10:01:00.000Z')`,
  )
    .bind(shopId, annual.subscription.id)
    .run();
  await syncBillingAccount(
    env.DB,
    shop,
    {
      subscription: null,
      latestSubscription: { ...annual.subscription, status: "CANCELLED" },
      oneTime: {
        id: "gid://shopify/AppPurchaseOneTime/tardivo",
        createdAt: "2026-08-25T10:00:00.000Z",
        test: false,
        amount: "89.90",
        currency: "EUR",
      },
      pendingOneTime: false,
    },
    {
      today: "2026-08-25",
      timeZone: "Europe/Rome",
      pricingGeneration: "launch",
      storedAccount: await readBillingAccount(env.DB, shop),
    },
  );

  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      financialResponse([
        financialNode(
          "AppSubscriptionSale",
          "gid://partners/AppSubscriptionSale/tardivo",
          annual.subscription.id,
          shop,
          "29.90",
          "EUR",
        ),
      ]),
    ),
  );
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW });

  expect(
    await env.DB.prepare(
      `SELECT subscription_sale_transaction_gid, subscription_sale_observed_at,
              subscription_sale_amount_minor, subscription_sale_currency
         FROM billing_conversions WHERE shop_id = ?`,
    )
      .bind(shopId)
      .first(),
  ).toMatchObject({
    subscription_sale_transaction_gid: "gid://partners/AppSubscriptionSale/tardivo",
    subscription_sale_amount_minor: 2990,
    subscription_sale_currency: "EUR",
  });
  expect(
    await env.DB.prepare(
      "SELECT plan_kind, sale_transaction_gid FROM billing_accounts WHERE shop_id = ?",
    )
      .bind(shopId)
      .first(),
  ).toMatchObject({ plan_kind: "one_time", sale_transaction_gid: null });
});

test("non interroga le transazioni per un abbonamento ancora in prova", async () => {
  const shop = await insertShop("prova-finanziaria.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.prepare(
    `INSERT INTO billing_accounts (
       shop_id, entitlement_status, plan_kind, pricing_generation, shopify_charge_gid,
       shopify_status, is_test, current_period_start, current_period_end,
       created_at, updated_at
     ) VALUES (?, 'active', 'monthly', 'balanced',
               'gid://shopify/AppSubscription/in-prova', 'ACTIVE', 0, NULL,
               '2026-09-30', ?, ?)`,
  )
    .bind(shopId, NOW.toISOString(), NOW.toISOString())
    .run();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);

  await expect(
    syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW }),
  ).resolves.toEqual({ observed: 0, checkedAt: NOW.toISOString() });
  expect(fetcher).not.toHaveBeenCalled();
});

test("il credito richiede tipo, importo e valuta compatibili ed è idempotente", async () => {
  const cases = [
    ["corretto", "AppSaleAdjustment", "-10.00", "EUR", "confirmed"],
    ["valuta", "AppSaleAdjustment", "-10.00", "USD", "needs_review"],
    ["importo", "AppSaleAdjustment", "-9.00", "EUR", "needs_review"],
    ["credito", "AppSaleCredit", "-10.00", "EUR", "confirmed"],
  ] as const;
  const nodes: ReturnType<typeof financialNode>[] = [];
  for (const [suffix, type, amount, currency] of cases) {
    const shop = await insertShop(`credito-${suffix}.myshopify.com`);
    const shopId = await shopIdFor(shop);
    await env.DB.prepare(
      `INSERT INTO billing_conversions (
         shop_id, subscription_gid, one_time_gid, credit_estimate_minor, currency,
         credit_status, requested_at, cancelled_at, is_test, created_at, updated_at
         ) VALUES (?, ?, ?, 1000, 'EUR', 'pending',
                 '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z',
                 0, '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z')`,
    )
      .bind(
        shopId,
        `gid://shopify/AppSubscription/${suffix}`,
        `gid://shopify/AppPurchaseOneTime/${suffix}`,
      )
      .run();
    nodes.push(
      financialNode(
        type,
        `gid://partners/${type}/${suffix}`,
        `gid://shopify/AppSubscription/${suffix}`,
        shop,
        amount,
        currency,
      ),
    );
  }
  nodes.push(nodes[0]);
  nodes.push(
    financialNode(
      "AppSaleAdjustment",
      "gid://partners/AppSaleAdjustment/estraneo",
      "gid://shopify/AppSubscription/estraneo",
      "credito-corretto.myshopify.com",
      "-10.00",
      "EUR",
    ),
  );

  vi.stubGlobal(
    "fetch",
    vi.fn(async () => financialResponse(nodes)),
  );
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW });
  const { results } = await env.DB.prepare(
    `SELECT s.shop_domain, c.credit_status, c.credit_transaction_gid,
            c.credit_transaction_type, c.credit_amount_minor, c.credit_currency
       FROM billing_conversions c JOIN shops s ON s.id = c.shop_id
      ORDER BY s.shop_domain`,
  ).all<Record<string, unknown>>();
  expect(results).toEqual(
    cases
      .map(([suffix, type, amount, currency, status]) => ({
        shop_domain: `credito-${suffix}.myshopify.com`,
        credit_status: status,
        credit_transaction_gid: `gid://partners/${type}/${suffix}`,
        credit_transaction_type: type,
        credit_amount_minor: Math.round(Number(amount) * 100),
        credit_currency: currency,
      }))
      .toSorted((left, right) => left.shop_domain.localeCompare(right.shop_domain)),
  );
});

test("il poll finanziario pagina gli aggiustamenti e rifiuta payload incompleti", async () => {
  const shop = await insertShop("aggiustamento.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_status, requested_at,
       cancelled_at, is_test, created_at, updated_at
     ) VALUES (?, 'gid://shopify/AppSubscription/aggiustamento',
               'gid://shopify/AppPurchaseOneTime/aggiustamento', 'pending',
               '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z', 0,
               '2026-08-20T10:00:00.000Z', '2026-08-20T10:01:00.000Z')`,
  )
    .bind(shopId)
    .run();
  const pages = [
    Response.json({
      data: {
        transactions: {
          edges: [
            {
              cursor: "pagina-2",
              node: {
                __typename: "AppSaleAdjustment",
                id: "gid://partners/AppSaleAdjustment/1",
                chargeId: "gid://shopify/AppSubscription/aggiustamento",
                createdAt: "2026-08-23T10:00:00.000Z",
                grossAmount: { amount: "-1.00", currencyCode: "EUR" },
                shop: { myshopifyDomain: shop },
              },
            },
          ],
          pageInfo: { hasNextPage: true },
        },
      },
    }),
    Response.json({
      data: { transactions: { edges: [], pageInfo: { hasNextPage: false } } },
    }),
  ];
  const pagedFetcher = vi.fn(async () => pages.shift()!);
  vi.stubGlobal("fetch", pagedFetcher);
  await expect(syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG)).resolves.toMatchObject({
    observed: 1,
  });
  expect(pagedFetcher).toHaveBeenCalledTimes(2);
  await env.DB.prepare("UPDATE billing_conversions SET credit_status = 'pending' WHERE shop_id = ?")
    .bind(shopId)
    .run();

  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ data: { transactions: null } })),
  );
  await expect(syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG)).rejects.toThrow(
    "partner_api_invalid_financial_payload",
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        data: {
          transactions: {
            edges: [{ cursor: "rotto", node: { id: "senza-charge" } }],
            pageInfo: { hasNextPage: false },
          },
        },
      }),
    ),
  );
  await expect(syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG)).rejects.toThrow(
    "partner_api_invalid_financial_transaction",
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      financialResponse([
        financialNode(
          "AppSaleCredit",
          "gid://partners/AppSaleCredit/invalid",
          "gid://shopify/AppSubscription/aggiustamento",
          shop,
          "1.00",
          "euro",
        ),
      ]),
    ),
  );
  await expect(syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG)).rejects.toThrow(
    "partner_api_invalid_financial_transaction",
  );
});

test.each([
  ["chargeId", { chargeId: null }],
  ["shop", { shop: null }],
])("il poll finanziario prosegue quando Shopify restituisce %s nullo", async (_field, nullable) => {
  const shop = await insertShop("vendita-abbinabile.myshopify.com");
  const annual = billing("gid://shopify/AppSubscription/abbinabile", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  const sale = financialNode(
    "AppSubscriptionSale",
    "gid://partners/AppSubscriptionSale/abbinabile",
    annual.subscription.id,
    shop,
    "29.90",
    "EUR",
  );
  sale.node.createdAt = NOW.toISOString();
  const pages = [
    Response.json({
      data: {
        transactions: {
          edges: [{ cursor: "non-abbinabile", node: { ...sale.node, ...nullable } }],
          pageInfo: { hasNextPage: true },
        },
      },
    }),
    financialResponse([sale]),
  ];
  const fetcher = vi.fn(async () => pages.shift()!);
  vi.stubGlobal("fetch", fetcher);

  await expect(
    syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW }),
  ).resolves.toEqual({ observed: 1, checkedAt: NOW.toISOString() });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(
    await env.DB.prepare(
      `SELECT sale_transaction_gid, sale_observed_at, sale_checked_at
         FROM billing_accounts WHERE shop_id = (SELECT id FROM shops WHERE shop_domain = ?)`,
    )
      .bind(shop)
      .first(),
  ).toEqual({
    sale_transaction_gid: sale.node.id,
    sale_observed_at: NOW.toISOString(),
    sale_checked_at: NOW.toISOString(),
  });
});

test("il poll finanziario interroga Partner solo dalla voce pendente più vecchia", async () => {
  const shop = await insertShop("finestra-finanziaria.myshopify.com");
  const shopId = await shopIdFor(shop);
  const annual = billing("gid://shopify/AppSubscription/finestra", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ data: { transactions: { edges: [], pageInfo: { hasNextPage: false } } } }),
  );
  const createdAtMin = () =>
    JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body)).variables.createdAtMin;

  vi.stubGlobal("fetch", fetcher);

  // Mai controllata: la finestra parte dal ciclo corrente, con un margine di due giorni.
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW });
  expect(createdAtMin()).toBe("2026-08-22T00:00:00Z");

  // Già controllata: basta il ritardo tollerato dalla Partner API, non l'intera storia.
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, {
    now: new Date("2026-08-24T11:00:00.000Z"),
  });
  expect(createdAtMin()).toBe("2026-08-17T10:00:00Z");

  // Una conversione mai controllata copre anche la vendita di un ciclo annuale precedente.
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_estimate_minor, currency,
       credit_status, requested_at, is_test, created_at, updated_at
     ) VALUES (?, ?, 'gid://shopify/AppPurchaseOneTime/finestra', 2440, 'EUR', 'pending',
               '2026-08-20T10:00:00.000Z', 0, '2026-08-20T10:00:00.000Z',
               '2026-08-20T10:00:00.000Z')`,
  )
    .bind(shopId, annual.subscription.id)
    .run();
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, {
    now: new Date("2026-08-24T12:00:00.000Z"),
  });
  expect(createdAtMin()).toBe("2025-07-16T10:00:00Z");
  expect(fetcher).toHaveBeenCalledTimes(3);
});

test("recupera una rettifica storica tardiva anche dopo controlli senza risultati", async () => {
  const shop = await insertShop("conversione-tardiva.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_status, requested_at,
       source, is_test, last_checked_at, subscription_sale_transaction_gid,
       created_at, updated_at
     ) VALUES (?, 'gid://shopify/AppSubscription/tardiva',
               'gid://shopify/AppPurchaseOneTime/tardiva', 'needs_review',
               '2026-09-21T07:02:43Z', 'historical_reconciliation', 0,
               '2026-10-30T00:20:00Z', 'gid://partners/AppSubscriptionSale/tardiva',
               '2026-09-21T07:02:43Z', '2026-10-12T08:20:00Z')`,
  )
    .bind(shopId)
    .run();
  const adjustment = financialNode(
    "AppSaleAdjustment",
    "gid://partners/AppSaleAdjustment/tardiva",
    "gid://shopify/AppSubscription/tardiva",
    shop,
    "-32.21",
    "USD",
  );
  adjustment.node.createdAt = "2026-10-12T08:04:25Z";
  const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
    const { createdAtMin } = JSON.parse(String(init?.body)).variables;
    return financialResponse(
      Date.parse(createdAtMin) <= Date.parse(adjustment.node.createdAt) ? [adjustment] : [],
    );
  });
  vi.stubGlobal("fetch", fetcher);
  for (const hour of [1, 2]) {
    await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, {
      now: new Date(`2026-10-30T0${hour}:20:00Z`),
    });
  }
  expect(
    await env.DB.prepare(
      "SELECT credit_status, credit_transaction_gid, credit_amount_minor, credit_currency FROM billing_conversions WHERE shop_id = ?",
    )
      .bind(shopId)
      .first(),
  ).toEqual({
    credit_status: "needs_review",
    credit_transaction_gid: adjustment.node.id,
    credit_amount_minor: -3221,
    credit_currency: "USD",
  });
});

test("segue il ciclo mensile dopo il rinnovo e risolve solo l'alert del ciclo abbinato", async () => {
  const shop = await insertShop("rinnovo-finanziario.myshopify.com");
  const chargeId = "gid://shopify/AppSubscription/rinnovo-finanziario";
  const plan = billing(chargeId, "EVERY_30_DAYS", "2.99");
  plan.subscription.createdAt = "2026-08-01T08:00:00.000Z";
  const sync = async (today: string, periodEnd: string) => {
    vi.setSystemTime(new Date(`${today}T10:00:00.000Z`));
    plan.subscription.currentPeriodEnd = `${periodEnd}T08:00:00.000Z`;
    await syncBillingAccount(env.DB, shop, plan, {
      today,
      timeZone: "Europe/Rome",
      pricingGeneration: "launch",
    });
  };
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  const currentSale = financialNode(
    "AppSubscriptionSale",
    "gid://partners/AppSubscriptionSale/nuova",
    chargeId,
    shop,
    "2.99",
    "EUR",
  );
  currentSale.node.createdAt = "2026-08-31T09:00:00.000Z";
  const lateSale = financialNode(
    "AppSubscriptionSale",
    "gid://partners/AppSubscriptionSale/tardiva",
    chargeId,
    shop,
    "2.99",
    "EUR",
  );
  lateSale.node.createdAt = "2026-08-10T09:00:00.000Z";
  const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
    const { createdAtMin } = JSON.parse(String(init?.body)).variables;
    const visible = new Date() >= new Date("2026-09-08") ? [lateSale, currentSale] : [currentSale];
    return financialResponse(
      visible.filter(({ node }) => Date.parse(node.createdAt) >= Date.parse(createdAtMin)),
    );
  });
  vi.stubGlobal("fetch", fetcher);
  const incident = () =>
    env.DB.prepare(
      "SELECT fingerprint, status FROM owner_operational_incidents WHERE incident_key LIKE 'billing_sale:%'",
    ).first();
  const currentSaleId = () =>
    env.DB.prepare(
      "SELECT sale_transaction_gid FROM billing_accounts WHERE shop_id = (SELECT id FROM shops WHERE shop_domain = ?)",
    )
      .bind(shop)
      .first<string | null>("sale_transaction_gid");

  await sync("2026-08-01", "2026-08-31");
  vi.setSystemTime(new Date("2026-08-31T10:00:00.000Z"));
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG);
  expect(await currentSaleId()).toBeNull();

  await sync("2026-08-31", "2026-09-30");
  await sync("2026-09-06", "2026-09-30");
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG);
  await reconcileOwnerIncidents(env.DB, new Date());
  expect(await incident()).toBeNull();
  expect(await currentSaleId()).toBe(currentSale.node.id);

  await sync("2026-09-07", "2026-09-30");
  await reconcileOwnerIncidents(env.DB, new Date());
  expect(await incident()).toEqual({ fingerprint: "2026-08-01", status: "active" });

  vi.setSystemTime(new Date("2026-09-08T10:00:00.000Z"));
  await syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG);
  await reconcileOwnerIncidents(env.DB, new Date());
  expect(await incident()).toEqual({ fingerprint: "2026-08-01", status: "resolved" });
  expect(await currentSaleId()).toBe(currentSale.node.id);
  expect(
    await env.DB.prepare("SELECT sale_transaction_gid FROM billing_monthly_sale_followups").all(),
  ).toMatchObject({ results: [{ sale_transaction_gid: lateSale.node.id }] });
});

test("il poll finanziario non interroga Partner senza osservazioni pendenti", async () => {
  const shop = await insertShop("conversione-in-prova.myshopify.com");
  await env.DB.prepare(
    `INSERT INTO billing_conversions (
       shop_id, subscription_gid, one_time_gid, credit_estimate_minor, currency,
       credit_status, requested_at, cancelled_at, is_test, created_at, updated_at
     ) SELECT id, 'gid://shopify/AppSubscription/trial',
              'gid://shopify/AppPurchaseOneTime/trial', 0, 'EUR', 'not_applicable',
              ?, ?, 0, ?, ? FROM shops WHERE shop_domain = ?`,
  )
    .bind(NOW.toISOString(), NOW.toISOString(), NOW.toISOString(), NOW.toISOString(), shop)
    .run();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  await expect(
    syncPartnerFinancialObservations(env.DB, PARTNER_CONFIG, { now: NOW }),
  ).resolves.toEqual({ observed: 0, checkedAt: NOW.toISOString() });
  expect(fetcher).not.toHaveBeenCalled();
});

test("un piano attivato dopo un altro viene notificato come passaggio esplicito", async () => {
  const shop = await insertShop("cambio-piano.myshopify.com");
  const monthly = billing("gid://shopify/AppSubscription/mensile", "EVERY_30_DAYS", "2.99");
  await syncBillingAccount(env.DB, shop, monthly, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: null,
  });
  const stored = await readBillingAccount(env.DB, shop);
  const annual = billing("gid://shopify/AppSubscription/annuale", "ANNUAL", "29.90");
  await syncBillingAccount(env.DB, shop, annual, {
    today: "2026-08-24",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
    storedAccount: stored,
  });

  const fetcher = vi.fn(async () =>
    partnerResponse([
      {
        cursor: "cursor-cambio",
        node: {
          type: "SUBSCRIPTION_CHARGE_ACTIVATED",
          occurredAt: "2026-08-24T09:59:00.000Z",
          shop: {
            id: "gid://partners/Shop/cambio",
            myshopifyDomain: shop,
            name: "Cambio Piano",
          },
          charge: {
            id: "gid://shopify/AppSubscription/annuale",
            name: "CF Ready — abbonamento annuale",
            amount: { amount: "29.90", currencyCode: "EUR" },
            billingOn: "2027-08-24T09:59:00.000Z",
            test: false,
          },
        },
      },
    ]),
  );
  await pollWith(fetcher);

  expect(
    await env.DB.prepare("SELECT subject, body_text FROM owner_notifications").first(),
  ).toMatchObject({
    subject: "🔄 CF Ready · Piano cambiato",
    body_text: expect.stringContaining(
      "Da: Mensile\nA: CF Ready — abbonamento annuale\nImporto: 29,90 € / anno",
    ),
  });
  expect(
    await env.DB.prepare(
      `SELECT charge_activated_at FROM billing_accounts b
       JOIN shops s ON s.id = b.shop_id WHERE s.shop_domain = ?`,
    )
      .bind(shop)
      .first(),
  ).toMatchObject({ charge_activated_at: "2026-08-24T09:59:00.000Z" });
});

test("attivazione, scadenza e conversione della prova includono nome store e durata", async () => {
  const started = await insertTrialShop("prova-avviata.myshopify.com", "active");
  const expired = await insertTrialShop("prova-scaduta.myshopify.com", "expired");
  const converted = await insertTrialShop("prova-convertita.myshopify.com", "converted");
  await seedBillingAccount(converted.shopId, "annual");
  await env.DB.batch([
    trialEvent(started.shopId, "trial_started", "2026-08-24T09:57:00.000Z"),
    trialEvent(expired.shopId, "trial_expired", "2026-08-24T09:58:00.000Z"),
    trialEvent(converted.shopId, "trial_converted", "2026-08-24T09:59:00.000Z"),
  ]);

  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 3 });
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 0 });
  const { results } = await env.DB.prepare(
    "SELECT notification_kind, subject, body_text FROM owner_notifications ORDER BY id",
  ).all<Record<string, string>>();
  expect(results).toMatchObject([
    {
      notification_kind: "trial",
      subject: "🧪 CF Ready · Prova gratuita attivata",
      body_text: expect.stringContaining(
        `Nome: Prova avviata\nURL: https://${started.shop}\n\n` +
          `🧪 Prova\nStato: Attiva\nPiano: Prova gratuita\n` +
          `Termine prova: 7 set 2026\nGiorni disponibili: 14`,
      ),
    },
    {
      subject: "🟡 CF Ready · Prova gratuita terminata",
      body_text: expect.stringContaining(
        `Nome: Prova scaduta\nURL: https://${expired.shop}\n\n` +
          `🧪 Prova\nStato: Terminata\nPiano: Prova gratuita (terminata)`,
      ),
    },
    {
      subject: "🟢 CF Ready · Piano approvato durante la prova",
      body_text: expect.stringContaining(
        `Nome: Prova convertita\nURL: https://${converted.shop}\n\n` +
          `🧪 Prova\nStato: Piano approvato\nPiano: Annuale`,
      ),
    },
  ]);
});

test("onboarding e attivazione Validation generano notifiche operative dedicate", async () => {
  const shop = await insertShop("operativo.myshopify.com");
  const shopRow = await env.DB.prepare("SELECT id FROM shops WHERE shop_domain = ?")
    .bind(shop)
    .first<{ id: number }>();
  const at = "2026-08-24T10:20:00.000Z";
  await env.DB.batch([
    env.DB.prepare("UPDATE shops SET display_name = 'Atelier <CF & Ready>' WHERE id = ?").bind(
      shopRow!.id,
    ),
    env.DB.prepare(
      `INSERT INTO app_state (
         shop_id, validation_enabled, onboarding_status, onboarding_step, updated_at
       ) VALUES (?, 0, 'completed', 1, ?)`,
    ).bind(shopRow!.id, at),
    trialEvent(shopRow!.id, "onboarding_completed", "2026-08-24T10:20:00.000Z", "onboarding"),
    trialEvent(shopRow!.id, "validation_enabled", "2026-08-24T10:21:00.000Z", "validation"),
    trialEvent(shopRow!.id, "validation_disabled", "2026-08-24T10:22:00.000Z", "validation"),
  ]);

  expect(await pollLocalNotifications(env.DB, new Date("2026-08-24T10:30:00.000Z"))).toMatchObject({
    inserted: 3,
  });
  const { results } = await env.DB.prepare(
    `SELECT notification_kind, subject, body_text FROM owner_notifications ORDER BY id`,
  ).all<Record<string, string>>();
  expect(results.map(({ notification_kind }) => notification_kind)).toEqual([
    "lifecycle",
    "lifecycle",
    "lifecycle",
  ]);
  expect(results.map(({ subject }) => subject)).toEqual([
    "✅ CF Ready · Onboarding completato",
    "🟢 CF Ready · Validation attivata",
    "🟡 CF Ready · Validation disattivata",
  ]);
  expect(results[0].body_text).toContain("Onboarding: Completato");
  expect(results[1].body_text).toContain("Validation: Attiva");
  expect(results[2].body_text).toContain("Validation: Non attiva");
  expect(results.every(({ body_text }) => body_text.includes("Nome: Atelier <CF & Ready>"))).toBe(
    true,
  );
});

test("paginazione Partner e checkpoint restano idempotenti", async () => {
  const requests: Array<{ init?: RequestInit }> = [];
  const shop = "pagine.myshopify.com";
  const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ init });
    const after = JSON.parse(String(init?.body)).variables.after as string | null;
    return partnerResponse(
      [
        relationship(
          after ? "RELATIONSHIP_REACTIVATED" : "RELATIONSHIP_INSTALLED",
          shop,
          after ? "09:59" : "09:58",
        ),
      ],
      !after,
    );
  });
  expect(await pollWith(fetcher)).toMatchObject({ inserted: 2, pages: 2 });
  expect(JSON.parse(String(requests[1].init?.body)).variables.after).toBe("cursor-09:58");
});

test("il replay di eventi già notificati non rilegge nome store e snapshot", async () => {
  const shop = await insertShop("replay.myshopify.com");
  const events = [
    relationship("RELATIONSHIP_INSTALLED", shop, "09:50"),
    subscription("SUBSCRIPTION_CHARGE_ACTIVATED", shop, "09:55"),
  ];
  const fetcher = vi.fn(async () => partnerResponse(events));
  const prepare = vi.spyOn(env.DB, "prepare");
  const readsDisplayName = () =>
    prepare.mock.calls.filter(([sql]) => sql.includes("display_name")).length;
  onTestFinished(() => prepare.mockRestore());

  await pollWith(fetcher);
  // La prima lettura deve usare la colonna: altrimenti il controllo sul replay sarebbe vuoto.
  expect(readsDisplayName()).toBeGreaterThan(0);
  prepare.mockClear();

  expect(await pollWith(fetcher)).toMatchObject({ inserted: 0 });
  expect(prepare).toHaveBeenCalled();
  expect(readsDisplayName()).toBe(0);
});

test("shop/redact blocca eventi Partner precedenti ma consente una reinstallazione successiva", async () => {
  const shop = "redatto.myshopify.com";
  await env.DB.prepare(
    "INSERT INTO owner_notification_redactions (shop_hash, redacted_at) VALUES (?, ?)",
  )
    .bind(await trialLedgerHash(shop), "2026-08-24T09:55:00.000Z")
    .run();
  const fetcher = vi.fn(async () =>
    partnerResponse([
      relationship("RELATIONSHIP_UNINSTALLED", shop, "09:54"),
      relationship("RELATIONSHIP_REACTIVATED", shop, "09:56"),
    ]),
  );

  expect(await pollWith(fetcher)).toMatchObject({ inserted: 1 });
  expect(await env.DB.prepare("SELECT subject FROM owner_notifications").first()).toMatchObject({
    subject: "🟢 CF Ready · Reinstallazione",
  });
});

test("un errore Partner non avanza il checkpoint", async () => {
  await expect(
    pollWith(vi.fn(async () => Response.json({ errors: [{ message: "errore" }] }))),
  ).rejects.toThrow("partner_api_graphql_error");
  expect(
    await env.DB.prepare(
      "SELECT state_value FROM owner_notification_state WHERE state_key = 'partner_events_polled_at'",
    ).first(),
  ).toBeNull();
});

test("il replay Partner recupera un evento pubblicato con quasi un giorno di ritardo", async () => {
  const shop = await insertShop("partner-in-ritardo.myshopify.com");
  await env.DB.prepare(
    `INSERT INTO owner_notification_state (state_key, state_value, updated_at)
     VALUES ('partner_events_polled_at', ?, ?)`,
  )
    .bind("2026-08-24T09:55:00.000Z", "2026-08-24T09:55:00.000Z")
    .run();
  const delayed = relationship("RELATIONSHIP_INSTALLED", shop, "09:00");
  delayed.node.occurredAt = "2026-08-23T10:00:00.000Z";
  const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    partnerResponse([delayed]),
  );

  expect(await pollWith(fetcher)).toMatchObject({
    inserted: 1,
  });
  const request = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
  expect(request.variables.occurredAtMin).toBe("2026-08-23T09:55:00.000Z");
});

test("il billing locale recupera un'attivazione assente dagli eventi Partner", async () => {
  const shop = await insertShop("billing-fallback.myshopify.com");
  const shopId = await shopIdFor(shop);
  await seedBillingAccount(shopId, "monthly");
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppSubscription/fallback",
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:58:00.000Z",
    previousPlanKind: "none",
  });

  expect(await pollWith(vi.fn(async () => partnerResponse([])))).toMatchObject({ inserted: 0 });
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 0 });
  expect(
    await env.DB.prepare(
      "SELECT notification_kind, subject, body_text FROM owner_notifications",
    ).first(),
  ).toMatchObject({
    notification_kind: "billing",
    subject: "🟢 CF Ready · Piano attivato",
    body_text: expect.stringContaining("Piano: Mensile\nImporto: 2,99 € / mese"),
  });
});

test("il primo cursore billing recupera solo i gap nati dopo l'attivazione dell'outbox", async () => {
  const shop = await insertShop("billing-bootstrap.myshopify.com");
  const shopId = await shopIdFor(shop);
  await seedBillingAccount(shopId, "monthly");
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppPurchaseOneTime/prima-outbox",
    eventType: "active",
    planKind: "one_time",
    occurredAt: "2026-08-20T09:00:00.000Z",
    previousPlanKind: "none",
  });
  await env.DB.prepare(
    `INSERT INTO owner_notifications (
       dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at,
       status, available_at, sent_at, created_at, updated_at
     ) VALUES ('outbox-attiva', 'lifecycle', ?, 'evento esistente', 'corpo', ?,
               'sent', ?, ?, ?, ?)`,
  )
    .bind(
      shop,
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
    )
    .run();
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppSubscription/dopo-outbox",
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:30:00.000Z",
    previousPlanKind: "none",
  });

  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });
  const { results } = await env.DB.prepare(
    "SELECT subject FROM owner_notifications WHERE notification_kind = 'billing'",
  ).all<{ subject: string }>();
  expect(results).toEqual([{ subject: "🟢 CF Ready · Piano attivato" }]);
});

test("Partner e riconciliazione locale producono una sola notifica di attivazione", async () => {
  const shop = await insertShop("billing-doppia-fonte.myshopify.com");
  const shopId = await shopIdFor(shop);
  await seedBillingAccount(shopId, "monthly");
  const resourceId = "gid://shopify/AppSubscription/doppia-fonte";
  await insertBillingEvent({
    shopId,
    resourceId,
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:58:00.000Z",
    previousPlanKind: "none",
  });
  const partner = subscription("SUBSCRIPTION_CHARGE_ACTIVATED", shop, "09:59");
  partner.node.charge.id = resourceId;

  expect(await pollWith(vi.fn(async () => partnerResponse([partner])))).toMatchObject({
    inserted: 1,
  });
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 0 });
  expect(
    await env.DB.prepare("SELECT COUNT(*) AS count FROM owner_notifications").first(),
  ).toMatchObject({ count: 1 });
});

test("il cursore locale per ID non perde eventi inseriti con un timestamp arretrato", async () => {
  const shop = await insertTrialShop("cursore-id.myshopify.com", "active");
  await trialEvent(shop.shopId, "trial_started", "2026-08-24T09:58:00.000Z").run();
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });

  await trialEvent(
    shop.shopId,
    "validation_enabled",
    "2026-08-20T09:58:00.000Z",
    "validation",
  ).run();
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });
  expect(
    await env.DB.prepare(
      "SELECT subject FROM owner_notifications WHERE subject LIKE '%Validation%'",
    ).first(),
  ).toMatchObject({ subject: "🟢 CF Ready · Validation attivata" });
});

test("rilevamento e riparazione di Validation duplicate arrivano all'owner", async () => {
  const shop = await insertTrialShop("duplicati-owner.myshopify.com", "active");
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, metadata_json, occurred_at)
       VALUES (?, 'validation_duplicates_detected', 'validation', '{"found_count":2}', ?)`,
    ).bind(shop.shopId, "2026-08-24T09:58:00.000Z"),
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, metadata_json, occurred_at)
       VALUES (?, 'validation_duplicates_repaired', 'validation', ?, ?)`,
    ).bind(
      shop.shopId,
      '{"found_count":2,"deleted_count":1,"enabled":true}',
      "2026-08-24T09:59:00.000Z",
    ),
  ]);

  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 2 });
  const { results } = await env.DB.prepare(
    `SELECT subject, body_text FROM owner_notifications
      WHERE subject LIKE '%duplicate%' ORDER BY id`,
  ).all<{ subject: string; body_text: string }>();
  expect(results.map(({ subject }) => subject)).toEqual([
    "🟠 CF Ready · Validation duplicate",
    "🛠️ CF Ready · Validation duplicate riparate",
  ]);
  expect(results[0]!.body_text).toContain("Trovate: 2");
  expect(results[1]!.body_text).toContain("Eliminate: 1");
  expect(results[1]!.body_text).toContain("Controllo nel checkout: attivo");
});

test("il fallback locale copre l'intero ciclo commerciale osservabile da Shopify Admin", async () => {
  const cases = [
    ["attivo", "active", "monthly", "none", "🟢 CF Ready · Piano attivato"],
    ["cambio", "active", "annual", "monthly", "🔄 CF Ready · Piano cambiato"],
    ["disdetto", "ending", "monthly", "monthly", "🟡 CF Ready · Abbonamento in scadenza"],
    ["terminato", "expired", "none", "monthly", "🟡 CF Ready · Abbonamento terminato"],
    ["rimborsato", "refunded", "one_time", "one_time", "🔴 CF Ready · Pagamento unico rimborsato"],
  ] as const;

  for (const [slug, eventType, planKind, previousPlanKind] of cases) {
    const shop = await insertShop(`${slug}.myshopify.com`);
    const shopId = await shopIdFor(shop);
    await seedBillingAccount(shopId, planKind === "annual" ? "annual" : "monthly");
    await insertBillingEvent({
      shopId,
      resourceId: `gid://shopify/AppSubscription/${slug}`,
      eventType,
      planKind,
      occurredAt: "2026-08-24T09:58:00.000Z",
      previousPlanKind,
    });
  }

  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: cases.length });
  const { results } = await env.DB.prepare(
    "SELECT subject FROM owner_notifications ORDER BY id",
  ).all<{ subject: string }>();
  expect(results.map(({ subject }) => subject)).toEqual(cases.map((entry) => entry[4]));
});

test("installazione e disinstallazione locali coprono Partner senza duplicare", async () => {
  const shop = await insertShop("lifecycle-fallback.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.prepare(
    `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
     VALUES (?, 'app_installed', 'lifecycle', ?)`,
  )
    .bind(shopId, "2026-08-24T09:58:00.000Z")
    .run();
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });
  expect(
    await pollWith(
      vi.fn(async () => partnerResponse([relationship("RELATIONSHIP_INSTALLED", shop, "09:58")])),
    ),
  ).toMatchObject({ inserted: 0 });

  const reverseShop = await insertShop("lifecycle-partner-prima.myshopify.com");
  const reverseShopId = await shopIdFor(reverseShop);
  expect(
    await pollWith(
      vi.fn(async () =>
        partnerResponse([relationship("RELATIONSHIP_INSTALLED", reverseShop, "09:58")]),
      ),
    ),
  ).toMatchObject({ inserted: 1 });
  await env.DB.prepare(
    `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
     VALUES (?, 'app_installed', 'lifecycle', ?)`,
  )
    .bind(reverseShopId, "2026-08-24T09:58:00.000Z")
    .run();
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 0 });

  await env.DB.batch([
    env.DB.prepare("UPDATE shops SET installation_status = 'uninstalled' WHERE id = ?").bind(
      shopId,
    ),
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
       VALUES (?, 'app_uninstalled', 'lifecycle', ?)`,
    ).bind(shopId, "2026-08-24T09:59:00.000Z"),
  ]);
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 1 });
  const { results } = await env.DB.prepare(
    "SELECT subject FROM owner_notifications ORDER BY id",
  ).all<{ subject: string }>();
  expect(results.map(({ subject }) => subject)).toEqual([
    "🟢 CF Ready · Nuova installazione",
    "🟢 CF Ready · Nuova installazione",
    "🔴 CF Ready · Disinstallazione",
  ]);
});

test("Telegram ritenta senza duplicare e invia una Rich Message strutturata", async () => {
  const shop = "telegram.myshopify.com";
  await pollWith(
    vi.fn(async () =>
      partnerResponse([
        relationship("RELATIONSHIP_INSTALLED", shop, "09:58", "Atelier <CF & Ready>"),
      ]),
    ),
  );
  const telegram = {
    botToken: "123456789:abcdefghijklmnopqrstuvwxyz_ABCD",
    chatId: "987654321",
  };
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ok: false, description: "errore sintetico" }))
    .mockResolvedValueOnce(Response.json({ ok: true, result: { message_id: 1 } }));

  expect(await deliverAt(new Date("2026-08-24T10:01:00.000Z"), send, telegram)).toEqual({
    sent: 0,
    failed: 1,
  });
  expect(
    await env.DB.prepare("SELECT status, attempts, available_at FROM owner_notifications").first(),
  ).toMatchObject({
    status: "pending",
    attempts: 1,
    available_at: "2026-08-24T10:06:00.000Z",
  });
  expect(await deliverAt(new Date("2026-08-24T10:06:00.000Z"), send, telegram)).toEqual({
    sent: 1,
    failed: 0,
  });

  expect(send.mock.calls[1][0]).toBe(
    `https://api.telegram.org/bot${telegram.botToken}/sendRichMessage`,
  );
  expect(send.mock.calls[1][1]).toMatchObject({
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const message = JSON.parse(String(send.mock.calls[1][1]?.body));
  expect(message).toMatchObject({
    chat_id: telegram.chatId,
    rich_message: { skip_entity_detection: true },
  });
  expect(message).not.toHaveProperty("protect_content");
  expect(message).not.toHaveProperty("parse_mode");
  expect(message).not.toHaveProperty("link_preview_options");
  const blocks = message.rich_message.blocks as Array<Record<string, unknown>>;
  expect(blocks[0]).toEqual({
    type: "heading",
    text: "🟢 CF Ready · Nuova installazione",
    size: 2,
  });
  expect(blocks).toContainEqual({
    type: "table",
    cells: [
      [{ text: { type: "bold", text: "Nome" }, is_header: true }, { text: "Atelier <CF & Ready>" }],
    ],
    is_bordered: true,
    is_striped: true,
    is_compact: true,
    caption: "🏪 Store",
  });
  expect(blocks).toContainEqual({
    type: "buttons",
    buttons: [
      { text: "Apri store", style: "primary", url: `https://${shop}` },
      { text: "Copia URL", copy_text: { text: `https://${shop}` } },
    ],
    align: "center",
  });
  expect(blocks).toContainEqual({
    type: "footer",
    text: expect.stringContaining("🕒 Evento:"),
  });
  expect(JSON.stringify(blocks)).toContain("Nessun piano attivo");
  expect(JSON.stringify(message)).not.toContain("gid://partners/Shop/");
});

test("un claim interrotto al quinto tentativo diventa terminale senza un sesto invio", async () => {
  await env.DB.prepare(
    `INSERT INTO owner_notifications (
       dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at, status,
       attempts, available_at, claim_token, claimed_at, created_at, updated_at
     ) VALUES (
       'claim-esaurito', 'lifecycle', 'claim-test.myshopify.com', 'oggetto', 'corpo', ?, 'processing', 5, ?,
       'claim-precedente', ?, ?, ?
     )`,
  )
    .bind(
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
    )
    .run();
  const send = vi.fn();
  expect(await deliverAt(new Date("2026-08-24T09:16:00.000Z"), send)).toEqual({
    sent: 0,
    failed: 0,
  });
  expect(send).not.toHaveBeenCalled();
  expect(
    await env.DB.prepare(
      "SELECT status, attempts, last_error_code FROM owner_notifications",
    ).first(),
  ).toMatchObject({
    status: "failed",
    attempts: 5,
    last_error_code: "telegram_send_interrupted",
  });
});

test("un evento Partner incompleto non blocca pagina, checkpoint o diagnostica sicura", async () => {
  const invalidEvent = {
    ...relationship("RELATIONSHIP_UNINSTALLED", "rimosso.myshopify.com", "09:58"),
    node: {
      type: "RELATIONSHIP_UNINSTALLED",
      occurredAt: "2026-08-24T09:58:00.000Z",
      shop: null,
    },
  };
  const validEvent = relationship("RELATIONSHIP_INSTALLED", "valido.myshopify.com", "09:59");
  const fetcher = vi.fn(async () => partnerResponse([invalidEvent, validEvent]));
  await insertShop("valido.myshopify.com");

  await expect(pollWith(fetcher)).resolves.toMatchObject({
    inserted: 1,
    skipped: 1,
    diagnosticErrorCodes: ["partner_api_event_missing_shop"],
  });
  expect(
    await env.DB.prepare(
      `SELECT json_extract(metadata_json, '$.error_code') AS error_code
         FROM app_events WHERE event_name = 'owner_notification_partner_event_skipped'`,
    ).first("error_code"),
  ).toBe("partner_api_event_missing_shop");

  await expect(pollWith(fetcher, new Date("2026-08-24T10:05:00.000Z"))).resolves.toMatchObject({
    inserted: 0,
    skipped: 1,
    diagnosticErrorCodes: [],
  });
});

test.each([
  new Response("temporaneo", { status: 503 }),
  new Response("limite", { status: 429 }),
  Response.json({ errors: [{ extensions: { code: "429" } }] }),
  Response.json({ errors: [{ extensions: { code: "500" } }] }),
])("Partner recupera un errore transitorio senza perdere la query", async (response) => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(response)
    .mockResolvedValueOnce(Response.json({ data: { recovered: true } }));
  await expect(
    requestWith(fetcher, "query Recovery { app { id } }", { first: 1 }),
  ).resolves.toEqual({ data: { recovered: true } });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls[1][1]?.body).toEqual(fetcher.mock.calls[0][1]?.body);
  expect(fetcher.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
});

test("Partner limita i retry di rete e non espone dettagli riservati", async () => {
  const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error("token e URL riservati"));
  await expect(requestWith(fetcher)).rejects.toThrow(/^partner_api_network_failed$/);
  expect(fetcher).toHaveBeenCalledTimes(3);
});

test.each([401, 403, 404])("Partner non ritenta HTTP %s", async (status) => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("riservato", { status }));
  await expect(requestWith(fetcher)).rejects.toThrow(`partner_api_http_${status}`);
  expect(fetcher).toHaveBeenCalledOnce();
});

test("Partner non anticipa un Retry-After oltre il budget del ciclo", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 429, headers: { "Retry-After": "120" } }));
  await expect(requestWith(fetcher)).rejects.toThrow("partner_api_http_429");
  expect(fetcher).toHaveBeenCalledOnce();
});

test.each(["transport", "body"])(
  "Partner distingue il timeout %s e limita i tentativi",
  async (phase) => {
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    try {
      const response = Response.json({ data: {} });
      vi.spyOn(response, "json").mockRejectedValue(new Error("aborted"));
      const fetcher =
        phase === "transport"
          ? vi.fn<typeof fetch>().mockRejectedValue(new Error("aborted"))
          : vi.fn<typeof fetch>().mockResolvedValue(response);
      await expect(requestWith(fetcher)).rejects.toThrow("partner_api_timeout");
      expect(fetcher).toHaveBeenCalledTimes(3);
      expect(timeout).toHaveBeenCalledWith(10_000);
    } finally {
      timeout.mockRestore();
    }
  },
);

test("Partner rispetta Retry-After prima di ripetere la lettura", async () => {
  vi.useFakeTimers();
  try {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "2" } }))
      .mockResolvedValueOnce(Response.json({ data: {} }));
    const pending = requestWith(fetcher);
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toEqual({ data: {} });
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

test("Partner conserva il cursore quando fallisce e recupera al ciclo successivo", async () => {
  const checkpoint = "2026-08-24T09:00:00.000Z";
  await env.DB.prepare(
    "INSERT INTO owner_notification_state (state_key,state_value,updated_at) VALUES (?,?,?)",
  )
    .bind("partner_events_polled_at", checkpoint, checkpoint)
    .run();
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(partnerResponse([]));
  await expect(pollWith(fetcher)).rejects.toThrow("partner_api_http_403");
  expect(
    await env.DB.prepare(
      "SELECT state_value FROM owner_notification_state WHERE state_key='partner_events_polled_at'",
    ).first("state_value"),
  ).toBe(checkpoint);
  await pollWith(fetcher);
  expect(fetcher.mock.calls[1][1]?.body).toEqual(fetcher.mock.calls[0][1]?.body);
  expect(
    await env.DB.prepare(
      "SELECT state_value FROM owner_notification_state WHERE state_key='partner_events_polled_at'",
    ).first("state_value"),
  ).toBe(NOW.toISOString());
});

test("i confini Partner rifiutano configurazione, trasporto, JSON e paginazione invalidi", async () => {
  for (const config of [
    { ...PARTNER_CONFIG, organizationId: " " },
    { ...PARTNER_CONFIG, appId: " " },
    { ...PARTNER_CONFIG, accessToken: " " },
  ]) {
    await expect(pollPartnerEvents(env.DB, config, { now: NOW })).rejects.toThrow(
      "partner_api_configuration_incomplete",
    );
  }

  const cases: Array<[string, Response]> = [
    ["partner_api_http_503", new Response("errore", { status: 503 })],
    ["partner_api_invalid_json", new Response("non-json")],
    ["partner_api_invalid_payload", Response.json(null)],
    ["partner_api_invalid_payload", Response.json({ data: { app: { events: null } } })],
  ];
  for (const [code, response] of cases) {
    await expect(pollWith(vi.fn(async () => response.clone()))).rejects.toThrow(code);
  }
  await expect(
    pollWith(
      vi.fn(async () => {
        throw new Error("rete");
      }),
    ),
  ).rejects.toThrow("partner_api_network_failed");

  const repeatedCursor = vi.fn(async () =>
    partnerResponse(
      [relationship("RELATIONSHIP_INSTALLED", "cursor.myshopify.com", "09:58")],
      true,
    ),
  );
  await expect(pollWith(repeatedCursor)).rejects.toThrow("partner_api_invalid_cursor");

  let page = 0;
  const endlessPages = vi.fn(async () =>
    partnerResponse(
      [
        {
          ...relationship("RELATIONSHIP_INSTALLED", "bounded.myshopify.com", "09:58"),
          cursor: String(++page),
        },
      ],
      true,
    ),
  );
  await expect(pollWith(endlessPages)).rejects.toThrow("partner_api_page_limit");
  expect(endlessPages).toHaveBeenCalledTimes(100);
  expect(
    await env.DB.prepare(
      "SELECT state_value FROM owner_notification_state WHERE state_key = 'partner_events_polled_at'",
    ).first(),
  ).toBeNull();
});

test("le opzioni predefinite di poll usano orologio e fetch globali senza effetti esterni", async () => {
  const fetcher = vi.fn(async () => partnerResponse([]));
  vi.stubGlobal("fetch", fetcher);
  try {
    expect(await pollPartnerEvents(env.DB, PARTNER_CONFIG)).toMatchObject({
      inserted: 0,
      pages: 1,
    });
    expect(await pollLocalNotifications(env.DB)).toMatchObject({ inserted: 0, pages: 2 });
  } finally {
    vi.unstubAllGlobals();
  }
});

test("il poll locale rifiuta timestamp ed eventi billing fuori contratto", async () => {
  const shop = await insertShop("payload-locale.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.prepare(
    `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
     VALUES (?, 'trial_started', 'billing', 'non-data')`,
  )
    .bind(shopId)
    .run();
  await expect(pollLocalNotifications(env.DB, NOW)).rejects.toThrow("app_event_invalid_timestamp");

  await env.DB.prepare("DELETE FROM app_events").run();
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppSubscription/invalido",
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:58:00.000Z",
    previousPlanKind: "none",
  });
  await env.DB.prepare("UPDATE billing_events SET shopify_resource_gid = ''").run();
  await expect(pollLocalNotifications(env.DB, NOW)).rejects.toThrow(
    "billing_event_invalid_payload",
  );
});

test("il poll billing ignora una riga rimasta senza store", async () => {
  const missingShopEvent = {
    id: 7,
    shop_domain: null,
    shopify_resource_gid: "gid://shopify/AppSubscription/store-assente",
    event_type: "active",
    status: "monthly",
    amount_minor: 299,
    currency: "EUR",
    period_end: "2026-09-24",
    occurred_at: "2026-08-24T09:59:00.000Z",
    previous_plan_kind: "none",
  };
  let billingRows = [missingShopEvent];
  const served: string[] = [];
  const db = {
    prepare(sql: string) {
      const statement = {
        bind: () => statement,
        first: async () => {
          if (sql.includes("FROM owner_notification_state")) {
            served.push("cursor");
            return null;
          }
          if (sql.includes("MIN(created_at)")) {
            served.push("coverage");
            return { created_at: null };
          }
          if (sql.includes("MAX(id)")) {
            served.push("start");
            return { id: 0 };
          }
          throw new Error(`SQL non previsto dallo stub: ${sql}`);
        },
        all: async () => ({ results: sql.includes("FROM billing_events e") ? billingRows : [] }),
        run: async () => ({ meta: { changes: 1 } }),
      };
      return statement;
    },
  } as unknown as D1Database;

  await expect(pollLocalNotifications(db, NOW)).resolves.toEqual({
    inserted: 0,
    pages: 2,
    localAfterId: 0,
    billingAfterId: 7,
  });
  expect(served).toEqual(["cursor", "cursor", "coverage", "start"]);

  billingRows = Array.from({ length: 100 }, (_, index) => ({
    ...missingShopEvent,
    id: index + 1,
  }));
  await expect(pollLocalNotifications(db, NOW)).rejects.toThrow("billing_notification_page_limit");
});

test("il poll billing supera le transizioni senza piano e notifica gli eventi successivi", async () => {
  const shop = await insertShop("billing-senza-piano.myshopify.com");
  const shopId = await shopIdFor(shop);
  // Un conto già scaduto che riceve una richiesta mai attivata cambia charge senza avere un piano.
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppSubscription/richiesta-non-attivata",
    eventType: "expired",
    planKind: "none",
    occurredAt: "2026-08-24T09:40:00.000Z",
    previousPlanKind: "none",
  });
  // Una charge creata e mai approvata registra lo stato del conto, `none` o `trial`, come evento.
  for (const eventType of ["none", "trial"] as const) {
    await insertBillingEvent({
      shopId,
      resourceId: `gid://shopify/AppSubscription/in-attesa-${eventType}`,
      eventType,
      planKind: "none",
      occurredAt: "2026-08-24T09:45:00.000Z",
      previousPlanKind: "none",
    });
  }
  await insertBillingEvent({
    shopId,
    resourceId: "gid://shopify/AppSubscription/disdetta",
    eventType: "ending",
    planKind: "annual",
    occurredAt: "2026-08-24T09:50:00.000Z",
    previousPlanKind: "none",
  });

  const result = await pollLocalNotifications(env.DB, NOW);
  const { id: lastId } = (await env.DB.prepare("SELECT MAX(id) AS id FROM billing_events").first<{
    id: number;
  }>())!;
  expect(result).toMatchObject({ inserted: 1, billingAfterId: lastId });
  expect(
    await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM owner_notifications WHERE notification_kind = 'billing'",
    ).first(),
  ).toEqual({ count: 1 });
});

test("Telegram copre config invalide, risposta non JSON, claim perso e tentativo terminale", async () => {
  await expect(
    deliverOwnerNotifications(env.DB, { botToken: "invalido", chatId: "1" }),
  ).rejects.toThrow("telegram_bot_token_invalid");
  await expect(
    deliverOwnerNotifications(env.DB, {
      botToken: "123456789:abcdefghijklmnopqrstuvwxyz_ABCD",
      chatId: "chat",
    }),
  ).rejects.toThrow("telegram_chat_id_invalid");

  const insert = async (dedupeKey: string, attempts = 0, body = "corpo") => {
    await env.DB.prepare(
      `INSERT INTO owner_notifications (
         dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at,
         status, attempts, available_at, created_at, updated_at
       ) VALUES (?, 'lifecycle', 'errori.myshopify.com', 'Oggetto', ?, ?, 'pending', ?, ?, ?, ?)`,
    )
      .bind(
        dedupeKey,
        body,
        "2026-08-24T09:00:00.000Z",
        attempts,
        "2026-08-24T09:00:00.000Z",
        "2026-08-24T09:00:00.000Z",
        "2026-08-24T09:00:00.000Z",
      )
      .run();
  };
  const telegram = {
    botToken: "123456789:abcdefghijklmnopqrstuvwxyz_ABCD",
    chatId: "987654321",
  };

  await insert("json-invalido");
  expect(
    await deliverAt(
      NOW,
      vi.fn(async () => new Response("non-json")),
      telegram,
    ),
  ).toEqual({ sent: 0, failed: 1 });

  await env.DB.prepare("DELETE FROM owner_notifications").run();
  await insert("claim-perso");
  expect(
    await deliverAt(
      NOW,
      vi.fn(async () => {
        await env.DB.prepare("UPDATE owner_notifications SET claim_token = 'sostituito'").run();
        return Response.json({ ok: true });
      }),
      telegram,
    ),
  ).toEqual({ sent: 0, failed: 1 });

  await env.DB.prepare("DELETE FROM owner_notifications").run();
  await insert("terminale", 4);
  expect(
    await deliverAt(
      NOW,
      vi.fn(async () => Response.json({ ok: false })),
      telegram,
    ),
  ).toEqual({ sent: 0, failed: 1 });
  expect(
    await env.DB.prepare("SELECT status, attempts, available_at FROM owner_notifications").first(),
  ).toMatchObject({
    status: "failed",
    attempts: 5,
    available_at: "2026-08-24T11:20:00.000Z",
  });
});

test("delivery rispetta il limite massimo di invii per ciclo", async () => {
  const at = "2026-08-24T09:00:00.000Z";
  await env.DB.batch(
    Array.from({ length: 11 }, (_, index) => `limite-${index}`).map((key) =>
      env.DB.prepare(
        `INSERT INTO owner_notifications (
           dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at,
           status, available_at, created_at, updated_at
         ) VALUES (?, 'lifecycle', 'limite.myshopify.com', 'Oggetto', 'corpo', ?, 'pending', ?, ?, ?)`,
      ).bind(key, at, at, at, at),
    ),
  );
  const send = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ ok: true }),
  );
  expect(await deliverAt(NOW, send)).toEqual({ sent: 10, failed: 0 });
  expect(send).toHaveBeenCalledTimes(10);
  expect(
    await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM owner_notifications WHERE status = 'pending'",
    ).first(),
  ).toMatchObject({ count: 1 });
});

test("la Rich Message degrada in sicurezza senza URL, etichette, descrizione o footer", async () => {
  await env.DB.prepare(
    `INSERT INTO owner_notifications (
       dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at,
       status, available_at, created_at, updated_at
     ) VALUES ('rich-minimale', 'lifecycle', 'rich.myshopify.com', 'Oggetto', ?, ?, 'pending', ?, ?, ?)`,
  )
    .bind(
      "🏪 Store\nURL: http://non-sicuro.example\nRiga senza etichetta\n⚙️ Stato operativo\nValore libero",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
      "2026-08-24T09:00:00.000Z",
    )
    .run();
  const send = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ ok: true }),
  );
  expect(await deliverAt(NOW, send)).toEqual({ sent: 1, failed: 0 });
  const blocks = JSON.parse(String(send.mock.calls[0][1]?.body)).rich_message.blocks;
  expect(blocks.some((block: { type: string }) => block.type === "paragraph")).toBe(false);
  expect(blocks.some((block: { type: string }) => block.type === "buttons")).toBe(false);
  expect(blocks.some((block: { type: string }) => block.type === "footer")).toBe(false);
  expect(JSON.stringify(blocks)).toContain("Riga senza etichetta");
  expect(JSON.stringify(blocks)).toContain("http://non-sicuro.example");
});

test("fallback locali coprono reinstallazione, equivalenza, dettagli assenti e prova incompleta", async () => {
  const lifecycleShop = await insertShop("reinstallata-locale.myshopify.com");
  const lifecycleId = await shopIdFor(lifecycleShop);
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
       VALUES (?, 'app_uninstalled', 'lifecycle', '2026-08-24T09:55:00.000Z')`,
    ).bind(lifecycleId),
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
       VALUES (?, 'app_installed', 'lifecycle', '2026-08-24T09:58:00.000Z')`,
    ).bind(lifecycleId),
    env.DB.prepare(
      `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
       VALUES (?, 'app_installed', 'lifecycle', '2026-08-24T09:59:00.000Z')`,
    ).bind(lifecycleId),
  ]);

  const billingShop = await insertShop("dettagli-assenti.myshopify.com");
  const billingId = await shopIdFor(billingShop);
  await insertBillingEvent({
    shopId: billingId,
    resourceId: "gid://shopify/AppSubscription/dettagli-1",
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:58:00.000Z",
    previousPlanKind: "none",
  });
  await env.DB.prepare(
    "UPDATE billing_events SET amount_minor = NULL, currency = NULL, period_end = 'non-data' WHERE shop_id = ?",
  )
    .bind(billingId)
    .run();

  const trial = await insertTrialShop("prova-incompleta.myshopify.com", "active");
  await env.DB.prepare("UPDATE trials SET ends_at = NULL WHERE shop_id = ?")
    .bind(trial.shopId)
    .run();
  await trialEvent(trial.shopId, "trial_started", "2026-08-24T09:58:00.000Z").run();

  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 4 });
  const { results } = await env.DB.prepare(
    "SELECT subject, body_text FROM owner_notifications ORDER BY id",
  ).all<{ subject: string; body_text: string }>();
  expect(results.map(({ subject }) => subject)).toEqual([
    "🔴 CF Ready · Disinstallazione",
    "🟢 CF Ready · Reinstallazione",
    "🧪 CF Ready · Prova gratuita attivata",
    "🟢 CF Ready · Piano attivato",
  ]);
  expect(results[2].body_text).not.toContain("Termine prova:");
  expect(results[2].body_text).not.toContain("Giorni disponibili:");
  expect(results[3].body_text).not.toContain("Importo:");
  expect(results[3].body_text).not.toContain("Prossimo addebito:");

  await insertBillingEvent({
    shopId: billingId,
    resourceId: "gid://shopify/AppSubscription/dettagli-2",
    eventType: "active",
    planKind: "monthly",
    occurredAt: "2026-08-24T09:59:00.000Z",
    previousPlanKind: "none",
  });
  await env.DB.prepare(
    "UPDATE billing_events SET amount_minor = NULL, currency = NULL, period_end = 'non-data' WHERE shopify_resource_gid = ?",
  )
    .bind("gid://shopify/AppSubscription/dettagli-2")
    .run();
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({ inserted: 0 });

  // Alla disinstallazione onboarding e Validation sono già azzerati: le righe non compaiono.
  expect(results[0].body_text).not.toContain("Onboarding:");
  expect(results[0].body_text).not.toContain("Validation:");
  // La Partner API presenta la stessa reinstallazione come nuova installazione, minuti dopo.
  const partnerInstall = relationship("RELATIONSHIP_INSTALLED", lifecycleShop, "10:07");
  expect(await pollWith(vi.fn(async () => partnerResponse([partnerInstall])))).toMatchObject({
    inserted: 0,
  });
});

test("un nome piano non classificabile usa il fallback senza inventare un entitlement", async () => {
  const shop = await insertShop("piano-speciale.myshopify.com");
  const event = subscription("SUBSCRIPTION_CHARGE_ACTIVATED", shop, "09:59");
  event.node.charge.name = "CF Ready — offerta speciale";
  expect(await pollWith(vi.fn(async () => partnerResponse([event])))).toMatchObject({
    inserted: 1,
  });
  expect(await env.DB.prepare("SELECT body_text FROM owner_notifications").first()).toMatchObject({
    body_text: expect.stringContaining("Piano: CF Ready — offerta speciale"),
  });
});

test("il fallback del piano usa lo stato locale quando manca la transizione", async () => {
  const shop = await insertShop("fallback-piano.myshopify.com");
  await seedBillingAccount(await shopIdFor(shop), "monthly");
  const event = subscription("SUBSCRIPTION_CHARGE_ACTIVATED", shop, "09:59");
  event.node.charge.name = "CF Ready — abbonamento annuale";
  await expect(pollWith(vi.fn(async () => partnerResponse([event])))).resolves.toMatchObject({
    inserted: 1,
  });
  expect(await env.DB.prepare("SELECT subject FROM owner_notifications").first()).toMatchObject({
    subject: "🔄 CF Ready · Piano cambiato",
  });
});

test("la sezione operativa gestisce uno snapshot assente", () => {
  expect(operationalSection(null)).toMatchObject({
    lines: ["Piano: Nessun piano attivo"],
  });
});

test("delivery usa i default in assenza di notifiche e stabilizza errori non canonici", async () => {
  const telegram = {
    botToken: "123456789:abcdefghijklmnopqrstuvwxyz_ABCD",
    chatId: "987654321",
  };
  vi.stubGlobal("fetch", vi.fn());
  try {
    expect(await deliverOwnerNotifications(env.DB, telegram)).toEqual({ sent: 0, failed: 0 });
  } finally {
    vi.unstubAllGlobals();
  }

  for (const [key, thrown] of [
    ["errore-stringa", "boom"],
    ["errore-non-canonico", new Error("Errore non canonico!")],
  ] as const) {
    await env.DB.prepare(
      `INSERT INTO owner_notifications (
         dedupe_key, notification_kind, shop_domain, subject, body_text, source_occurred_at,
         status, available_at, created_at, updated_at
       ) VALUES (?, 'trial', 'error-code.myshopify.com', 'Oggetto', 'corpo', ?, 'pending', ?, ?, ?)`,
    )
      .bind(
        key,
        "2026-08-24T09:00:00.000Z",
        "2026-08-24T09:00:00.000Z",
        "2026-08-24T09:00:00.000Z",
        "2026-08-24T09:00:00.000Z",
      )
      .run();
    await deliverAt(
      NOW,
      vi.fn(async () => {
        throw thrown;
      }),
      telegram,
    );
  }
  const { results } = await env.DB.prepare(
    "SELECT metadata_json FROM app_events WHERE event_name = 'owner_notification_send_failed' ORDER BY id",
  ).all<{ metadata_json: string }>();
  expect(results.map(({ metadata_json }) => JSON.parse(metadata_json).error_code)).toEqual([
    "telegram_request_failed",
    "telegram_request_failed",
  ]);
});

test("il cursore numerico fuori range riparte senza saltare eventi", async () => {
  const shop = await insertShop("cursore.myshopify.com");
  const shopId = await shopIdFor(shop);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO owner_notification_state (state_key, state_value, updated_at)
      VALUES ('local_notification_event_id', '999999999999999999999999', '2026-08-24T09:30:00.000Z')`),
    env.DB.prepare(`INSERT INTO app_events (id, shop_id, event_name, event_class, occurred_at)
      VALUES (10, ?, 'ignored_event', 'lifecycle', '2026-08-24T09:58:00.000Z')`).bind(shopId),
  ]);
  expect(await pollLocalNotifications(env.DB, NOW)).toMatchObject({
    inserted: 0,
    localAfterId: 10,
  });
  expect(
    await env.DB.prepare(
      "SELECT state_value FROM owner_notification_state WHERE state_key = 'local_notification_event_id'",
    ).first("state_value"),
  ).toBe("10");
});

function partnerResponse(edges: unknown[], hasNextPage = false) {
  return Response.json({ data: { app: { events: { edges, pageInfo: { hasNextPage } } } } });
}

function relationship(type: string, shop: string, time: string, name = "Negozio CF Ready") {
  return {
    cursor: `cursor-${time}`,
    node: {
      type,
      occurredAt: `2026-08-24T${time.length === 5 ? `${time}:00` : time}.000Z`,
      shop: { id: `gid://partners/Shop/${time}`, myshopifyDomain: shop, name },
    },
  };
}

function subscription(type: string, shop: string, time: string) {
  return {
    ...relationship(type, shop, time),
    node: {
      ...relationship(type, shop, time).node,
      charge: {
        id: `gid://shopify/AppSubscription/${time}`,
        name: "CF Ready — abbonamento mensile",
        amount: { amount: "2.99", currencyCode: "EUR" },
        billingOn: "2026-09-24T10:00:00.000Z",
        test: false,
      },
    },
  };
}

function oneTime(type: string, shop: string, time: string) {
  return {
    ...relationship(type, shop, time),
    node: {
      ...relationship(type, shop, time).node,
      charge: {
        id: `gid://shopify/AppPurchaseOneTime/${time}`,
        name: "CF Ready — pagamento unico",
        amount: { amount: "89.90", currencyCode: "EUR" },
        test: false,
      },
    },
  };
}

function billing(id: string, interval: "EVERY_30_DAYS" | "ANNUAL", amount: string) {
  const subscription = {
    id,
    name:
      interval === "ANNUAL" ? "CF Ready — abbonamento annuale" : "CF Ready — abbonamento mensile",
    status: "ACTIVE" as const,
    createdAt: "2026-08-24T09:59:00.000Z",
    trialDays: 0,
    test: false,
    currentPeriodEnd: "2027-08-24T09:59:00.000Z",
    interval,
    amount,
    currency: "EUR",
  };
  return {
    subscription,
    latestSubscription: subscription,
    oneTime: null,
    pendingOneTime: false,
  };
}

function financialNode(
  type: "AppSubscriptionSale" | "AppOneTimeSale" | "AppSaleAdjustment" | "AppSaleCredit",
  id: string,
  chargeId: string,
  shop: string,
  amount: string,
  currencyCode: string,
) {
  return {
    cursor: id,
    node: {
      __typename: type,
      id,
      chargeId,
      createdAt: "2026-08-22T10:00:00.000Z",
      grossAmount: { amount, currencyCode },
      shop: { myshopifyDomain: shop },
    },
  };
}

function financialResponse(edges: ReturnType<typeof financialNode>[]) {
  return Response.json({
    data: { transactions: { edges, pageInfo: { hasNextPage: false } } },
  });
}

async function insertTrialShop(shop: string, status: "active" | "expired" | "converted") {
  await insertShop(shop);
  const shopRow = await env.DB.prepare("SELECT id FROM shops WHERE shop_domain = ?")
    .bind(shop)
    .first<{ id: number }>();
  const at = "2026-08-24T09:00:00.000Z";
  const displayName = {
    active: "Prova avviata",
    expired: "Prova scaduta",
    converted: "Prova convertita",
  }[status];
  await env.DB.batch([
    env.DB.prepare("UPDATE shops SET display_name = ? WHERE id = ?").bind(displayName, shopRow!.id),
    env.DB.prepare(
      `INSERT INTO trials (
         shop_id, status, eligible_at, started_at, ends_at, pricing_generation, created_at, updated_at
       ) VALUES (?, ?, ?, ?, '2026-09-07', 'launch', ?, ?)`,
    ).bind(shopRow!.id, status, at, at, at, at),
  ]);
  return { shop, shopId: shopRow!.id };
}

function trialEvent(shopId: number, eventName: string, occurredAt: string, eventClass = "billing") {
  return env.DB.prepare(
    `INSERT INTO app_events (shop_id, event_name, event_class, occurred_at)
     VALUES (?, ?, ?, ?)`,
  ).bind(shopId, eventName, eventClass, occurredAt);
}

async function shopIdFor(shop: string) {
  const row = await env.DB.prepare("SELECT id FROM shops WHERE shop_domain = ?")
    .bind(shop)
    .first<{ id: number }>();
  return row!.id;
}

function insertBillingEvent({
  shopId,
  resourceId,
  eventType,
  planKind,
  occurredAt,
  previousPlanKind,
}: {
  shopId: number;
  resourceId: string;
  eventType: "trial" | "active" | "ending" | "expired" | "refunded" | "none";
  planKind: "monthly" | "annual" | "one_time" | "none";
  occurredAt: string;
  previousPlanKind: "monthly" | "annual" | "one_time" | "none";
}) {
  return env.DB.prepare(
    `INSERT INTO billing_events (
       shop_id, shopify_resource_gid, event_type, status, amount_minor, currency,
       period_end, occurred_at, created_at, previous_entitlement_status, previous_plan_kind
     ) VALUES (?, ?, ?, ?, 299, 'EUR', '2026-09-24', ?, ?, 'none', ?)`,
  )
    .bind(shopId, resourceId, eventType, planKind, occurredAt, occurredAt, previousPlanKind)
    .run();
}

async function seedBillingAccount(shopId: number, planKind: "monthly" | "annual") {
  const at = "2026-08-24T09:00:00.000Z";
  await env.DB.prepare(
    `INSERT INTO billing_accounts (
       shop_id, entitlement_status, plan_kind, pricing_generation, shopify_charge_gid,
       current_period_end, last_reconciled_at, created_at, updated_at
     ) VALUES (?, 'active', ?, 'launch', 'gid://shopify/AppSubscription/convertita',
               '2027-08-24', ?, ?, ?)`,
  )
    .bind(shopId, planKind, at, at, at)
    .run();
}
