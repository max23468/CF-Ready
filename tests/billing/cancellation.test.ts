import { env } from "cloudflare:test";
import { expect, test } from "vitest";

import { markTrialConverted, startTrial } from "../../app/billing/repository.server";
import { cancelSubscription } from "../../app/billing/shopify.server";
import { insertShop } from "../support/lifecycle";

test("la cancellazione riporta un errore invece di fingere il successo", async () => {
  const calls: Array<{ variables?: Record<string, unknown> }> = [];
  const risposta = (userErrors: { message: string }[]) => ({
    json: async () => ({ data: { appSubscriptionCancel: { userErrors } } }),
  });

  expect(
    await cancelSubscription(
      {
        graphql: async (query, options) => {
          expect(query).toContain("appSubscriptionCancel");
          calls.push(options ?? {});
          return risposta([]) as unknown as Response;
        },
      },
      "gid://shopify/AppSubscription/50",
      { prorate: false },
    ),
  ).toBeNull();
  expect(calls).toEqual([
    {
      variables: { id: "gid://shopify/AppSubscription/50", prorate: false },
    },
  ]);
  expect(
    await cancelSubscription(
      { graphql: async () => risposta([{ message: "non cancellabile" }]) as unknown as Response },
      "gid://shopify/AppSubscription/50",
      { prorate: true },
    ),
  ).toBe("subscription_cancel_failed");
  expect(
    await cancelSubscription(
      {
        graphql: async () =>
          ({
            json: async () => ({
              data: { appSubscriptionCancel: { userErrors: [] } },
              errors: [{ message: "errore top-level" }],
            }),
          }) as unknown as Response,
      },
      "gid://shopify/AppSubscription/50",
      { prorate: true },
    ),
  ).toBe("subscription_cancel_failed");
  expect(
    await cancelSubscription(
      { graphql: async () => Promise.reject(new Error("Shopify non disponibile")) },
      "gid://shopify/AppSubscription/50",
      { prorate: false },
    ),
  ).toBe("subscription_cancel_failed");
});

test("la prova risulta convertita quando il merchant paga", async () => {
  const shop = await insertShop("convertita.example.myshopify.com");
  await startTrial(env.DB, shop, { today: "2026-07-30" });

  await markTrialConverted(env.DB, shop);
  await markTrialConverted(env.DB, shop);

  expect(
    await env.DB.prepare(
      "SELECT status FROM trials WHERE shop_id = (SELECT id FROM shops WHERE shop_domain = ?)",
    )
      .bind(shop)
      .first(),
  ).toMatchObject({ status: "converted" });
  expect(
    await env.DB.prepare(
      `SELECT COUNT(*) AS total FROM app_events
       WHERE shop_id = (SELECT id FROM shops WHERE shop_domain = ?)
         AND event_name = 'trial_converted'`,
    )
      .bind(shop)
      .first(),
  ).toMatchObject({ total: 1 });
});
