import { env } from "cloudflare:test";
import { expect, test } from "vitest";

import { currentPricingGeneration, proratedCredit } from "../../app/billing/domain";
import { syncBillingAccount } from "../../app/billing/repository.server";
import { readBilling } from "../../app/billing/shopify.server";
import { NESSUN_ADDEBITO, opzioni, abbonamento } from "../support/billing";
import { insertShop } from "../support/lifecycle";

test("una sottoscrizione attiva Shopify vale anche quando la review la marca come test", async () => {
  const risposta = (test: boolean) => ({
    json: async () => ({
      data: {
        currentAppInstallation: {
          activeSubscriptions: [
            {
              id: "gid://shopify/AppSubscription/99",
              name: "launch-monthly",
              status: "ACTIVE",
              createdAt: "2026-08-01T08:00:00Z",
              trialDays: 0,
              test,
              currentPeriodEnd: "2026-08-31T21:59:59Z",
              lineItems: [
                {
                  plan: {
                    pricingDetails: {
                      interval: "EVERY_30_DAYS",
                      price: { amount: "2.99", currencyCode: "EUR" },
                    },
                  },
                },
              ],
            },
          ],
          allSubscriptions: {
            nodes: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
          oneTimePurchases: {
            nodes: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      },
    }),
  });
  const admin = (test: boolean) => ({ graphql: async () => risposta(test) as unknown as Response });

  expect((await readBilling(admin(true))).subscription).toMatchObject({
    id: "gid://shopify/AppSubscription/99",
    test: true,
  });
  expect((await readBilling(admin(false))).subscription).toMatchObject({
    id: "gid://shopify/AppSubscription/99",
    test: false,
  });
});

test("la lettura pagina tutti gli acquisti e riconosce quelli pendenti", async () => {
  const after: unknown[] = [];
  const queries: string[] = [];
  const pages = [
    {
      nodes: [
        {
          id: "gid://shopify/AppPurchaseOneTime/pending",
          status: "PENDING",
          test: true,
          createdAt: "2026-08-01T12:00:00Z",
          price: { amount: "89.90", currencyCode: "EUR" },
        },
      ],
      pageInfo: { hasNextPage: true, endCursor: "pagina-2" },
    },
    {
      nodes: [
        {
          id: "gid://shopify/AppPurchaseOneTime/active",
          status: "ACTIVE",
          test: true,
          createdAt: "2026-07-01T12:00:00Z",
          price: { amount: "89.90", currencyCode: "EUR" },
        },
      ],
      pageInfo: { hasNextPage: false, endCursor: null },
    },
  ];
  const admin = {
    graphql: async (_query: string, options?: { variables?: Record<string, unknown> }) => {
      queries.push(_query);
      after.push(options?.variables?.purchaseAfter);
      return Response.json({
        data: {
          currentAppInstallation: {
            activeSubscriptions: [],
            allSubscriptions: {
              nodes: [],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
            oneTimePurchases: pages.shift(),
          },
        },
      });
    },
  };

  expect(await readBilling(admin)).toMatchObject({
    oneTime: { id: "gid://shopify/AppPurchaseOneTime/active" },
    pendingOneTime: true,
  });
  expect(after).toEqual([null, "pagina-2"]);
  expect(queries[0]).toContain("allSubscriptions(first: 1, sortKey: CREATED_AT, reverse: true)");
  expect(queries[0]).not.toContain("$subscriptionAfter");
});

test("la lettura rifiuta una paginazione acquisti senza cursore", async () => {
  await expect(
    readBilling(
      { graphql: async () => Promise.reject(new Error("non deve interrogare Shopify")) },
      {
        activeSubscriptions: [],
        allSubscriptions: {
          nodes: [],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
        oneTimePurchases: {
          nodes: [],
          pageInfo: { hasNextPage: true, endCursor: null },
        },
      },
    ),
  ).rejects.toMatchObject({ status: 502 });
});

test("una sottoscrizione senza pricing leggibile resta autorevole ma non inventa importi", async () => {
  const billing = await readBilling(
    { graphql: async () => Promise.reject(new Error("non deve interrogare Shopify")) },
    {
      activeSubscriptions: [
        {
          id: "gid://shopify/AppSubscription/senza-pricing",
          name: "Piano storico",
          status: "ACTIVE",
          createdAt: "2026-08-01T08:00:00Z",
          trialDays: 0,
          test: true,
          currentPeriodEnd: null,
          lineItems: [],
        },
      ],
      allSubscriptions: {
        nodes: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
      oneTimePurchases: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
    },
  );
  expect(billing.subscription).toEqual({
    id: "gid://shopify/AppSubscription/senza-pricing",
    name: "Piano storico",
    status: "ACTIVE",
    createdAt: "2026-08-01T08:00:00Z",
    trialDays: 0,
    test: true,
    currentPeriodEnd: null,
    interval: null,
    amount: null,
    currency: null,
  });

  await expect(
    readBilling(
      { graphql: async () => Promise.reject(new Error("non deve interrogare Shopify")) },
      {
        activeSubscriptions: [{ ...billing.subscription!, status: "UNKNOWN", lineItems: [] }],
        allSubscriptions: {
          nodes: [],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
        oneTimePurchases: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
      },
    ),
  ).rejects.toMatchObject({ status: 502 });
});

test("la generazione cambia solo dopo una cessazione commerciale completa", async () => {
  const trial = {
    status: "expired" as const,
    started_at: "2026-07-30T00:00:00Z",
    ends_at: "2026-08-12",
    pricing_generation: "launch" as const,
  };
  const active = {
    entitlement_status: "active" as const,
    plan_kind: "monthly" as const,
    pricing_generation: "launch" as const,
    shopify_charge_gid: "gid://shopify/AppSubscription/generation",
    shopify_status: "ACTIVE" as const,
    is_test: 0,
    current_period_start: "2026-12-01",
    current_period_end: "2026-12-31",
  };

  expect(currentPricingGeneration(trial, active, "2026-12-01")).toBe("launch");
  expect(
    currentPricingGeneration(trial, { ...active, entitlement_status: "expired" }, "2026-12-01"),
  ).toBe("balanced");

  const shop = await insertShop("nuova-generazione.example.myshopify.com");
  await syncBillingAccount(env.DB, shop, NESSUN_ADDEBITO, {
    today: "2026-12-01",
    timeZone: "Europe/Rome",
    pricingGeneration: "launch",
  });
  const renewedBilling = abbonamento(
    "gid://shopify/AppSubscription/generation-new",
    "2026-12-31T22:59:59Z",
  );
  renewedBilling.subscription.amount = "3.99";
  const renewed = await syncBillingAccount(env.DB, shop, renewedBilling, {
    today: "2026-12-01",
    timeZone: "Europe/Rome",
    pricingGeneration: "balanced",
  });
  expect(renewed.pricing_generation).toBe("balanced");
});

test("un addebito Shopify attivo ricostruisce la generazione tariffaria", async () => {
  const launchShop = await insertShop("addebito-launch.example.myshopify.com");
  const launch = await syncBillingAccount(
    env.DB,
    launchShop,
    abbonamento("gid://shopify/AppSubscription/launch-source", "2026-12-31T22:59:59Z"),
    { today: "2026-12-01", timeZone: "Europe/Rome", pricingGeneration: "balanced" },
  );
  expect(launch.pricing_generation).toBe("launch");

  const balancedShop = await insertShop("addebito-balanced.example.myshopify.com");
  const balancedBilling = abbonamento(
    "gid://shopify/AppSubscription/balanced-source",
    "2026-12-31T22:59:59Z",
  );
  balancedBilling.subscription.amount = "3.99";
  const balanced = await syncBillingAccount(env.DB, balancedShop, balancedBilling, opzioni);
  expect(balanced.pricing_generation).toBe("balanced");
});

test("il credito stimato copre solo il ciclo corrente", () => {
  const mensile = {
    amount: "2.99",
    interval: "EVERY_30_DAYS" as const,
    periodStart: "2026-08-01",
    periodEnd: "2026-08-31",
  };

  // Metà ciclo residuo su trenta giorni.
  expect(proratedCredit({ ...mensile, today: "2026-08-16" })).toBe(1.5);
  // Ciclo concluso: nessun credito, e nessun cumulo dai cicli precedenti.
  expect(proratedCredit({ ...mensile, today: "2026-08-31" })).toBe(0);
  expect(proratedCredit({ ...mensile, today: "2026-09-10" })).toBe(0);
  expect(
    proratedCredit({
      amount: "29.90",
      interval: "ANNUAL",
      periodStart: "2026-07-31",
      periodEnd: "2027-07-31",
      today: "2027-06-01",
    }),
  ).toBe(4.92);
  expect(
    proratedCredit({ amount: null, interval: null, periodEnd: null, today: "2026-08-16" }),
  ).toBeNull();
  expect(
    proratedCredit({
      amount: null,
      interval: "EVERY_30_DAYS",
      periodEnd: "2026-08-31",
      today: "2026-08-16",
    }),
  ).toBeNull();
  expect(
    proratedCredit({
      amount: "2.99",
      interval: null,
      periodEnd: "2026-08-31",
      today: "2026-08-16",
    }),
  ).toBeNull();
  expect(
    proratedCredit({
      amount: "2.99",
      interval: "EVERY_30_DAYS",
      periodEnd: null,
      today: "2026-08-16",
    }),
  ).toBeNull();
});
