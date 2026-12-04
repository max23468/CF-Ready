import { env } from "cloudflare:test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  findStoredSlot,
  guidedConfirmationIsValid,
  hasAddress2ObservationChange,
  hasExternalChange,
  matchingSlot,
} from "../app/checkout-labels/decisions";
import {
  CHECKOUT_LABEL_KEYS,
  address2Reference,
  checkoutLabelCopy,
  checkoutLabelFamily,
  checkoutLabelName,
  checkoutLabelValuesMatch,
  observedLabelForSlot,
  proposedLabelForSlot,
  checkoutLabelsMode,
  checkoutLabelsSetupDone,
  checkoutLabelsStatus,
  classifyAddress2,
  classifyVisibleAddress2,
  type CheckoutLabelSlot,
  type CheckoutLabelsSnapshot,
  type StoredCheckoutLabelSlot,
} from "../app/checkout-labels/domain";
import {
  claimCheckoutLabelSlot,
  confirmGuidedCheckoutLabelSlots,
  enableCheckoutLabels,
  markCheckoutLabelsResult,
  markCheckoutLabelsScopeRequired,
  persistCheckoutLabelObservation,
  readCheckoutLabelState,
  readStoredCheckoutLabelSlots,
  saveAddress2Decision,
  saveAddress2FormMode,
  saveCheckoutLabelsDecision,
  saveCheckoutLabelWrite,
  stopCheckoutLabelManagement,
} from "../app/checkout-labels/repository.server";
import {
  loadCheckoutLabels,
  saveRulesAndCheckoutLabels,
} from "../app/checkout-labels/service.server";
import {
  readCheckoutLabels,
  registerCheckoutLabelTranslations,
  removeCheckoutLabelTranslation,
} from "../app/checkout-labels/shopify.server";
import {
  reviewTaxCodeLabel,
  reviewPrimaryTaxCodeLabel,
  taxCodeLabelEditorUrl,
} from "../app/checkout-labels/tax-code-label-review";
import {
  restoreOwnedFiscalLabels,
  synchronizeFiscalPhase,
} from "../app/checkout-labels/writes.server";

const shop = "checkout-labels.example.myshopify.com";
const resourceId = "gid://shopify/OnlineStoreThemeLocaleContent/test-resource";

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM shops WHERE shop_domain = ?").bind(shop).run();
  const now = "2026-09-08T12:00:00.000Z";
  await env.DB.prepare(
    `INSERT INTO shops (
       shop_domain, installation_status, installed_at, created_at, updated_at
     ) VALUES (?, 'active', ?, ?, ?)`,
  )
    .bind(shop, now, now, now)
    .run();
  await env.DB.prepare(
    `INSERT INTO app_state (shop_id, updated_at)
     VALUES ((SELECT id FROM shops WHERE shop_domain = ?), ?)`,
  )
    .bind(shop, now)
    .run();
});

afterEach(() => vi.useRealTimers());

test("il collegamento all’editor usa solo il tema del testo sorgente e codifica la ricerca", () => {
  const source = slot({
    name: "taxCode",
    resourceId: "gid://shopify/OnlineStoreThemeLocaleContent/42",
    currentValue: "Codice Fiscale (opzionale) & altro",
  });
  const snapshot: CheckoutLabelsSnapshot = {
    locales: [{ locale: "it", family: "it", name: "Italiano", primary: true, published: true }],
    markets: [],
    slots: [source],
    issues: [],
    revision: "r1",
  };
  const url = new URL(taxCodeLabelEditorUrl(snapshot)!);
  expect(url.pathname).toBe("/themes/42/language");
  expect(url.searchParams.get("category")).toBe("checkout & system");
  expect(url.searchParams.get("query")).toBe(source.currentValue);
  expect(reviewTaxCodeLabel(snapshot)).toMatchObject({
    status: "needs_review",
    issue: { editorUrl: url.href },
  });
  expect(reviewPrimaryTaxCodeLabel(snapshot, "negozio.myshopify.com")).toMatchObject({
    status: "needs_review",
    issue: { editorUrl: `https://negozio.myshopify.com/admin${url.pathname}${url.search}` },
  });
  expect(reviewPrimaryTaxCodeLabel(snapshot, "negozio.myshopify.com.example")).toMatchObject({
    status: "needs_review",
    issue: { editorUrl: undefined },
  });
  const translation = { ...snapshot, slots: [{ ...source, kind: "global_translation" as const }] };
  expect(taxCodeLabelEditorUrl(translation)).toBeNull();
  expect(reviewTaxCodeLabel(translation)).toMatchObject({
    status: "needs_review",
    issue: { editorUrl: undefined },
  });
});

test("la verifica del Codice Fiscale distingue un testo incerto da una lettura incompleta", () => {
  const taxCode = slot({ name: "taxCode", currentValue: "Identificativo nazionale" });
  const snapshot: CheckoutLabelsSnapshot = {
    locales: [{ locale: "it", family: "it", name: "Italiano", primary: true, published: true }],
    markets: [],
    slots: [taxCode],
    issues: [],
    revision: "r1",
  };
  expect(reviewTaxCodeLabel(snapshot)).toMatchObject({
    status: "needs_review",
    issue: { kind: "custom", value: "Identificativo nazionale" },
  });

  const italy = {
    id: "gid://shopify/Market/1",
    name: "Italia",
    locales: ["it"],
    defaultLocale: "it",
    resolution: "ambiguous",
  } as const;
  const previous = slot({ name: "taxCode", currentValue: "Codice fiscale (opzionale)" });
  for (const changes of [
    { issues: [{ key: CHECKOUT_LABEL_KEYS.taxCode, code: "checkout_labels_resource_missing" }] },
    { locales: [] },
    { slots: [] },
    { slots: [{ ...previous, outdated: true }] },
  ] satisfies Partial<CheckoutLabelsSnapshot>[]) {
    expect(reviewTaxCodeLabel({ ...snapshot, ...changes })).toEqual({ status: "unavailable" });
  }
  const ambiguous: CheckoutLabelsSnapshot = {
    ...snapshot,
    markets: [{ ...italy, locales: ["it"] }],
    slots: [previous, { ...previous, kind: "market_translation", marketId: italy.id }],
  };
  expect(reviewTaxCodeLabel(ambiguous)).toMatchObject({
    status: "needs_review",
    issue: { kind: "optional", market: null },
  });
  expect(
    reviewTaxCodeLabel({
      ...ambiguous,
      slots: ambiguous.slots.map((entry) => ({ ...entry, currentValue: "Codice fiscale" })),
    }),
  ).toEqual({ status: "unavailable" });
  expect(
    reviewTaxCodeLabel({
      ...ambiguous,
      slots: [{ ...previous, currentValue: "Codice fiscale", outdated: true }],
    }),
  ).toEqual({ status: "unavailable" });
  expect(
    reviewTaxCodeLabel({
      ...ambiguous,
      slots: [
        {
          ...previous,
          kind: "global_translation",
          currentValue: null,
          inheritedValue: previous.currentValue,
        },
      ],
    }),
  ).toEqual({ status: "unavailable" });
  expect(reviewTaxCodeLabel({ ...ambiguous, slots: [taxCode] })).toMatchObject({
    status: "needs_review",
    issue: { kind: "custom", market: null },
  });
  expect(
    reviewTaxCodeLabel({
      ...ambiguous,
      slots: [
        { ...previous, currentValue: "Codice fiscale" },
        { ...previous, kind: "market_translation", marketId: italy.id, marketName: italy.name },
      ],
      markets: [{ ...italy, locales: ["it"], resolution: "direct" }],
    }),
  ).toMatchObject({
    status: "needs_review",
    issue: { kind: "optional", market: "Italia" },
  });
  const knownMarket = {
    ...italy,
    id: "gid://shopify/Market/2",
    locales: ["it"],
    resolution: "direct" as const,
  };
  expect(
    reviewTaxCodeLabel({
      ...ambiguous,
      markets: [...ambiguous.markets, knownMarket],
      slots: [
        { ...previous, currentValue: "Codice fiscale" },
        { ...previous, kind: "market_translation", marketId: knownMarket.id, currentValue: null },
      ],
    }),
  ).toEqual({ status: "unavailable" });
});

test("il controllo nell’onboarding usa il testo predefinito della lingua principale pubblicata", () => {
  const italian = slot({ name: "taxCode", currentValue: "Codice Fiscale" });
  const english = slot({
    name: "taxCode",
    locale: "en",
    family: "en",
    currentValue: "Italian tax code (optional)",
  });
  const snapshot: CheckoutLabelsSnapshot = {
    locales: [
      { locale: "en", family: "en", name: "English", primary: false, published: true },
      { locale: "it", family: "it", name: "Italiano", primary: true, published: true },
    ],
    markets: [
      { id: "market", name: "Italia", locales: ["it"], defaultLocale: "it", resolution: "direct" },
    ],
    slots: [
      italian,
      english,
      { ...italian, kind: "market_translation", marketId: "market", currentValue: "PEC" },
    ],
    issues: [],
    revision: "r1",
  };
  const review = (changes: Partial<CheckoutLabelsSnapshot> = {}) =>
    reviewPrimaryTaxCodeLabel({ ...snapshot, ...changes }, shop);
  expect(review()).toEqual({ status: "current" });
  expect(reviewTaxCodeLabel(snapshot)).toMatchObject({
    status: "needs_review",
    issue: { kind: "optional", language: "en" },
  });
  expect(
    review({
      locales: snapshot.locales.map((locale) => ({ ...locale, primary: locale.locale === "en" })),
    }),
  ).toMatchObject({ status: "needs_review", issue: { kind: "optional", market: null } });
  expect(review({ locales: [snapshot.locales[0]] })).toEqual({ status: "unavailable" });
  expect(
    review({ slots: [{ ...italian, kind: "global_translation", currentValue: null }, english] }),
  ).toEqual({ status: "unavailable" });
});

test("identifica uno slot per risorsa, chiave, lingua, mercato e tipo in lettura e nei conflitti", () => {
  const current = slot();
  const stored: StoredCheckoutLabelSlot = {
    ...current,
    managementEpoch: "epoch",
    originalPresent: true,
    originalValue: current.currentValue,
    lastWritePresent: true,
    lastWrittenValue: current.currentValue,
    lastObservedValue: current.currentValue,
    lastObservedAt: "2026-09-08T12:00:00.000Z",
    guidedConfirmedValue: null,
    guidedConfirmedAt: null,
  };
  expect(findStoredSlot([stored], current)).toBe(stored);
  expect(matchingSlot([current], stored)).toBe(current);
  expect(hasExternalChange([current], [stored], "epoch")).toBe(false);
  expect(hasAddress2ObservationChange([current], [stored], "accepted", "required")).toBe(false);
  const variants: Partial<CheckoutLabelSlot>[] = [
    { resourceId: `${resourceId}-other` },
    { key: CHECKOUT_LABEL_KEYS.optionalAddress2, name: "optionalAddress2" },
    { locale: "en" },
    { marketId: "gid://shopify/Market/1" },
    { kind: "global_translation" },
  ];
  for (const variant of variants) {
    const other = slot(variant);
    expect(findStoredSlot([stored], other), JSON.stringify(variant)).toBeUndefined();
    expect(matchingSlot([other], stored), JSON.stringify(variant)).toBeUndefined();
    expect(hasExternalChange([other], [stored], "epoch"), JSON.stringify(variant)).toBe(true);
    expect(
      hasAddress2ObservationChange([other], [stored], "accepted", "required"),
      JSON.stringify(variant),
    ).toBe(true);
  }
});

test("mantiene l’allowlist esatta, le copie deterministiche e i codici regionali", () => {
  expect(Object.values(CHECKOUT_LABEL_KEYS)).toEqual([
    "shopify.checkout.localized_fields.additional_information.tax_credential_it",
    "shopify.checkout.localized_fields.additional_information.tax_email_it",
    "shopify.checkout.contact.address2_label",
    "shopify.checkout.contact.optional_address2_label",
  ]);
  expect(checkoutLabelName(CHECKOUT_LABEL_KEYS.taxCode)).toBe("taxCode");
  expect(checkoutLabelName("shopify.checkout.contact.unknown")).toBeNull();
  expect(checkoutLabelFamily("it-IT")).toBe("it");
  expect(checkoutLabelFamily("en-GB")).toBe("en");
  expect(checkoutLabelFamily("fr-FR")).toBeNull();
  expect(checkoutLabelCopy("taxCode", "it", "optional_validated")).toBe(
    "Codice fiscale (facoltativo)",
  );
  expect(checkoutLabelCopy("pec", "en", "required_validated")).toBe(
    "Certified email address (PEC)",
  );
  expect(checkoutLabelCopy("taxCode", "it", "required_when_company")).toBe("Codice fiscale");
  expect(
    observedLabelForSlot(slot({ currentValue: null, inheritedValue: "Valore ereditato" })),
  ).toBe("Valore ereditato");
  expect(observedLabelForSlot(slot({ currentValue: null, inheritedValue: null }))).toBe("Interno");
  expect(checkoutLabelValuesMatch("Codice fiscale", "codice fiscale")).toBe(true);
  expect(checkoutLabelValuesMatch("PEC", "pec")).toBe(true);
  expect(checkoutLabelValuesMatch("PEC", "PEC ")).toBe(false);
  expect(
    checkoutLabelsMode([
      slot({ name: "taxCode", capability: "automatic" }),
      slot({ name: "pec", capability: "guided" }),
    ]),
  ).toBe("partial");
  expect(checkoutLabelsMode([slot({ name: "taxCode", capability: "automatic" })])).toBe(
    "automatic",
  );
});

test("riduce lo stato D1 ai quattro esiti usati da Home e diagnostica", () => {
  const state = {
    mode: "off" as const,
    managementEpoch: null,
    enabledAt: null,
    lastSyncAt: null,
    lastErrorCode: null,
    decision: "pending" as const,
    acceptedRevision: null,
    reviewedAt: null,
    address2Classification: "unknown" as const,
    address2HasMarketOverride: false,
    address2ExternalChangeAt: null,
    address2Decision: "pending" as const,
    address2ReviewedAt: null,
    address2FormMode: null,
  };

  expect(checkoutLabelsStatus(state)).toBe("unknown");
  expect(checkoutLabelsSetupDone(state)).toBe(false);
  expect(checkoutLabelsSetupDone({ ...state, decision: "accepted" })).toBe(true);
  expect(
    checkoutLabelsStatus({ ...state, mode: "automatic", lastSyncAt: "2026-09-08T12:00:00Z" }),
  ).toBe("synced");
  expect(checkoutLabelsStatus({ ...state, lastErrorCode: "checkout_labels_scope_required" })).toBe(
    "scope_required",
  );
  expect(
    checkoutLabelsStatus({
      ...state,
      address2Classification: "fiscal_conflict",
      address2Decision: "pending",
      address2FormMode: "required",
    }),
  ).toBe("action_required");
  expect(
    checkoutLabelsStatus({
      ...state,
      mode: "automatic",
      lastSyncAt: "2026-09-08T12:00:00Z",
      address2Classification: "fiscal_conflict",
      address2ExternalChangeAt: "2026-09-08T13:00:00Z",
      address2FormMode: "hidden",
    }),
  ).toBe("synced");
  expect(
    checkoutLabelsStatus({
      ...state,
      lastErrorCode: "checkout_labels_partial_sync",
      address2FormMode: "hidden",
    }),
  ).toBe("action_required");
});

test("classifica Interno senza confondere CF isolato con un riferimento fiscale", () => {
  expect(classifyAddress2([slot({ currentValue: "Interno" })])).toEqual({
    classification: "expected",
    hasMarketOverride: false,
  });
  expect(classifyAddress2([slot({ currentValue: "Scala e citofono" })]).classification).toBe(
    "nonstandard",
  );
  expect(classifyAddress2([slot({ currentValue: "CF" })]).classification).toBe("nonstandard");
  expect(classifyAddress2([slot({ currentValue: "Codice fiscale" })]).classification).toBe(
    "fiscal_conflict",
  );
  expect(
    classifyAddress2([
      slot({ currentValue: "Interno" }),
      slot({ marketId: "gid://shopify/Market/1", currentValue: "Tax code" }),
    ]),
  ).toEqual({ classification: "fiscal_conflict", hasMarketOverride: true });
  const variants = [
    slot({ name: "address2", currentValue: "Codice fiscale" }),
    slot({ name: "optionalAddress2", currentValue: "Interno, scala, ecc. (facoltativo)" }),
  ];
  expect(classifyVisibleAddress2(variants, "required").classification).toBe("fiscal_conflict");
  expect(classifyVisibleAddress2(variants, "optional").classification).toBe("expected");
  expect(classifyVisibleAddress2(variants, "hidden")).toEqual({
    classification: "unknown",
    hasMarketOverride: false,
  });
});

test("un readback Admin resta guidato finché la stessa tupla non ha una prova checkout", async () => {
  const graphql = discoveryAdmin();
  const snapshot = await readCheckoutLabels({ graphql });

  expect(snapshot.locales.map(({ locale }) => locale)).toEqual(["it", "en-GB"]);
  expect(snapshot.markets).toEqual([
    {
      id: "gid://shopify/Market/1",
      name: "Italia",
      defaultLocale: "it",
      locales: ["it", "en-GB"],
      resolution: "direct",
    },
  ]);
  expect(snapshot.issues).toEqual([]);
  expect(snapshot.slots.filter(({ capability }) => capability === "automatic")).toEqual([]);
  expect(snapshot.slots).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "taxCode",
        locale: "it",
        kind: "market_translation",
        currentValue: "Codice fiscale Italia",
      }),
      expect.objectContaining({
        name: "pec",
        locale: "en-GB",
        kind: "market_translation",
        currentValue: "PEC Italy",
      }),
    ]),
  );
  expect(checkoutLabelsMode(snapshot.slots)).toBe("guided");
  expect(classifyAddress2(snapshot.slots)).toEqual({
    classification: "fiscal_conflict",
    hasMarketOverride: true,
  });
  expect(graphql).toHaveBeenCalledTimes(6);
});

test("mantiene lo slot globale quando una lingua non ha ancora traduzioni", async () => {
  const snapshot = await readCheckoutLabels({ graphql: discoveryAdmin("en-GB", true, false) });

  expect(snapshot.slots).toContainEqual(
    expect.objectContaining({
      name: "taxCode",
      locale: "en-GB",
      kind: "global_translation",
      currentValue: null,
      outdated: false,
    }),
  );
});

test("distingue una presenza web ereditata dal mercato", async () => {
  const snapshot = await readCheckoutLabels({ graphql: discoveryAdmin("en-GB", false) });

  expect(snapshot.markets[0]).toMatchObject({
    defaultLocale: "it",
    locales: ["it", "en-GB"],
    resolution: "inherited",
  });
});

test("non crea override per una lingua non disponibile nel mercato", async () => {
  const snapshot = await readCheckoutLabels({
    graphql: discoveryAdmin("en-GB", true, true, false),
  });

  expect(
    snapshot.slots.some(({ locale, kind }) => locale === "en-GB" && kind === "market_translation"),
  ).toBe(false);
});

test("il discovery ignora contenuti estranei e gestisce contesti Shopify incompleti", async () => {
  const responses = [
    {
      data: {
        shopLocales: [{ locale: "it", name: "Italiano", primary: true, published: true }],
        markets: {
          nodes: [
            {
              id: "gid://shopify/Market/1",
              name: "Italia",
              webPresences: { nodes: [], pageInfo: { hasNextPage: false } },
            },
          ],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
      extensions: {
        cost: {
          requestedQueryCost: 10,
          throttleStatus: { currentlyAvailable: 100, restoreRate: 100 },
        },
      },
    },
    {
      data: {
        translatableResources: {
          nodes: [
            {
              resourceId,
              translatableContent: [
                {
                  key: "shopify.checkout.unrelated",
                  value: "Altro",
                  digest: "digest-altro",
                  locale: "it",
                },
                {
                  key: CHECKOUT_LABEL_KEYS.taxCode,
                  value: "Codice fiscale",
                  digest: "digest-tax-code",
                  locale: "it",
                },
              ],
            },
          ],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    },
    { data: { translatableResource: null } },
    { data: { translatableResource: null } },
  ];
  const graphql = vi.fn(async () => Response.json(responses.shift()));

  const snapshot = await readCheckoutLabels({ graphql });

  expect(snapshot.markets[0]).toMatchObject({
    defaultLocale: null,
    locales: ["it"],
    resolution: "ambiguous",
  });
  expect(snapshot.slots).toHaveLength(2);
  expect(snapshot.slots).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "taxCode",
        kind: "source",
        currentValue: "Codice fiscale",
        outdated: false,
      }),
      expect.objectContaining({
        name: "taxCode",
        kind: "market_translation",
        marketId: "gid://shopify/Market/1",
        inheritedValue: "Codice fiscale",
      }),
    ]),
  );
});

test("il discovery segnala risorse mancanti, ambigue e paginazione incoerente", async () => {
  const duplicateContent = {
    key: CHECKOUT_LABEL_KEYS.taxCode,
    value: "Codice fiscale",
    digest: "digest-tax-code",
    locale: "it",
  };
  const ambiguous = vi.fn(async (query: string) =>
    Response.json(
      query.includes("DiscoverCheckoutLabelContext")
        ? {
            data: {
              shopLocales: [{ locale: "it", name: "Italiano", primary: true, published: true }],
              markets: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
            },
          }
        : {
            data: {
              translatableResources: {
                nodes: [
                  { resourceId: `${resourceId}-1`, translatableContent: [duplicateContent] },
                  { resourceId: `${resourceId}-2`, translatableContent: [duplicateContent] },
                ],
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          },
    ),
  );
  const snapshot = await readCheckoutLabels({ graphql: ambiguous });
  expect(snapshot.issues).toEqual([
    { code: "checkout_labels_resource_ambiguous", key: CHECKOUT_LABEL_KEYS.taxCode },
    { code: "checkout_labels_resource_missing", key: CHECKOUT_LABEL_KEYS.pec },
    { code: "checkout_labels_resource_missing", key: CHECKOUT_LABEL_KEYS.address2 },
    { code: "checkout_labels_resource_missing", key: CHECKOUT_LABEL_KEYS.optionalAddress2 },
  ]);
  expect(snapshot.slots).toEqual([]);

  const repeatedCursor = vi.fn(async (query: string) =>
    Response.json({
      data: query.includes("DiscoverCheckoutLabelContext")
        ? {
            shopLocales: [{ locale: "it", name: "Italiano", primary: true, published: true }],
            markets: { nodes: [], pageInfo: { hasNextPage: true, endCursor: "same" } },
          }
        : {
            translatableResources: {
              nodes: [],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
    }),
  );
  await expect(readCheckoutLabels({ graphql: repeatedCursor })).rejects.toThrow(
    "checkout_labels_readback_failed",
  );

  const repeatedResourceCursor = vi.fn(async (query: string) =>
    Response.json({
      data: query.includes("DiscoverCheckoutLabelContext")
        ? {
            shopLocales: [],
            markets: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
          }
        : {
            translatableResources: {
              nodes: [],
              pageInfo: { hasNextPage: true, endCursor: "same" },
            },
          },
    }),
  );
  await expect(readCheckoutLabels({ graphql: repeatedResourceCursor })).rejects.toThrow(
    "checkout_labels_readback_failed",
  );

  for (const incompleteSurface of ["markets", "resources"] as const) {
    const missingCursor = vi.fn(async (query: string) =>
      Response.json({
        data: query.includes("DiscoverCheckoutLabelContext")
          ? {
              shopLocales: [],
              markets: {
                nodes: [],
                pageInfo: {
                  hasNextPage: incompleteSurface === "markets",
                  endCursor: null,
                },
              },
            }
          : {
              translatableResources: {
                nodes: [],
                pageInfo: {
                  hasNextPage: incompleteSurface === "resources",
                  endCursor: null,
                },
              },
            },
      }),
    );
    await expect(readCheckoutLabels({ graphql: missingCursor })).rejects.toThrow(
      "checkout_labels_readback_failed",
    );
  }
});

test("le query ritentano un throttle e rifiutano risposte non valide", async () => {
  vi.useFakeTimers();
  let contextCalls = 0;
  const throttled = vi.fn(async (query: string) => {
    if (query.includes("DiscoverCheckoutLabelResources")) {
      return Response.json({
        data: {
          translatableResources: {
            nodes: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      });
    }
    contextCalls += 1;
    return contextCalls === 1
      ? Response.json({
          errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
          extensions: {
            cost: {
              requestedQueryCost: 10,
              throttleStatus: { currentlyAvailable: 0, restoreRate: 100 },
            },
          },
        })
      : Response.json({
          data: {
            shopLocales: [],
            markets: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
          },
          extensions: {
            cost: {
              requestedQueryCost: 10,
              throttleStatus: { currentlyAvailable: 5, restoreRate: 100 },
            },
          },
        });
  });
  const pending = readCheckoutLabels({ graphql: throttled });
  await vi.runAllTimersAsync();
  await expect(pending).resolves.toMatchObject({ slots: [], issues: expect.any(Array) });
  expect(throttled).toHaveBeenCalledTimes(3);

  await expect(
    readCheckoutLabels({ graphql: vi.fn(async () => new Response(null, { status: 503 })) }),
  ).rejects.toThrow("checkout_labels_readback_failed");
  await expect(
    readCheckoutLabels({
      graphql: vi.fn(async () => Response.json({ errors: [{ message: "Errore" }] })),
    }),
  ).rejects.toThrow("checkout_labels_readback_failed");
});

test("il readback limita il fan-out e serializza il lavoro dopo un throttle", async () => {
  vi.useFakeTimers();
  const markets = Array.from({ length: 8 }, (_, index) => ({
    id: `gid://shopify/Market/${index + 1}`,
    name: `Mercato ${index + 1}`,
    webPresences: {
      nodes: [
        {
          defaultLocale: { locale: "it" },
          alternateLocales: [],
          markets: {
            nodes: [{ id: `gid://shopify/Market/${index + 1}` }],
            pageInfo: { hasNextPage: false },
          },
        },
      ],
      pageInfo: { hasNextPage: false },
    },
  }));
  let active = 0;
  let maxActive = 0;
  let maxAfterThrottle = 0;
  let translationCalls = 0;
  let throttleObserved = false;
  const graphql = vi.fn(async (query: string) => {
    if (query.includes("DiscoverCheckoutLabelContext")) {
      return Response.json({
        data: {
          shopLocales: [{ locale: "it", name: "Italiano", primary: true, published: true }],
          markets: { nodes: markets, pageInfo: { hasNextPage: false, endCursor: null } },
        },
      });
    }
    if (query.includes("DiscoverCheckoutLabelResources")) {
      return Response.json({
        data: {
          translatableResources: {
            nodes: [
              {
                resourceId,
                translatableContent: [
                  {
                    key: CHECKOUT_LABEL_KEYS.taxCode,
                    value: "Codice fiscale",
                    digest: "digest-tax-code",
                    locale: "it",
                  },
                ],
              },
            ],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      });
    }
    const call = ++translationCalls;
    active += 1;
    maxActive = Math.max(maxActive, active);
    if (throttleObserved) maxAfterThrottle = Math.max(maxAfterThrottle, active);
    await new Promise((resolve) => setTimeout(resolve, 10));
    active -= 1;
    if (call === 1) {
      throttleObserved = true;
      return Response.json({
        errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
        extensions: {
          cost: {
            requestedQueryCost: 10,
            throttleStatus: { currentlyAvailable: 0, restoreRate: 100 },
          },
        },
      });
    }
    return Response.json({
      data: { translatableResource: { resourceId, translations: [] } },
    });
  });

  const pending = readCheckoutLabels({ graphql });
  await vi.runAllTimersAsync();
  await expect(pending).resolves.toMatchObject({ markets: expect.any(Array) });
  expect(translationCalls).toBe(10);
  expect(maxActive).toBe(3);
  expect(maxAfterThrottle).toBe(1);
});

test("le mutation accettano soltanto le quattro chiavi e rimuovono una singola tupla", async () => {
  const graphql = vi.fn(
    async (_query: string, _options?: { variables?: Record<string, unknown> }) =>
      Response.json({ data: { translationsRemove: { userErrors: [], translations: [] } } }),
  );
  const target = slot({
    name: "taxCode",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    kind: "market_translation",
    locale: "en-GB",
    family: "en",
    marketId: "gid://shopify/Market/1",
  });
  await removeCheckoutLabelTranslation({ graphql }, target);
  expect(graphql.mock.calls[0][1]?.variables).toEqual({
    resourceId,
    translationKeys: [CHECKOUT_LABEL_KEYS.taxCode],
    locales: ["en-GB"],
    marketIds: ["gid://shopify/Market/1"],
  });

  const rejected = vi.fn();
  await expect(
    registerCheckoutLabelTranslations({ graphql: rejected }, resourceId, [
      {
        locale: "en",
        key: "shopify.checkout.contact.unexpected" as typeof CHECKOUT_LABEL_KEYS.taxCode,
        value: "Unexpected",
        translatableContentDigest: "digest",
      },
    ]),
  ).rejects.toThrow("checkout_labels_partial_sync");
  expect(rejected).not.toHaveBeenCalled();

  await removeCheckoutLabelTranslation(
    { graphql },
    { ...target, kind: "global_translation", marketId: null },
  );
  expect(graphql.mock.calls.at(-1)?.[1]?.variables).toMatchObject({ marketIds: null });

  await expect(
    registerCheckoutLabelTranslations({ graphql: rejected }, resourceId, []),
  ).rejects.toThrow("checkout_labels_partial_sync");
});

test("le mutation distinguono digest superati, errori parziali e throttle", async () => {
  const translation = {
    locale: "it",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    value: "Codice fiscale",
    translatableContentDigest: "digest",
  };
  for (const [error, expected] of [
    [
      { code: "INVALID_TRANSLATABLE_CONTENT", message: "digest outdated" },
      "checkout_labels_stale_digest",
    ],
    [{ code: "INVALID_VALUE", message: "non valido" }, "checkout_labels_partial_sync"],
  ] as const) {
    const graphql = vi.fn(async () =>
      Response.json({ data: { translationsRegister: { userErrors: [error] } } }),
    );
    await expect(
      registerCheckoutLabelTranslations({ graphql }, resourceId, [translation]),
    ).rejects.toThrow(expected);
  }

  const missingData = vi.fn(async () => Response.json({ errors: [{ message: "Errore" }] }));
  await expect(
    registerCheckoutLabelTranslations({ graphql: missingData }, resourceId, [translation]),
  ).rejects.toThrow("checkout_labels_readback_failed");
  await expect(removeCheckoutLabelTranslation({ graphql: vi.fn() }, slot())).rejects.toThrow(
    "checkout_labels_partial_sync",
  );

  vi.useFakeTimers();
  const throttled = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        data: { translationsRegister: { userErrors: [{ code: "THROTTLED" }] } },
      }),
    )
    .mockResolvedValueOnce(Response.json({ data: { translationsRegister: { userErrors: [] } } }));
  const pending = registerCheckoutLabelTranslations({ graphql: throttled }, resourceId, [
    translation,
  ]);
  await vi.runAllTimersAsync();
  await expect(pending).resolves.toBeUndefined();
  expect(throttled).toHaveBeenCalledTimes(2);

  const graphqlErrors = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
      }),
    )
    .mockResolvedValueOnce(Response.json({ data: { translationsRegister: { userErrors: [] } } }));
  const retried = registerCheckoutLabelTranslations({ graphql: graphqlErrors }, resourceId, [
    translation,
  ]);
  await vi.runAllTimersAsync();
  await expect(retried).resolves.toBeUndefined();

  const unspecified = vi.fn(async () =>
    Response.json({ data: { translationsRegister: { userErrors: [{}] } } }),
  );
  await expect(
    registerCheckoutLabelTranslations({ graphql: unspecified }, resourceId, [translation]),
  ).rejects.toThrow("checkout_labels_partial_sync");
});

test("D1 conserva baseline e distingue una rimozione da una scrittura mai iniziata", async () => {
  const observed = slot({
    name: "taxCode",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    kind: "global_translation",
    capability: "guided",
    locale: "en-GB",
    family: "en",
    currentValue: "Original",
  });
  await persistCheckoutLabelObservation(env.DB, shop, [observed]);
  let stored = await readStoredCheckoutLabelSlots(env.DB, shop);
  expect(stored[0]).toMatchObject({
    capability: "guided",
    managementEpoch: null,
    lastWritePresent: null,
  });

  const epoch = await enableCheckoutLabels(env.DB, shop, "guided");
  expect((await readCheckoutLabelState(env.DB, shop)).managementEpoch).toBe(epoch);
  await env.DB.prepare(
    `UPDATE checkout_label_slots
     SET management_epoch = ?, original_present = 1, original_value = ?
     WHERE shop_id = (SELECT id FROM shops WHERE shop_domain = ?)`,
  )
    .bind(epoch, "Original", shop)
    .run();
  await saveCheckoutLabelWrite(env.DB, shop, observed, null);

  stored = await readStoredCheckoutLabelSlots(env.DB, shop);
  expect(stored[0]).toMatchObject({
    originalPresent: true,
    originalValue: "Original",
    lastWritePresent: false,
    lastWrittenValue: null,
  });
});

test("D1 registra esiti, ownership, decisioni e revoca degli scope", async () => {
  const managed = slot({
    name: "taxCode",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    kind: "global_translation",
    capability: "automatic",
    currentValue: "Codice fiscale",
  });
  const epoch = await enableCheckoutLabels(env.DB, shop, "automatic");
  await claimCheckoutLabelSlot(env.DB, shop, managed, epoch);
  await markCheckoutLabelsResult(env.DB, shop, {
    mode: "automatic",
    errorCode: "checkout_labels_conflict",
    synced: true,
    externalChange: true,
  });
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    mode: "automatic",
    lastErrorCode: "checkout_labels_conflict",
    address2ExternalChangeAt: expect.any(String),
  });
  expect((await readStoredCheckoutLabelSlots(env.DB, shop))[0]).toMatchObject({
    managementEpoch: epoch,
    originalPresent: true,
    originalValue: "Codice fiscale",
  });

  await saveAddress2Decision(env.DB, shop, "accepted");
  await saveAddress2FormMode(env.DB, shop, "required");
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    address2Decision: "accepted",
    address2ExternalChangeAt: null,
    address2FormMode: "required",
  });
  await saveAddress2FormMode(env.DB, shop, "hidden");
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    address2FormMode: "hidden",
  });
  await saveAddress2FormMode(env.DB, shop, "optional");
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    address2FormMode: "optional",
  });
  await persistCheckoutLabelObservation(env.DB, shop, [
    slot({ name: "address2", currentValue: "Codice fiscale" }),
    slot({
      name: "optionalAddress2",
      currentValue: "Interno, scala, ecc. (facoltativo)",
    }),
  ]);
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    address2Classification: "expected",
    address2FormMode: "optional",
  });

  await saveCheckoutLabelsDecision(env.DB, shop, "accepted", "revision-1");
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    decision: "accepted",
    acceptedRevision: "revision-1",
    reviewedAt: expect.any(String),
  });
  await saveCheckoutLabelsDecision(env.DB, shop, "pending", null);
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    decision: "pending",
    acceptedRevision: null,
    reviewedAt: null,
  });

  await markCheckoutLabelsScopeRequired(env.DB, shop);
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    mode: "guided",
    lastErrorCode: "checkout_labels_scope_required",
  });

  await stopCheckoutLabelManagement(env.DB, shop);
  await markCheckoutLabelsScopeRequired(env.DB, shop);
  expect(await readCheckoutLabelState(env.DB, shop)).toMatchObject({
    mode: "off",
    managementEpoch: null,
    lastErrorCode: null,
  });
  expect((await readStoredCheckoutLabelSlots(env.DB, shop))[0]).toMatchObject({
    managementEpoch: null,
    lastWritePresent: null,
  });
  expect(await readCheckoutLabelState(env.DB, "missing.example.myshopify.com")).toMatchObject({
    mode: "off",
    address2Decision: "pending",
  });
});

test("D1 conserva una conferma guidata se cambia solo la maiuscola", async () => {
  const guided = slot({
    name: "taxCode",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    kind: "market_translation",
    capability: "guided",
    currentValue: null,
    inheritedValue: "Codice fiscale",
  });
  await persistCheckoutLabelObservation(env.DB, shop, [guided]);
  await confirmGuidedCheckoutLabelSlots(env.DB, shop, [guided]);
  expect((await readStoredCheckoutLabelSlots(env.DB, shop))[0]).toMatchObject({
    guidedConfirmedValue: "Codice fiscale",
    guidedConfirmedAt: expect.any(String),
  });

  await persistCheckoutLabelObservation(env.DB, shop, [
    { ...guided, inheritedValue: "codice fiscale" },
  ]);
  expect((await readStoredCheckoutLabelSlots(env.DB, shop))[0]).toMatchObject({
    guidedConfirmedValue: "Codice fiscale",
    guidedConfirmedAt: expect.any(String),
  });

  // Un testo diverso non cancella la conferma: la rende solo non valida finché resta diverso.
  const changed = { ...guided, inheritedValue: "Codice fiscale aggiornato" };
  await persistCheckoutLabelObservation(env.DB, shop, [changed]);
  const stored = (await readStoredCheckoutLabelSlots(env.DB, shop))[0];
  expect(stored).toMatchObject({ guidedConfirmedValue: "Codice fiscale" });
  expect(
    guidedConfirmationIsValid(stored, changed, { taxCode: "required_validated", pec: "unmanaged" }),
  ).toBe(false);
});

test("lo stato espone l'ultima lettura reale anche se restano verifiche manuali", async () => {
  // "Ultima lettura delle etichette" restava ferma finché una rilettura non chiudeva ogni verifica.
  const guided = slot({
    name: "pec",
    key: CHECKOUT_LABEL_KEYS.pec,
    kind: "market_translation",
    capability: "guided",
    currentValue: null,
    inheritedValue: "PEC (facoltativa)",
  });
  expect((await readCheckoutLabelState(env.DB, shop)).lastReadAt).toBeNull();
  await persistCheckoutLabelObservation(env.DB, shop, [guided]);
  await markCheckoutLabelsResult(env.DB, shop, {
    errorCode: "checkout_labels_confirmation_pending",
    synced: false,
  });
  const state = await readCheckoutLabelState(env.DB, shop);
  expect(state.lastSyncAt).toBeNull();
  expect(state.lastReadAt).toEqual(expect.any(String));
});

test("R-H4 (b): un mercato che eredita la traduzione scritta da CF Ready conserva la conferma", async () => {
  // Numisleo, 3 ottobre 2026: la traduzione inglese generale è automatica, i mercati la
  // ereditano e sono confermati a mano. Cambio di regola e ritorno cancellavano le conferme.
  const initialRules = { taxCode: "unmanaged", pec: "optional_validated" } as const;
  const changedRules = { taxCode: "unmanaged", pec: "required_when_company" } as const;
  const market = slot({
    name: "pec",
    key: CHECKOUT_LABEL_KEYS.pec,
    locale: "en",
    family: "en",
    kind: "market_translation",
    capability: "guided",
    marketId: "gid://shopify/Market/1",
    marketName: "Internazionale",
    currentValue: null,
  });
  const snapshotFor = (rules: typeof initialRules | typeof changedRules) =>
    ({
      revision: rules.pec,
      locales: [{ locale: "en", family: "en", name: "English", primary: false, published: true }],
      markets: [{ id: "gid://shopify/Market/1", name: "Internazionale" }],
      slots: [{ ...market, inheritedValue: proposedLabelForSlot(market, rules) }],
      issues: [],
    }) as never;
  const read = (rules: typeof initialRules | typeof changedRules) =>
    loadCheckoutLabels({ graphql: vi.fn() } as never, env.DB, shop, rules, snapshotFor(rules));
  await enableCheckoutLabels(env.DB, shop, "partial");
  await read(initialRules);
  await confirmGuidedCheckoutLabelSlots(env.DB, shop, [
    { ...market, inheritedValue: proposedLabelForSlot(market, initialRules) },
  ]);
  const confirmed = await read(initialRules);
  expect(confirmed.available && confirmed.guidedConfirmations).toHaveLength(1);

  await read(changedRules);
  const restored = await read(initialRules);
  expect(restored.available && restored.guidedConfirmations).toEqual(
    confirmed.available ? confirmed.guidedConfirmations : null,
  );
});

test("D1 ripristina la conferma guidata quando la regola torna a quella confermata", async () => {
  const initialRules = { taxCode: "unmanaged", pec: "optional_validated" } as const;
  const changedRules = { taxCode: "unmanaged", pec: "required_when_company" } as const;
  const english = slot({
    name: "pec",
    key: CHECKOUT_LABEL_KEYS.pec,
    locale: "en",
    family: "en",
    kind: "global_translation",
    capability: "guided",
    sourceValue: "PEC",
  });
  english.currentValue = proposedLabelForSlot(english, initialRules);
  const snapshot = {
    revision: "r1",
    locales: [{ locale: "en", family: "en", name: "English", primary: false, published: true }],
    markets: [],
    slots: [english],
    issues: [],
  } as never;
  const read = (rules: typeof initialRules | typeof changedRules) =>
    loadCheckoutLabels({ graphql: vi.fn() } as never, env.DB, shop, rules, snapshot);
  await enableCheckoutLabels(env.DB, shop, "partial");
  await read(initialRules);
  await confirmGuidedCheckoutLabelSlots(env.DB, shop, [english]);

  const confirmed = await read(initialRules);
  expect(confirmed.available && confirmed.guidedConfirmations).toHaveLength(1);
  const changed = await read(changedRules);
  expect(changed.available && changed.guidedConfirmations).toEqual([]);
  const restored = await read(initialRules);
  expect(restored.available && restored.guidedConfirmations).toEqual(
    confirmed.available ? confirmed.guidedConfirmations : null,
  );
});

test("la prima scrittura automatica richiede il secondo consenso sotto la stessa lease", async () => {
  const initial = await readCheckoutLabels({ graphql: discoveryAdmin("en") });
  await persistCheckoutLabelObservation(env.DB, shop, initial.slots);

  const result = await saveRulesAndCheckoutLabels({ graphql: discoveryAdmin("en") }, env.DB, shop, {
    rules: { taxCode: "required_validated", pec: "optional_validated" },
    expectedConfigHash: null,
    labelsEnabled: true,
    confirmAutomaticWrite: false,
    expectedLabelsRevision: null,
  });

  expect(result).toEqual({
    ok: false,
    errorCode: "checkout_labels_confirmation_required",
  });
  expect(
    (
      await env.DB.prepare(
        "SELECT COUNT(*) AS count FROM validation_operation_locks WHERE shop_domain = ?",
      )
        .bind(shop)
        .first<{ count: number }>()
    )?.count,
  ).toBe(0);
  expect((await readCheckoutLabelState(env.DB, shop)).mode).toBe("off");
});

test("saveRulesAndCheckoutLabels gestisce errori di contesto e di readback finale", async () => {
  const initial = await readCheckoutLabels({ graphql: discoveryAdmin("en") });
  await persistCheckoutLabelObservation(env.DB, shop, initial.slots);
  const discovery = discoveryAdmin("en");
  const failingContext = vi.fn(
    async (query: string, options?: { variables?: Record<string, unknown> }) => {
      if (query.includes("CfReadyContext")) throw new Error("timeout contesto");
      return discovery(query, options);
    },
  );

  const contextFailed = await saveRulesAndCheckoutLabels(
    { graphql: failingContext },
    env.DB,
    shop,
    {
      rules: { taxCode: "required_validated", pec: "optional_validated" },
      expectedConfigHash: "stale-hash",
      labelsEnabled: true,
      confirmAutomaticWrite: true,
      expectedLabelsRevision: null,
    },
  );
  expect(contextFailed).toEqual({ ok: false, errorCode: "validation_write_failed" });

  let discoveryReads = 0;
  let storedConfig: unknown = null;
  const firstDiscovery = discoveryAdmin("en");
  const failingReadback = vi.fn(
    async (query: string, options?: { variables?: Record<string, unknown> }) => {
      if (query.includes("DiscoverCheckoutLabelContext")) {
        discoveryReads += 1;
        if (discoveryReads > 1) throw new Error("readback Shopify non disponibile");
      }
      if (query.includes("CfReadyContext")) {
        return Response.json({
          data: {
            shop: {
              name: "Negozio",
              ianaTimezone: "Europe/Rome",
              plan: { partnerDevelopment: true },
              shopAddress: { countryCodeV2: "IT" },
            },
            validations: {
              nodes: storedConfig
                ? [
                    {
                      id: "gid://shopify/Validation/1",
                      enabled: false,
                      blockOnFailure: false,
                      shopifyFunction: { handle: "cf-ready-validation", app: { isApp: true } },
                      metafield: { jsonValue: storedConfig },
                    },
                  ]
                : [],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
        });
      }
      if (query.includes("CfReadyBilling")) {
        return Response.json({
          data: {
            currentAppInstallation: {
              activeSubscriptions: [],
              allSubscriptions: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
              oneTimePurchases: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
            },
          },
        });
      }
      if (query.includes("CfReadyValidationCreate")) {
        const validation = options?.variables?.validation as {
          metafields: { value: string }[];
        };
        storedConfig = JSON.parse(validation.metafields[0].value);
        return Response.json({
          data: {
            validationCreate: {
              validation: { id: "gid://shopify/Validation/1" },
              userErrors: [],
            },
          },
        });
      }
      if (query.includes("translationsRegister")) {
        return Response.json({ data: { translationsRegister: { userErrors: [] } } });
      }
      return firstDiscovery(query, options);
    },
  );

  const readbackFailed = await saveRulesAndCheckoutLabels(
    { graphql: failingReadback },
    env.DB,
    shop,
    {
      rules: { taxCode: "required_validated", pec: "optional_validated" },
      expectedConfigHash: null,
      labelsEnabled: true,
      confirmAutomaticWrite: true,
      expectedLabelsRevision: null,
    },
  );
  expect(readbackFailed).toMatchObject({
    ok: true,
    labelsErrorCode: "checkout_labels_readback_failed",
  });
});

test("writeFiscalLabels e restoreOwnedFiscalLabels convertono gli errori imprevisti in codici tipizzati", async () => {
  const epoch = await enableCheckoutLabels(env.DB, shop, "automatic");
  const managed = slot({
    name: "taxCode",
    key: CHECKOUT_LABEL_KEYS.taxCode,
    locale: "en",
    family: "en",
    kind: "global_translation",
    capability: "automatic",
    currentValue: "Tax code",
    sourceDigest: "digest-stale",
  });
  const snapshot: CheckoutLabelsSnapshot = {
    locales: [{ locale: "it", name: "Italiano", primary: true, published: true, family: "it" }],
    markets: [],
    slots: [managed],
    issues: [],
    revision: "rev-1",
  };
  const heartbeat = { isHeld: async () => true, stop: async () => undefined };

  let calls = 0;
  const staleRetryFails = {
    graphql: vi.fn(async (query: string) => {
      calls += 1;
      if (query.includes("translationsRegister")) {
        return Response.json({
          data: {
            translationsRegister: {
              userErrors: [{ code: "INVALID_TRANSLATABLE_CONTENT_DIGEST", message: "stale" }],
            },
          },
        });
      }
      throw new Error("readback retry down");
    }),
  };
  const writeResult = await synchronizeFiscalPhase(
    staleRetryFails,
    env.DB,
    shop,
    snapshot,
    { taxCode: "required_validated", pec: "unmanaged" },
    epoch,
    "before_validation",
    heartbeat,
  );
  expect(calls).toBeGreaterThanOrEqual(2);
  expect(writeResult).toEqual({ ok: false, errorCode: "checkout_labels_readback_failed" });

  await claimCheckoutLabelSlot(env.DB, shop, managed, epoch);
  await saveCheckoutLabelWrite(env.DB, shop, managed, "Italian tax code");
  const restoreFails = await restoreOwnedFiscalLabels(
    {
      graphql: vi.fn(async () => {
        throw new Error("restore down");
      }),
    },
    env.DB,
    shop,
    { ...snapshot, slots: [{ ...managed, currentValue: "Italian tax code" }] },
    epoch,
    heartbeat,
  );
  expect(restoreFails).toEqual({ ok: false, errorCode: "checkout_labels_readback_failed" });
});

function slot(overrides: Partial<CheckoutLabelSlot> = {}): CheckoutLabelSlot {
  const name = overrides.name ?? "address2";
  const family = overrides.family ?? "it";
  return {
    resourceId,
    key: overrides.key ?? CHECKOUT_LABEL_KEYS[name],
    name,
    locale: overrides.locale ?? family,
    family,
    marketId: null,
    marketName: null,
    kind: "source",
    capability: "read_only",
    currentValue: address2Reference("address2", family),
    inheritedValue: null,
    sourceValue: address2Reference("address2", family),
    sourceDigest: "digest",
    outdated: false,
    ...overrides,
  };
}

function discoveryAdmin(
  englishLocale = "en-GB",
  directlyAssigned = true,
  includeEnglishTranslations = true,
  marketIncludesEnglish = true,
) {
  const content = Object.values(CHECKOUT_LABEL_KEYS).map((key) => ({
    key,
    value:
      key === CHECKOUT_LABEL_KEYS.optionalAddress2
        ? "Interno, scala, ecc. (facoltativo)"
        : key === CHECKOUT_LABEL_KEYS.address2
          ? "Interno"
          : key === CHECKOUT_LABEL_KEYS.taxCode
            ? "Codice fiscale"
            : "PEC",
    digest: `digest-${key}`,
    locale: "it",
  }));
  const responses = [
    {
      data: {
        shopLocales: [
          { locale: "it", name: "Italiano", primary: true, published: true },
          { locale: englishLocale, name: "English", primary: false, published: false },
          { locale: "fr", name: "Français", primary: false, published: true },
        ],
        markets: {
          nodes: [
            {
              id: "gid://shopify/Market/1",
              name: "Italia",
              webPresences: {
                nodes: [
                  {
                    defaultLocale: { locale: "it" },
                    alternateLocales: marketIncludesEnglish ? [{ locale: englishLocale }] : [],
                    markets: {
                      nodes: directlyAssigned ? [{ id: "gid://shopify/Market/1" }] : [],
                      pageInfo: { hasNextPage: false },
                    },
                  },
                ],
                pageInfo: { hasNextPage: false },
              },
            },
          ],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    },
    {
      data: {
        translatableResources: {
          nodes: [{ resourceId, translatableContent: content }],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    },
    {
      data: {
        translatableResource: {
          resourceId,
          translations: [],
        },
      },
    },
    {
      data: {
        translatableResource: {
          resourceId,
          translations: [
            {
              key: CHECKOUT_LABEL_KEYS.taxCode,
              value: "Codice fiscale Italia",
              locale: "it",
              outdated: false,
              market: { id: "gid://shopify/Market/1", name: "Italia" },
            },
            {
              key: CHECKOUT_LABEL_KEYS.address2,
              value: "Codice fiscale",
              locale: "it",
              outdated: false,
              market: { id: "gid://shopify/Market/1", name: "Italia" },
            },
          ],
        },
      },
    },
    {
      data: {
        translatableResource: {
          resourceId,
          translations: includeEnglishTranslations
            ? [
                {
                  key: CHECKOUT_LABEL_KEYS.taxCode,
                  value: "Italian tax code",
                  locale: englishLocale,
                  outdated: false,
                  market: null,
                },
                {
                  key: CHECKOUT_LABEL_KEYS.pec,
                  value: "Certified email address (PEC)",
                  locale: englishLocale,
                  outdated: true,
                  market: null,
                },
                {
                  key: CHECKOUT_LABEL_KEYS.address2,
                  value: "Apartment, suite, etc.",
                  locale: englishLocale,
                  outdated: false,
                  market: null,
                },
                {
                  key: CHECKOUT_LABEL_KEYS.optionalAddress2,
                  value: "Apartment, suite, etc. (optional)",
                  locale: englishLocale,
                  outdated: false,
                  market: null,
                },
              ]
            : [],
        },
      },
    },
    ...(marketIncludesEnglish
      ? [
          {
            data: {
              translatableResource: {
                resourceId,
                translations: [
                  {
                    key: CHECKOUT_LABEL_KEYS.pec,
                    value: "PEC Italy",
                    locale: englishLocale,
                    outdated: false,
                    market: { id: "gid://shopify/Market/1", name: "Italia" },
                  },
                ],
              },
            },
          },
        ]
      : []),
  ];
  return vi.fn(async (_query: string, _options?: { variables?: Record<string, unknown> }) =>
    Response.json(responses.shift()),
  );
}
