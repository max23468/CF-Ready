import { beforeAll, beforeEach, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  bindings: {} as Record<string, unknown>,
  shopifyOptions: [] as Array<Record<string, unknown>>,
}));

const mocks = vi.hoisted(() => ({
  loadSession: vi.fn(),
  logEvent: vi.fn(),
  recordInstallOnce: vi.fn(),
  recordSessionTiming: vi.fn(),
  refuseInstall: vi.fn(),
  sessionStorage: vi.fn(),
  shopifyApp: vi.fn(),
  storeSession: vi.fn(),
}));

vi.mock("cloudflare:workers", () => ({
  get env() {
    return state.bindings;
  },
}));

vi.mock("../app/events.server", () => ({ logEvent: mocks.logEvent }));
vi.mock("../app/shop.server", () => ({
  recordInstallOnce: mocks.recordInstallOnce,
  refuseInstall: mocks.refuseInstall,
}));
vi.mock("../app/session-storage.server", () => ({
  D1SessionStorage: class {
    kind = "d1-session-storage";

    constructor(...args: unknown[]) {
      mocks.sessionStorage(...args);
    }

    storeSession(session: unknown) {
      return mocks.storeSession(session);
    }

    loadSession(id: string) {
      return mocks.loadSession(id);
    }
  },
  recordSessionTiming: mocks.recordSessionTiming,
}));

vi.mock("@shopify/shopify-app-react-router/server", () => ({
  ApiVersion: { October26: "2026-10" },
  AppDistribution: { AppStore: "app-store" },
  shopifyApp: mocks.shopifyApp,
}));

// La prima trasformazione dei moduli è lenta quando gira l’intera suite: la si
// paga qui, nel tempo degli hook, e ogni test reimporta moduli già trasformati.
beforeAll(async () => {
  state.bindings = { DB: { name: "db" } };
  mocks.shopifyApp.mockReturnValue({ authenticate: {}, unauthenticated: {} });
  await import("../app/shopify.server");
  await import("../app/root");
});

beforeEach(() => {
  vi.resetModules();
  // Azzera anche le implementazioni: un `mockRejectedValue` non deve passare al test successivo.
  vi.resetAllMocks();
  state.bindings = { DB: { name: "db" } };
  state.shopifyOptions = [];
  mocks.shopifyApp.mockImplementation((options: Record<string, unknown>) => {
    state.shopifyOptions.push(options);
    return {
      addDocumentResponseHeaders: vi.fn(),
      authenticate: { admin: vi.fn() },
      unauthenticated: { admin: vi.fn() },
      registerWebhooks: vi.fn(),
    };
  });
});

test("il bootstrap Shopify usa fallback locali", async () => {
  const module = await import("../app/shopify.server");

  expect(mocks.sessionStorage).toHaveBeenCalledWith(state.bindings.DB, "");
  expect(state.shopifyOptions[0]).toMatchObject({
    apiKey: undefined,
    apiSecretKey: "",
    apiVersion: "2026-10",
    scopes: undefined,
    appUrl: "",
    authPathPrefix: "/auth",
    distribution: "app-store",
    polarisUrl: "https://cdn.shopify.com/shopifycloud/polaris-2.js",
    future: { expiringOfflineAccessTokens: true },
  });
  expect(module.sessionStorage).toEqual({ kind: "d1-session-storage" });
});

test("il bootstrap inoltra binding espliciti e dominio custom", async () => {
  state.bindings = {
    DB: { name: "db" },
    SCOPES: "write_validations,read_own_subscription_contracts",
    SESSION_ENCRYPTION_KEY: "session-key",
    SHOPIFY_API_KEY: "api-key",
    SHOPIFY_API_SECRET: "api-secret",
    SHOPIFY_APP_URL: "https://app.example.test/path",
  };

  await import("../app/shopify.server");

  expect(mocks.sessionStorage).toHaveBeenCalledWith(state.bindings.DB, "session-key");
  expect(state.shopifyOptions[0]).toMatchObject({
    apiKey: "api-key",
    apiSecretKey: "api-secret",
    scopes: ["write_validations", "read_own_subscription_contracts"],
    appUrl: "https://app.example.test/path",
  });
  expect(state.shopifyOptions[0]).not.toHaveProperty("customShopDomains");
});

test.each(["development", "production", undefined, "unknown"])(
  "il preload Shopify corrisponde al runtime Polaris del documento (%s)",
  async (environment) => {
    state.bindings.APP_ENVIRONMENT = environment;
    await import("../app/shopify.server");
    const { loader } = await import("../app/root");
    const document = loader({ request: new Request("https://cf-ready.test/app") } as never);
    expect(state.shopifyOptions[0].polarisUrl).toBe(document.polarisUrl);
    expect(document.polarisUrl).toBe("https://cdn.shopify.com/shopifycloud/polaris-2.js");
  },
);

test.each([
  "wrong.myshopify.com",
  "cf-ready-polaris-2.myshopify.com.attacker.test",
  "ready-polaris-2.myshopify.com",
])("afterAuth rifiuta uno store fuori dalla lista Development (%s)", async (shop) => {
  state.bindings.ALLOWED_SHOP = "cf-ready-dev.myshopify.com,cf-ready-polaris-2.myshopify.com";
  await import("../app/shopify.server");
  const afterAuth = (
    state.shopifyOptions[0].hooks as {
      afterAuth: (input: { session: { shop: string }; admin: unknown }) => Promise<void>;
    }
  ).afterAuth;

  await expect(afterAuth({ session: { shop }, admin: {} })).rejects.toMatchObject({ status: 403 });
  expect(mocks.refuseInstall).toHaveBeenCalledWith(state.bindings.DB, shop);
  expect(mocks.recordInstallOnce).not.toHaveBeenCalled();
});

test.each(["cf-ready-dev.myshopify.com", "cf-ready-polaris-2.myshopify.com"])(
  "afterAuth consente lo store Development autorizzato (%s)",
  async (shop) => {
    state.bindings.ALLOWED_SHOP = "cf-ready-dev.myshopify.com,cf-ready-polaris-2.myshopify.com";
    await import("../app/shopify.server");
    const afterAuth = (
      state.shopifyOptions[0].hooks as {
        afterAuth: (input: { session: { shop: string } }) => Promise<void>;
      }
    ).afterAuth;
    await afterAuth({ session: { shop } });
    expect(mocks.refuseInstall).not.toHaveBeenCalled();
    expect(mocks.recordInstallOnce).toHaveBeenCalledWith(state.bindings.DB, shop);
  },
);

// Un secondo token exchange con lo stesso session token salva la sessione e salta `afterAuth`:
// il rifiuto deve arrivare già dal salvataggio.
test.each(["wrong.myshopify.com", "cf-ready-polaris-2.myshopify.com.attacker.test"])(
  "il salvataggio rifiuta uno store fuori dalla lista Development senza persistere (%s)",
  async (shop) => {
    state.bindings.ALLOWED_SHOP = "cf-ready-dev.myshopify.com,cf-ready-polaris-2.myshopify.com";
    const { sessionStorage } = await import("../app/shopify.server");

    await expect(sessionStorage.storeSession({ shop } as never)).rejects.toMatchObject({
      status: 403,
    });
    expect(mocks.refuseInstall).toHaveBeenCalledWith(state.bindings.DB, shop);
    expect(mocks.storeSession).not.toHaveBeenCalled();
  },
);

test.each([
  [
    "cf-ready-dev.myshopify.com,cf-ready-polaris-2.myshopify.com",
    "cf-ready-polaris-2.myshopify.com",
  ],
  [undefined, "merchant.myshopify.com"],
])("il salvataggio inoltra la sessione di uno store ammesso (%s, %s)", async (allowed, shop) => {
  state.bindings.ALLOWED_SHOP = allowed;
  mocks.storeSession.mockResolvedValue(true);
  const { sessionStorage } = await import("../app/shopify.server");
  const session = { shop };

  await expect(sessionStorage.storeSession(session as never)).resolves.toBe(true);
  expect(mocks.storeSession).toHaveBeenCalledWith(session);
  expect(mocks.refuseInstall).not.toHaveBeenCalled();
});

test("findOfflineSession legge solo la sessione offline dello store", async () => {
  const shop = "merchant.myshopify.com";
  const offline = { id: `offline_${shop}`, isOnline: false };
  const { findOfflineSession } = await import("../app/shopify.server");

  mocks.loadSession.mockResolvedValueOnce(offline);
  await expect(findOfflineSession(shop)).resolves.toBe(offline);
  expect(mocks.loadSession).toHaveBeenCalledWith(`offline_${shop}`);

  mocks.loadSession.mockResolvedValueOnce(undefined);
  await expect(findOfflineSession(shop)).resolves.toBeUndefined();
  mocks.loadSession.mockResolvedValueOnce({ id: `offline_${shop}`, isOnline: true });
  await expect(findOfflineSession(shop)).resolves.toBeUndefined();
});

test("afterAuth registra l'installazione senza duplicare la riconciliazione della rotta", async () => {
  await import("../app/shopify.server");
  const afterAuth = (
    state.shopifyOptions[0].hooks as {
      afterAuth: (input: { session: { shop: string } }) => Promise<void>;
    }
  ).afterAuth;

  const session = { shop: "merchant.myshopify.com" };
  await afterAuth({ session });

  expect(mocks.recordInstallOnce).toHaveBeenCalledWith(state.bindings.DB, "merchant.myshopify.com");
  expect(mocks.recordSessionTiming).toHaveBeenCalledWith(
    session,
    "auth_after_hook",
    expect.any(Number),
  );
  expect(mocks.logEvent).not.toHaveBeenCalled();
});

test("afterAuth resta fail-open e registra soltanto il codice tecnico", async () => {
  mocks.recordInstallOnce.mockRejectedValue(new Error("errore D1 sintetico"));
  await import("../app/shopify.server");
  const afterAuth = (
    state.shopifyOptions[0].hooks as {
      afterAuth: (input: { session: { shop: string }; admin: unknown }) => Promise<void>;
    }
  ).afterAuth;

  await expect(
    afterAuth({ session: { shop: "merchant.myshopify.com" }, admin: {} }),
  ).resolves.toBeUndefined();
  expect(mocks.logEvent).toHaveBeenCalledWith(
    {
      name: "install_record_failed",
      class: "error",
      metadata: { error_code: "install_record_failed" },
    },
    expect.any(String),
  );
});
