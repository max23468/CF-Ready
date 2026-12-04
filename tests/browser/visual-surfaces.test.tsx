import { act } from "react";
import { beforeAll, expect, test, vi } from "vitest";
import { page, server, userEvent } from "vitest/browser";

import type { CheckoutLabelsMode } from "../../app/checkout-labels/domain";
import { DEFAULT_CONFIG } from "../../app/config";
import HomePage from "../../app/features/home/HomePage";
import { MerchantCheckIn } from "../../app/features/home/MerchantCheckIn";
import { PlanChoice } from "../../app/features/home/PlanChoice";
import { CheckoutSimulator } from "../../app/features/rules/CheckoutSimulator";
import { SupportChat } from "../../app/features/support/SupportChat";
import { texts } from "../../app/i18n";
import { formatDate, formatMoney } from "../../app/i18n/format";
import Guide from "../../app/routes/app.guide";
import CustomerMessages from "../../app/routes/app.messages";
import Onboarding from "../../app/routes/app.onboarding";
import CheckoutRules from "../../app/routes/app.rules";
import { POLARIS_URL } from "../../app/shopify-ui";
import { Disclosure } from "../../app/ui/ui-disclosure";
import { RevealBanner } from "../../app/ui/ui-feedback";
import type { ShadowHost } from "./render";
import { router, mount, homeData, confirmedHome, onboardingData, labelSlot } from "./route-support";

import "../../app/app.css";
import "../../app/ui/ui-motion.css";

// I test di interazione usano host non registrati. Qui serve il rendering reale:
// solo fixture sintetiche, nessuna autenticazione o chiamata allo store.
let disableMotionStyle: HTMLStyleElement | null = null;

beforeAll(async () => {
  const script = document.createElement("script");
  script.src = POLARIS_URL;
  document.head.appendChild(script);
  await customElements.whenDefined("s-page");
  document.documentElement.lang = "it";
  document.documentElement.dataset.polarisVersion = "2";
  const layoutStyle = document.createElement("style");
  layoutStyle.textContent = "body { height: 100vh; overflow: auto; }";
  document.head.appendChild(layoutStyle);
  disableMotionStyle = document.createElement("style");
  disableMotionStyle.textContent =
    "*, *::before, *::after { animation: none !important; transition: none !important; }";
  document.head.appendChild(disableMotionStyle);
}, 30000);

function expectNativeCards(container: HTMLElement) {
  // Polaris 2 usa il fondo e la colonna laterale nativi dell'Admin Next.
  expect(getComputedStyle(document.body).backgroundColor).not.toBe("rgb(241, 241, 241)");
  const sections = container.querySelectorAll<HTMLElement>("s-section");
  expect(sections.length).toBeGreaterThan(0);
  for (const section of sections) {
    let ancestor: Element | null = section;
    while (ancestor && getComputedStyle(ancestor).display !== "none") {
      ancestor = ancestor.parentElement;
    }
    if (ancestor) continue;
    const surfaces = Array.from(section.shadowRoot!.querySelectorAll<HTMLElement>("*"));
    const surface = surfaces.find(
      (surface) =>
        surface.getBoundingClientRect().width > 100 &&
        getComputedStyle(surface).backgroundColor === "rgb(255, 255, 255)",
    );
    expect(surface).toBeDefined();
  }
}

// Gli host Polaris usano display: contents; si misurano le superfici nello shadow DOM.
function surfaceRect(element: ShadowHost) {
  const rectangles = [...(element.shadowRoot?.querySelectorAll("*") ?? [])]
    .map((child) => child.getBoundingClientRect())
    .filter((rectangle) => rectangle.width > 0 && rectangle.height > 0);
  if (rectangles.length === 0) return element.getBoundingClientRect();
  return {
    left: Math.min(...rectangles.map((rectangle) => rectangle.left)),
    right: Math.max(...rectangles.map((rectangle) => rectangle.right)),
    top: Math.min(...rectangles.map((rectangle) => rectangle.top)),
    bottom: Math.max(...rectangles.map((rectangle) => rectangle.bottom)),
  };
}

function sectionHeadingTop(section: ShadowHost) {
  const heading = section.getAttribute("heading")!;
  return Math.min(
    ...[...section.shadowRoot!.querySelectorAll<HTMLElement>("div")]
      .filter((element) => element.textContent?.trim() === heading)
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.height > 10 && rect.height < 40)
      .map((rect) => rect.top),
  );
}

async function captureSurface(element: HTMLElement, path: string) {
  if (!import.meta.env.CAPTURE_VISUAL_SCREENSHOTS) return;
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  await page.viewport(
    width,
    Math.max(height, Math.ceil(element.getBoundingClientRect().height) + 32),
  );
  await page.screenshot({ path });
  await page.viewport(width, height);
}

const managePlanCases = (["it", "en"] as const).flatMap((locale) =>
  [1280, 390, 320].map((width) => ({ locale, width })),
);

// Un caso per lingua e larghezza: con la coverage WebKit le sei combinazioni in un solo
// test superavano il timeout standard, che non si allarga.
test.each(managePlanCases)(
  "Polaris reale: Gestisci piano seleziona senza addebitare e conferma dal footer ($locale, $width px)",
  async ({ locale, width }) => {
    const t = texts(locale);
    await page.viewport(width, 844);
    const submit = vi.fn();
    const view = await mount(
      <s-page heading="CF Ready">
        <PlanChoice
          data={
            {
              ...homeData,
              locale,
              entitlement: { kind: "subscription", validThrough: "2026-12-01" },
              planKind: "monthly",
              accountStatus: "active",
            } as never
          }
          busy={false}
          pendingIntent={null}
          submit={submit}
          firstCharge={t.plan.firstChargeNow}
        />
      </s-page>,
    );
    const manage = page.getByRole("button", { name: t.plan.manage, exact: true });
    await act(async () => {
      await manage.click();
    });
    const dialog = page.getByRole("dialog", { name: t.plan.manage, exact: true });
    await expect.element(dialog).toBeVisible();
    const current = page.getByRole("button", { name: t.plan.currentSelection, exact: true });
    await expect.element(current).toBeDisabled();
    await act(async () => {
      page
        .getByRole("radio", { name: new RegExp(t.plan.monthlyName) })
        .element()
        .focus();
      await userEvent.keyboard("{ArrowDown}");
    });
    expect(submit).not.toHaveBeenCalled();
    await expect
      .element(page.getByRole("button", { name: t.plan.annualSwitch, exact: true }))
      .toBeEnabled();
    await page.screenshot({
      path: `__screenshots__/visual/manage-plan-${locale}-${server.browser}-${width}.png`,
    });
    const choices = [...view.container.querySelectorAll("#manage-plan .managed-plan-option")];
    for (const choice of choices) {
      // Misuriamo dopo la cattura, che completa il rendering del dialogo nativo
      // anche in WebKit quando il viewport cambia tra un caso e il successivo.
      await expect.poll(() => choice.getBoundingClientRect().width).toBeGreaterThan(100);
      await expect.poll(() => choice.getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
      await expect.poll(() => choice.getBoundingClientRect().right).toBeLessThanOrEqual(width);
    }
    await act(async () => {
      await page.getByRole("button", { name: t.common.cancel, exact: true }).click();
    });
    await expect.poll(() => dialog.query()).toBeNull();
    await act(async () => {
      await manage.click();
    });
    await expect.element(current).toBeDisabled();
    await act(async () => {
      await page.getByRole("radio", { name: new RegExp(t.plan.annualName) }).click();
    });
    await act(async () => {
      await userEvent.keyboard("{Escape}");
    });
    await expect.poll(() => dialog.query()).toBeNull();
    await act(async () => {
      await manage.click();
    });
    await expect.element(current).toBeDisabled();
    await act(async () => {
      await page.getByRole("radio", { name: new RegExp(t.plan.oneTimeName) }).click();
    });
    await act(async () => {
      await page.getByRole("button", { name: t.plan.oneTimeStart, exact: true }).click();
    });
    expect(submit).toHaveBeenCalledExactlyOnceWith("one_time");
    await view.unmount();
  },
);

test("Polaris reale: Home stabile durante conferma rapida, lenta e fallita", async () => {
  const data = {
    ...homeData,
    validationEnabled: true,
    onboarding: "completed",
    complimentary: true,
    entitlement: { kind: "one_time", validThrough: null },
    rules: { taxCode: "required_validated", pec: "required_when_company" },
  };
  for (const width of [1280, 390, 320]) {
    await page.viewport(width, 844);
    let resolve!: (value: object) => void;
    const confirmed = new Promise<object>((done) => {
      resolve = done;
    });
    router.loaderData = confirmedHome(data, confirmed);
    const view = await mount(<HomePage />);
    const status = view.container.querySelector<HTMLElement>('div[role="status"]')!;
    // Il riepilogo sotto il badge non deve spostarsi quando lo stato si conferma.
    const summary = view.container.querySelector<HTMLElement>("s-section s-paragraph")!;
    const pendingRect = summary.getBoundingClientRect();
    // Conferma rapida: lo stato salvato resta a vista, senza lampo di "Verifica in corso…".
    expect(status.textContent).toContain(texts("it").home.badgeActive);
    await act(async () => resolve(data));
    await expect.poll(() => status.textContent).toContain(texts("it").home.badgeActive);
    expect(view.container.textContent).not.toContain(texts("it").home.verifying);
    expect(summary.getBoundingClientRect().height).toBe(pendingRect.height);
    expect(summary.getBoundingClientRect().top).toBe(pendingRect.top);
    expectNativeCards(view.container);
    const rulesGrid = view.container.querySelector("s-query-container > s-grid")!;
    const gridSurface = rulesGrid.shadowRoot!.querySelector<HTMLElement>(".grid")!;
    expect(getComputedStyle(gridSurface).gridTemplateColumns.split(" ")).toHaveLength(
      gridSurface.getBoundingClientRect().width > 400 ? 2 : 1,
    );
    // T5, P2-T4: anche la PEC obbligatoria per aziende è un badge neutro, senza troncamenti.
    const pecBadge = [...view.container.querySelectorAll("s-badge")].find(
      (badge) => badge.textContent === texts("it").home.pecRequiredForCompanies,
    );
    expect(pecBadge?.getAttribute("tone")).toBe("neutral");
    for (const badge of view.container.querySelectorAll("s-badge")) {
      for (const element of badge.shadowRoot!.querySelectorAll<HTMLElement>("*")) {
        if (element.textContent === badge.textContent && element.clientWidth > 0) {
          expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
        }
      }
    }
    expect(
      view.container.querySelector(`s-section[heading="${texts("it").plan.includedHeading}"]`),
    ).not.toBeNull();
    const cards = view.container.querySelectorAll<HTMLElement>('s-stack[slot="aside"] > s-section');
    expect(cards).toHaveLength(3);
    const cardRects = Array.from(cards, (card) =>
      Array.from(card.shadowRoot!.querySelectorAll<HTMLElement>("*"))
        .find(
          (surface) =>
            surface.getBoundingClientRect().width > 100 &&
            getComputedStyle(surface).backgroundColor === "rgb(255, 255, 255)",
        )!
        .getBoundingClientRect(),
    );
    for (let index = 1; index < cards.length; index++) {
      const gap = cardRects[index].top - cardRects[index - 1].bottom;
      expect(gap).toBeGreaterThanOrEqual(16);
    }
    await captureSurface(
      view.container,
      `__screenshots__/visual/home-${server.browser}-${width}.png`,
    );
    router.loaderData = confirmedHome(data, Promise.reject(new Error("timeout")));
    await view.rerender(<HomePage />);
    await expect
      .poll(() => view.container.textContent)
      .toContain(texts("it").home.verificationUnavailable);
    expect(view.container.querySelector("s-banner")).toBeNull();
    await view.unmount();
  }
});

// D-199: CLS misurato da Chromium mentre la conferma Shopify sostituisce lo stato salvato in D1.
// WebKit non espone `layout-shift`: lì non c'è nulla da misurare.
const homeShiftBase = {
  ...homeData,
  onboarding: "completed",
  validationEnabled: true,
  rules: { taxCode: "required_validated", pec: "optional_validated" },
  entitlement: { kind: "trial", validThrough: "2026-11-10" },
  trialStatus: "active",
  trialEndsAt: "2026-11-10",
  firstChargeAt: "2026-11-10",
  remaining: 12,
} as const;

test.skipIf(!PerformanceObserver.supportedEntryTypes?.includes("layout-shift")).each([
  ["errore risolto dalla conferma", { errorCode: "billing_read_failed" }, {}],
  ["errore rilevato dalla conferma", {}, { errorCode: "billing_read_failed" }],
  ["check-in idoneo solo dopo la conferma", {}, { showMerchantCheckIn: true }],
  ["conferma fallita", {}, null],
] as const)("Polaris reale: la conferma non sposta la Home (%s)", async (_, stored, confirmed) => {
  // Misura CLS con le transizioni CSS reali abilitate, non spente.
  disableMotionStyle?.remove();
  try {
    for (const width of [1280, 390]) {
      await page.viewport(width, 844);
      let settle!: () => void;
      const confirmation = new Promise<object>((resolve, reject) => {
        settle = () =>
          confirmed ? resolve({ ...homeShiftBase, ...confirmed }) : reject(new Error("timeout"));
      });
      confirmation.catch(() => undefined);
      router.loaderData = {
        home: { ...homeShiftBase, ...stored },
        confirmed: confirmation,
      };
      const view = await mount(
        <>
          <HomePage />
          <SupportChat locale="it" />
        </>,
      );
      // Le due attese delimitano la misura: nessun evento segnala che non ci saranno spostamenti.
      await new Promise((resolve) => setTimeout(resolve, 200));
      let shift = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          shift += (entry as unknown as { value: number }).value;
        }
      });
      observer.observe({ type: "layout-shift" });
      await act(async () => settle());
      await new Promise((resolve) => setTimeout(resolve, 600));
      for (const entry of observer.takeRecords()) {
        shift += (entry as unknown as { value: number }).value;
      }
      observer.disconnect();
      expect(shift, `${width} px`).toBeLessThan(0.01);
      await view.unmount();
    }
  } finally {
    if (disableMotionStyle) document.head.appendChild(disableMotionStyle);
  }
});

test("Polaris reale: l'avviso risolto si chiude e libera il suo spazio", async () => {
  await page.viewport(1280, 844);
  router.loaderData = confirmedHome(
    { ...homeShiftBase, errorCode: "billing_read_failed" },
    Promise.resolve(homeShiftBase),
  );
  const view = await mount(<HomePage />);
  await expect.poll(() => view.container.querySelector('s-banner[tone="success"]')).not.toBeNull();
  const banner = view.container.querySelector<HTMLElement>('s-banner[tone="success"]')!;
  const close = banner
    .shadowRoot!.querySelector(".dismiss s-button")!
    .shadowRoot!.querySelector<HTMLElement>("button")!;
  await act(async () => close.click());
  await expect.poll(() => view.container.querySelector(".cf-keep-height")).toBeNull();
  await view.unmount();
});

// Solo il componente reale emette la chiusura del banner: negli host di prova l'evento non esiste.
test("Polaris reale: la X del banner chiude il check-in", async () => {
  await page.viewport(1280, 844);
  const onDismiss = vi.fn();
  const view = await mount(
    <MerchantCheckIn
      data={homeShiftBase as never}
      busy={false}
      pendingIntent={null}
      onDismiss={onDismiss}
    />,
  );
  const banner = view.container.querySelector<HTMLElement>("s-banner")!;
  await expect.poll(() => banner.shadowRoot?.querySelector(".dismiss s-button")).not.toBeNull();
  const close = banner
    .shadowRoot!.querySelector(".dismiss s-button")!
    .shadowRoot!.querySelector<HTMLElement>("button")!;
  await act(async () => close.click());
  expect(onDismiss).toHaveBeenCalledOnce();
  await view.unmount();
});

test.each([
  ["it", 1280],
  ["it", 390],
  ["en", 1280],
  ["en", 390],
] as const)(
  "Polaris reale: gruppo 2, %s a %i px",
  async (locale, width) => {
    document.documentElement.lang = locale;
    const copy = texts(locale);
    await page.viewport(width, 844);
    const data = {
      ...homeData,
      locale,
      validationEnabled: true,
      onboarding: "completed",
      entitlement: { kind: "trial", validThrough: "2026-10-16" },
      trialStatus: "active",
      trialEndsAt: "2026-10-16",
      firstChargeAt: "2026-10-17",
      remaining: 13,
    };
    router.loaderData = confirmedHome(data);
    const home = await mount(<HomePage />);
    // Decisione del 4 ottobre: il banner della prova sta subito dopo la card della validazione,
    // con l'azione nello slot nativo del banner.
    await expect
      .poll(() =>
        home.container
          .querySelector('s-banner s-button[slot="secondary-actions"]')
          ?.hasAttribute("disabled"),
      )
      .toBe(false);
    const banner = home.container.querySelector("s-banner")!;
    expect(banner.closest("s-section")).toBeNull();
    const validation = home.container.querySelector("s-section")!;
    expect(surfaceRect(banner).top).toBeGreaterThan(surfaceRect(validation).bottom);
    expect(banner.textContent).not.toMatch(/conservi i giorni di prova|keep your remaining trial/);
    const plans = home.container.querySelector("#plans")!;
    expect(sectionHeadingTop(plans.querySelector("s-section")!)).toBeGreaterThan(
      surfaceRect(banner).bottom,
    );
    // H-1: la data della prova la dice solo il banner.
    expect(plans.textContent).toContain(copy.plan.chooseBodyAfterTrial);
    expect(home.container.textContent!.split(formatDate("2026-10-16", locale))).toHaveLength(2);
    expect(home.container.textContent).not.toContain(formatDate("2026-10-17", locale));
    // H-2: da attiva il primario è il primo bottone e la disattivazione è terziaria critica.
    const [edit, deactivate] = [...validation.querySelectorAll("s-button")];
    expect(edit.textContent).toBe(copy.home.editRules);
    expect(edit.getAttribute("variant")).toBe("primary");
    expect(deactivate.textContent).toBe(copy.home.deactivate);
    expect(deactivate.getAttribute("variant")).toBe("tertiary");
    expect(deactivate.getAttribute("tone")).toBe("critical");
    expect(plans.textContent).toContain(copy.plan.oneTimeChargeTrial);
    const [monthly, annual] = [...plans.querySelectorAll(".plan-recurring-option")];
    const monthlyAction = surfaceRect(monthly.querySelector("s-button")!);
    const annualAction = surfaceRect(annual.querySelector("s-button")!);
    if (width === 1280) {
      expect(annualAction.left).toBeGreaterThan(monthlyAction.right);
      expect(annualAction.top).toBeCloseTo(monthlyAction.top, 0);
    } else {
      expect(annualAction.left).toBeCloseTo(monthlyAction.left, 0);
      expect(annualAction.top).toBeGreaterThan(monthlyAction.bottom);
    }
    const prices = [...plans.querySelectorAll('s-heading[accessibilityRole="presentation"]')];
    expect(prices.map((price) => price.textContent)).toEqual(
      [data.plan.monthly, data.plan.annual, data.plan.one_time].map((price) =>
        formatMoney(price, locale),
      ),
    );
    for (const price of prices) {
      const number = surfaceRect(price);
      const period = surfaceRect(price.nextElementSibling!);
      expect(period.left).toBeGreaterThanOrEqual(number.right);
      expect(period.top).toBeLessThan(number.bottom);
      expect(period.right).toBeLessThanOrEqual(window.innerWidth);
    }
    await page.screenshot({
      path: `__screenshots__/visual/group2-home-top-${locale}-${server.browser}-${width}.png`,
    });
    await page.screenshot({
      element: plans,
      path: `__screenshots__/visual/group2-plans-${locale}-${server.browser}-${width}.png`,
    });
    window.scrollTo(0, 0);
    await captureSurface(
      home.container,
      `__screenshots__/visual/group2-home-${locale}-${server.browser}-${width}.png`,
    );
    await home.unmount();
    router.loaderData = confirmedHome({ ...data, plan: { ...data.plan, one_time: null } });
    const request = await mount(<HomePage />);
    const offer = page.getByRole("link", { name: copy.plan.oneTimeRequest, exact: true }).element();
    const description = page.getByText(copy.plan.oneTimeRequestBody, { exact: true }).element();
    const offerRect = surfaceRect(offer);
    const descriptionRect = surfaceRect(description);
    if (width === 1280) {
      expect(offerRect.left - descriptionRect.right).toBeGreaterThan(0);
      expect(offerRect.left - descriptionRect.right).toBeLessThan(80);
      expect(offerRect.top).toBeLessThan(descriptionRect.bottom);
    } else {
      expect(offerRect.left).toBeCloseTo(descriptionRect.left, 0);
      expect(offerRect.top).toBeGreaterThan(descriptionRect.bottom);
    }
    await request.unmount();
    router.loaderData = {
      locale,
      shopDomain: "demo.myshopify.com",
      version: "fixture",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const guide = await mount(<Guide />);
    const headingRange = document.createRange();
    headingRange.selectNodeContents(
      page.getByRole("heading", { name: copy.guide.faqHeading, exact: true }).element(),
    );
    const heading = headingRange.getBoundingClientRect();
    const action = surfaceRect(
      guide.container.querySelector('#faq s-button[slot="secondary-actions"]')!,
    );
    expect(heading.right).toBeLessThanOrEqual(window.innerWidth);
    expect(action.right).toBeLessThanOrEqual(window.innerWidth);
    expect(action.left >= heading.right || action.top >= heading.bottom).toBe(true);
    await act(async () => {
      await page.getByRole("button", { name: copy.guide.expandAll, exact: true }).click();
    });
    expect(guide.container.querySelectorAll("details:not([open])")).toHaveLength(0);
    await act(async () => {
      await page.getByRole("button", { name: copy.guide.collapseAll, exact: true }).click();
    });
    await page.screenshot({
      path: `__screenshots__/visual/group2-guide-top-${locale}-${server.browser}-${width}.png`,
    });
    await captureSurface(
      guide.container,
      `__screenshots__/visual/group2-guide-${locale}-${server.browser}-${width}.png`,
    );
    await guide.unmount();
    for (const manual of [false, true]) {
      router.loaderData = {
        locale,
        duplicateError: null,
        configHash: "fixture",
        rules: manual ? { taxCode: "required_validated", pec: "unmanaged" } : DEFAULT_CONFIG.rules,
        messages: DEFAULT_CONFIG.messages,
        enabled: false,
        entitled: true,
        labelScopesGranted: true,
        labelState: {
          mode: manual ? "guided" : "off",
          managementEpoch: null,
          enabledAt: null,
          lastSyncAt: null,
          lastErrorCode: null,
          decision: "pending",
          acceptedRevision: null,
          reviewedAt: null,
          address2Classification: "expected",
          address2HasMarketOverride: false,
          address2ExternalChangeAt: null,
          address2Decision: "pending",
          address2ReviewedAt: null,
          address2FormMode: null,
        },
        labelSnapshot: {
          revision: "fixture",
          locales: [
            { locale: "it", family: "it", name: "Italiano", primary: true, published: true },
          ],
          markets: [],
          issues: [],
          address2: { classification: "expected", hasMarketOverride: false },
          slots: [labelSlot({ name: "taxCode", capability: "guided" })],
        },
        guidedConfirmations: [],
        labelLoadError: null,
        checkoutSettingsUrl: "https://admin.shopify.com/store/demo/settings/checkout",
        storefrontUrl: "https://demo.myshopify.com",
      };
      const rules = await mount(<CheckoutRules />);
      const labels = rules.container.querySelector<HTMLElement>("#checkout-native-labels")!;
      const badge = labels.querySelector("summary s-badge")!;
      expect(badge.textContent).toBe(
        manual ? copy.rules.labels.statusManualRequired : copy.rules.labels.statusChoiceRequired,
      );
      expect(badge.getAttribute("tone")).toBe("warning");
      for (const element of badge.shadowRoot!.querySelectorAll<HTMLElement>("*")) {
        if (element.clientWidth > 0)
          expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
      }
      await page.screenshot({
        element: labels,
        path: `__screenshots__/visual/group2-labels-${manual ? "manual" : "choice"}-${locale}-${server.browser}-${width}.png`,
      });
      await captureSurface(
        rules.container,
        `__screenshots__/visual/group2-rules-${manual ? "manual" : "choice"}-${locale}-${server.browser}-${width}.png`,
      );
      await rules.unmount();
    }
  },
  30000,
);

test("Polaris reale: FAQ con focus visibile e accessi rapidi", async () => {
  await page.viewport(390, 844);
  router.loaderData = {
    locale: "it",
    shopDomain: "demo.myshopify.com",
    version: "1.15.11",
    diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
    diagnostics: {},
  };
  const view = await mount(<Guide />);
  expectNativeCards(view.container);
  const asideCards = view.container.querySelectorAll('s-stack[slot="aside"] > s-section');
  expect(asideCards[0].getAttribute("heading")).toBe(texts("it").support.heading);
  const summary = view.container.querySelector<HTMLElement>(".guide-faq__entry summary")!;
  // V2-T2: intestazione di sezione nativa, come Home, Regole e Messaggi.
  expect(view.container.querySelector("#faq")!.getAttribute("heading")).toBe(
    texts("it").guide.faqHeading,
  );
  expect(
    page.getByRole("heading", { name: texts("it").guide.faqHeading, exact: true }).elements(),
  ).toHaveLength(1);
  const toggle = surfaceRect(view.container.querySelector("#faq s-button")!);
  expect(toggle.right).toBeLessThanOrEqual(window.innerWidth);
  expect(view.container.querySelector("#faq s-button")!.getAttribute("slot")).toBe(
    "secondary-actions",
  );
  expect(
    Number(getComputedStyle(summary.querySelector(".guide-faq__question")!).fontWeight),
  ).toBeGreaterThanOrEqual(600);
  expect(summary.getBoundingClientRect().left).toBe(
    view.container.querySelector(".guide-faq__entries")!.getBoundingClientRect().left,
  );
  const answer = view.container.querySelector<HTMLElement>(".guide-faq__answer")!;
  expect(getComputedStyle(answer).maxInlineSize).toBe("none");
  expect(answer.querySelector('s-paragraph[color="subdued"]')).not.toBeNull();
  // G-B7: lo sfondo di hover non sporge oltre le linee divisorie.
  for (const entry of view.container.querySelectorAll<HTMLElement>(".guide-faq__entry")) {
    const box = entry.getBoundingClientRect();
    const target = entry.querySelector("summary")!.getBoundingClientRect();
    expect(target.left).toBeGreaterThanOrEqual(box.left);
    expect(target.right).toBeLessThanOrEqual(box.right);
  }
  // G-B6: sulle domande su più righe la seconda riga parte sotto la prima.
  await page.viewport(320, 844);
  const wrapped = [...view.container.querySelectorAll(".guide-faq__question")]
    .map((question) => {
      const range = document.createRange();
      range.selectNodeContents(question);
      return [...range.getClientRects()];
    })
    .find((lines) => new Set(lines.map((line) => Math.round(line.top))).size > 1)!;
  expect(wrapped).toBeDefined();
  expect(new Set(wrapped.map((line) => Math.round(line.left))).size).toBe(1);
  await page.viewport(390, 844);
  // P2-T9: chevron Polaris condiviso al posto del triangolo nativo del browser.
  expect(getComputedStyle(summary).listStyleType).toBe("none");
  expect(summary.querySelector('s-icon[type="chevron-down"]')).not.toBeNull();
  await captureSurface(
    view.container,
    `__screenshots__/visual/guide-top-${server.browser}-390.png`,
  );
  await page.viewport(1280, 844);
  await page.getByRole("button", { name: texts("it").guide.expandAll, exact: true }).click();
  expect(answer.getBoundingClientRect().width).toBe(summary.getBoundingClientRect().width);
  await captureSurface(
    view.container,
    `__screenshots__/visual/guide-top-${server.browser}-1280.png`,
  );
  await page.viewport(390, 844);
  summary.focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(summary.matches(":focus-visible")).toBe(true);
  expect(getComputedStyle(summary).outlineStyle).not.toBe("none");
  expect(parseFloat(getComputedStyle(summary).outlineWidth)).toBeGreaterThan(0);
  expect(view.container.querySelector("#support")).not.toBeNull();
  const support = view.container.querySelector<HTMLElement>("#support")!;
  expect(support.getBoundingClientRect().height).toBeGreaterThan(100);
  expect(support.querySelector('s-link[href="#validation-diagnosis"]')?.textContent).toBe(
    texts("it").guide.diagnosis.heading,
  );
  expect(support.querySelector('s-button[variant="primary"]')).toBeNull();
  const divider = surfaceRect(support.querySelector("s-divider")!);
  const diagnosisLink = surfaceRect(support.querySelector('s-link[href="#validation-diagnosis"]')!);
  const nextSection = support.closest("s-section")!.nextElementSibling!;
  const section = nextSection.shadowRoot!.querySelector("section")!;
  const before = getComputedStyle(section, "::before");
  const lowerDividerTop = section.getBoundingClientRect().top + parseFloat(before.top);
  expect(
    Math.abs(diagnosisLink.top - divider.bottom - (lowerDividerTop - diagnosisLink.bottom)),
  ).toBeLessThanOrEqual(1);
  // L'Admin embedded può coprire il bordo superiore: il salto deve lasciare visibile il titolo.
  const header = document.createElement("div");
  header.style.cssText = "position:fixed;inset:0 0 auto;height:80px;z-index:1000;background:white";
  document.body.appendChild(header);
  await page
    .getByRole("link", {
      name: texts("it").guide.diagnosis.heading,
      exact: true,
    })
    .click();
  // G-B2: dopo il salto il titolo della sezione è in vista e la sezione ha il focus.
  const diagnosis = view.container.querySelector<HTMLElement>("#validation-diagnosis")!;
  expect(document.activeElement).toBe(diagnosis);
  // P2-T3: il titolo è quello nativo della sezione, fuori dalla card.
  const diagnosisSection = diagnosis.closest("s-section")!;
  expect(diagnosisSection.getAttribute("heading")).toBe(texts("it").guide.diagnosis.heading);
  await expect
    .poll(() => {
      const top = sectionHeadingTop(diagnosisSection);
      return top >= 80 && top < 800;
    })
    .toBe(true);
  header.remove();
  await page.screenshot({
    path: `__screenshots__/visual/guide-${server.browser}-390.png`,
  });
});

test("Polaris reale: assistenza compatta e disponibilità vicino agli editor su mobile", async () => {
  for (const locale of ["it", "en"] as const) {
    for (const width of [320, 390, 1280]) {
      await page.viewport(width, 844);
      router.loaderData = {
        locale,
        configHash: "fixture",
        messages: DEFAULT_CONFIG.messages,
        rules: { taxCode: "optional_validated", pec: "optional_validated" },
      };
      const view = await mount(
        <>
          <SupportChat locale={locale} />
          <div className="app-route-surface">
            <CustomerMessages />
          </div>
        </>,
      );
      const toggle = view.container.querySelector<HTMLElement>("#support-chat-toggle")!;
      expect(toggle.getAttribute("aria-label")).toBe(texts(locale).support.heading);
      // BFS 4.1.2: il riepilogo laterale resta raggiungibile a ogni larghezza.
      const aside = view.container.querySelector<HTMLElement>('s-stack[slot="aside"]')!;
      expect(getComputedStyle(aside).display).not.toBe("none");
      expect(aside.textContent).toContain(texts(locale).messages.taxCodeInvalid);
      // Gli elementi Polaris sono `display: contents`: si misura la colonna che li riceve.
      const asideColumn = aside.assignedSlot!.parentElement!.getBoundingClientRect();
      expect(asideColumn.height).toBeGreaterThan(0);
      expect(asideColumn.right).toBeLessThanOrEqual(width);
      if (width <= 600) {
        expect(toggle.getBoundingClientRect().width).toBe(48);
        expect(toggle.getBoundingClientRect().height).toBe(48);
        expect(
          getComputedStyle(toggle.querySelector<HTMLElement>(".support-chat__label")!).display,
        ).toBe("none");
        expect(getComputedStyle(toggle.querySelector<HTMLElement>("img")!).display).toBe("none");
      } else {
        expect(toggle.getBoundingClientRect().width).toBeGreaterThan(48);
        expect(
          getComputedStyle(toggle.querySelector<HTMLElement>(".support-chat__label")!).display,
        ).not.toBe("none");
      }
      // A ogni larghezza l'ultimo contenuto della pagina può salire sopra il pulsante flottante.
      window.scrollTo(0, document.documentElement.scrollHeight);
      const restore =
        view.container.querySelector('s-button[command-for^="restore-"]') ??
        [...view.container.querySelectorAll("s-button")].find(
          (button) => button.textContent === texts(locale).messages.reset,
        )!;
      await expect
        .poll(() => surfaceRect(restore).bottom)
        .toBeLessThanOrEqual(toggle.getBoundingClientRect().top);
      await captureSurface(
        view.container,
        `__screenshots__/visual/mobile-support-messages-${locale}-${server.browser}-${width}.png`,
      );
      await view.unmount();
    }
  }
});

test("l'ultimo contenuto di una pagina lunga sale sopra il pulsante Assistenza", async () => {
  for (const width of [390, 1280]) {
    await page.viewport(width, 844);
    const view = await mount(
      <>
        <SupportChat locale="it" />
        <div className="app-route-surface">
          <div style={{ blockSize: "2000px" }} />
          <p id="ultimo-contenuto">Fine pagina</p>
        </div>
      </>,
    );
    window.scrollTo(0, document.documentElement.scrollHeight);
    const toggle = view.container.querySelector<HTMLElement>("#support-chat-toggle")!;
    const last = view.container.querySelector<HTMLElement>("#ultimo-contenuto")!;
    await expect
      .poll(() => last.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(toggle.getBoundingClientRect().top);
    await view.unmount();
  }
});

test("Polaris reale: messaggi multiriga interamente visibili e anteprima vicina al campo", async () => {
  await page.viewport(390, 844);
  for (const locale of ["it", "en"] as const) {
    router.loaderData = {
      locale,
      configHash: "fixture",
      messages: DEFAULT_CONFIG.messages,
      rules: { taxCode: "required_validated", pec: "required_validated" },
    };
    const view = await mount(<CustomerMessages />);
    const copy = texts(locale).messages;
    const textbox = page.getByRole("textbox", { name: copy.pecInvalid, exact: true });
    const input = textbox.element() as HTMLTextAreaElement;
    const host = view.container.querySelector(`s-text-area[name="${locale}.pecInvalid"]`)!;
    const local = host.parentElement!.querySelector<HTMLElement>(
      ".customer-messages-preview__local",
    )!;
    const value = "Riga di prova\n".repeat(12);
    await act(async () => {
      await textbox.fill(value);
    });
    await expect.poll(() => input.clientHeight >= input.scrollHeight - 1).toBe(true);
    expect(local.querySelector<HTMLElement & { error: string }>("s-text-field")!.error).toBe(value);
    // P2-T7: la nota su posizione e aspetto non si ripete accanto a ogni campo.
    expect(local.textContent).not.toContain(copy.previewHint);
    expect(local.querySelector("s-icon, s-heading")).toBeNull();
    expect(getComputedStyle(local).display).toBe("block");
    const mainPreview = view.container.querySelector<HTMLElement>(".customer-messages-preview")!;
    expect(getComputedStyle(mainPreview).display).toBe("none");
    await act(async () => {
      await textbox.fill("W".repeat(200));
    });
    await expect.poll(() => input.clientHeight >= input.scrollHeight - 1).toBe(true);
    await page.viewport(320, 844);
    await expect.poll(() => input.clientHeight >= input.scrollHeight - 1).toBe(true);
    await act(async () => {
      await textbox.fill("Testo breve");
    });
    await expect.poll(() => input.rows).toBe(2);
    // Dove il browser lo supporta, l'altezza segue il testo senza misure a ogni battuta.
    if (CSS.supports("field-sizing", "content")) {
      expect(getComputedStyle(input).getPropertyValue("field-sizing")).toBe("content");
    }
    await textbox.click();
    // L'anteprima si legge senza risalire al riquadro iniziale: segue il campo e ci sta
    // insieme a lui nella finestra. La misura è relativa al campo perché lo scroll del
    // click non è stabile: WebKit su Linux lascia talvolta il campo sul bordo inferiore.
    const field = input.getBoundingClientRect();
    const preview = local.getBoundingClientRect();
    expect(preview.top).toBeGreaterThan(field.bottom);
    expect(preview.bottom - field.top).toBeLessThan(window.innerHeight);
    input.scrollIntoView({ block: "center" });
    await page.screenshot({
      path: `__screenshots__/visual/messages-local-${locale}-${server.browser}-320.png`,
    });
    await page.viewport(1280, 844);
    await expect.poll(() => getComputedStyle(local).display).toBe("none");
    expect(getComputedStyle(mainPreview).display).not.toBe("none");
    await view.unmount();
    await page.viewport(390, 844);
  }
});

test("Polaris reale: anteprima Messaggi visibile prima dei campi e riepilogo senza tagli", async () => {
  for (const width of [1280, 390, 320]) {
    await page.viewport(width, 844);
    router.loaderData = {
      locale: "it",
      configHash: "fixture",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const messages = await mount(<CustomerMessages />);
    expectNativeCards(messages.container);
    const preview = messages.container.querySelector<HTMLElement>(".customer-messages-preview")!;
    expect(preview.querySelector("summary")).toBeNull();
    expect(preview.textContent?.match(/Esempio del messaggio/g)).toHaveLength(1);
    expect(preview.querySelector('s-icon[type="alert-circle"]')).toBeNull();
    expect(preview.querySelector('s-icon[type="info"]')).toBeNull();
    const field = page
      .getByRole("textbox", {
        name: texts("it").messages.taxCodeRequired,
        exact: true,
      })
      .element();
    expect(field.getBoundingClientRect().height).toBeGreaterThan(20);
    expect(getComputedStyle(preview).display).toBe(width === 1280 ? "block" : "none");
    if (width === 1280) {
      expect(preview.getBoundingClientRect().top).toBeLessThan(field.getBoundingClientRect().top);
      expect(preview.getBoundingClientRect().top).toBeLessThan(500);
    }
    const it = texts("it").messages;
    // M1: la card dei campi ha un titolo.
    expect(
      messages.container.querySelector(`s-section[heading="${it.editorHeading}"]`),
    ).not.toBeNull();
    // M2: l'anteprima spiega come sceglie il messaggio; su desktop i campi stanno in due colonne.
    expect(messages.container.textContent?.split(it.previewHint)).toHaveLength(2);
    expect(preview.querySelector("s-badge")).toBeNull();
    const title = preview.querySelector('s-icon[type="view"]')!.parentElement!;
    if (width === 1280) {
      const titleIcon = surfaceRect(title.querySelector("s-icon")!);
      const titleText = surfaceRect(title.querySelector("s-text")!);
      expect(titleText.left).toBeGreaterThanOrEqual(titleIcon.right);
      expect(Math.abs(titleText.top - titleIcon.top)).toBeLessThan(6);
    }
    const fieldTop = (name: string) =>
      page.getByRole("textbox", { name, exact: true }).element().getBoundingClientRect();
    if (width === 1280) {
      expect(fieldTop(it.pecRequired).top).toBe(fieldTop(it.taxCodeRequired).top);
      expect(fieldTop(it.pecRequired).left).toBeGreaterThan(fieldTop(it.taxCodeRequired).right);
    } else {
      expect(fieldTop(it.pecRequired).top).toBeGreaterThan(fieldTop(it.taxCodeInvalid).bottom);
    }
    // La disponibilità si legge solo nel riepilogo laterale.
    expect(preview.textContent).not.toContain(it.noneExpected);
    // M6: nessun badge di lingua nell'anteprima.
    expect(preview.textContent).not.toContain(it.italian);
    // M4: il contatore è sempre visibile, quindi il focus non sposta i campi sotto.
    const below = fieldTop(it.taxCodeInvalid).top + window.scrollY;
    expect(
      messages.container
        .querySelector('s-text-area[name="it.pecInvalid"]')!
        .getAttribute("details"),
    ).toBe(it.counter(DEFAULT_CONFIG.messages.it.pecInvalid.length));
    await page.getByRole("textbox", { name: it.taxCodeRequired, exact: true }).click();
    // WebKit arrotonda il bordo di focus Polaris a mezzo pixel; il difetto era di circa 20 px.
    expect(Math.abs(fieldTop(it.taxCodeInvalid).top + window.scrollY - below)).toBeLessThan(1);
    // Con entrambi i campi non gestiti il riepilogo indica che non sono previsti messaggi.
    const aside = messages.container.querySelector('s-stack[slot="aside"]')!;
    expect(aside.querySelectorAll("s-badge")).toHaveLength(0);
    expect(aside.querySelectorAll("s-list-item")).toHaveLength(0);
    expect(aside.textContent).toContain(it.noneExpected);
    // M8: nella conferma la lingua è un nome comune, minuscolo.
    expect(
      messages.container.querySelector("s-modal#restore-en s-paragraph")!.textContent,
    ).toContain("messaggi in inglese");
    await captureSurface(
      messages.container,
      `__screenshots__/visual/messages-${server.browser}-${width}.png`,
    );
    await act(async () => {
      await page
        .getByRole("combobox", { name: texts("it").messages.languageSelector })
        .selectOptions("en");
    });
    expect(
      messages.container.querySelector<HTMLElement & { error: string }>(
        '.customer-messages-preview__error[lang="en"] s-text-field',
      )?.error,
    ).toBe(DEFAULT_CONFIG.messages.en.taxCodeRequired);
    expect(
      messages.container.querySelector('s-banner[tone="critical"], [role="alert"]'),
    ).toBeNull();
    await messages.unmount();
    router.loaderData = {
      ...onboardingData,
      step: 4,
      completed: true,
      enabled: true,
      entitled: true,
      entitlementKind: "one_time",
      labelState: {
        ...onboardingData.labelState,
        address2Classification: "expected",
      },
    };
    const onboarding = await mount(<Onboarding />);
    expectNativeCards(onboarding.container);
    if (width === 1280) {
      const label = onboarding.container
        .querySelector(".cf-status-list__label")!
        .getBoundingClientRect();
      const value = onboarding.container
        .querySelector(".cf-status-list__value")!
        .getBoundingClientRect();
      expect(value.left).toBeGreaterThan(label.right);
      expect(
        Math.abs((value.top + value.bottom) / 2 - (label.top + label.bottom) / 2),
      ).toBeLessThan(1);
    }
    for (const value of onboarding.container.querySelectorAll<HTMLElement>(
      ".cf-status-list__value",
    )) {
      expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth);
      expect(value.querySelector('s-badge[tone="neutral"]')).not.toBeNull();
    }
    expect(onboarding.container.textContent).not.toContain("puoi attivare");
    expect(onboarding.container.textContent).toContain(
      texts("it").rules.labels.addressStatus.expected,
    );
    await captureSurface(
      onboarding.container,
      `__screenshots__/visual/onboarding-${server.browser}-${width}.png`,
    );
    await onboarding.unmount();
  }
});

test("Polaris reale: Regole con superfici native desktop e mobile", async () => {
  for (const width of [1280, 390, 320]) {
    await page.viewport(width, 844);
    router.loaderData = {
      locale: "it",
      duplicateError: null,
      configHash: "fixture",
      rules: DEFAULT_CONFIG.rules,
      messages: DEFAULT_CONFIG.messages,
      enabled: true,
      entitled: true,
      labelScopesGranted: true,
      labelState: {
        ...onboardingData.labelState,
        mode: "partial" satisfies CheckoutLabelsMode,
        lastSyncAt: "2026-10-01T06:00:00Z",
      },
      labelSnapshot: null,
      guidedConfirmations: [],
      labelLoadError: null,
      checkoutSettingsUrl: "https://admin.shopify.com/store/demo/settings/checkout",
      storefrontUrl: "https://demo.myshopify.com",
    };
    const view = await mount(<CheckoutRules />);
    expectNativeCards(view.container);
    const ruleCards = view.container.querySelectorAll(".rules-layout__fields > s-section");
    expect(ruleCards).toHaveLength(2);
    expect(ruleCards[0].querySelector('s-choice-list[name="taxCode"]')).not.toBeNull();
    expect(ruleCards[1].querySelector('s-choice-list[name="pec"]')).not.toBeNull();
    // R-B6: modalità, ultima lettura e conteggi sono righe nel pannello, non un pannello annidato.
    const technical = view.container.querySelector<HTMLElement>(".checkout-labels-technical")!;
    (technical.closest("details") as HTMLDetailsElement).open = true;
    expect(technical.closest("details")?.parentElement?.closest("details")).toBeNull();
    expect(technical.textContent).toContain(texts("it").rules.labels.modeValues.partial);
    const rows = [...technical.querySelectorAll(".cf-status-list__label")];
    expect(rows).toHaveLength(3);
    const rowRects = rows.map(surfaceRect);
    for (let index = 1; index < rows.length; index++) {
      expect(rowRects[index].top - rowRects[index - 1].bottom).toBeGreaterThanOrEqual(4);
    }
    // R-B9: le card delle regole e "Etichette del checkout" hanno lo stesso spazio sopra il primo campo.
    const firstFieldOffset = (section: ShadowHost, field: ShadowHost) =>
      surfaceRect(field).top - surfaceRect(section).top;
    const labelsSection = view.container.querySelector(".rules-layout__labels s-section")!;
    const ruleOffset = firstFieldOffset(ruleCards[0], ruleCards[0].querySelector("s-choice-list")!);
    expect(firstFieldOffset(ruleCards[1], ruleCards[1].querySelector("s-choice-list")!)).toBe(
      ruleOffset,
    );
    expect(firstFieldOffset(labelsSection, labelsSection.querySelector("s-select")!)).toBe(
      ruleOffset,
    );
    expect(view.container.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
    await captureSurface(
      view.container,
      `__screenshots__/visual/rules-${server.browser}-${width}.png`,
    );
    await view.unmount();
  }
});

// Ogni combinazione mantiene il proprio budget anche con coverage e comandi browser Vitest 5.
test.each([
  ["it", 1280],
  ["it", 390],
  ["it", 320],
  ["en", 1280],
  ["en", 390],
  ["en", 320],
] as const)(
  "Polaris reale: gruppo 1, etichette e messaggi, %s a %i px",
  async (locale, width) => {
    await page.viewport(width, 844);
    const rules = { taxCode: "required_validated", pec: "required_when_company" } as const;
    router.loaderData = {
      ...onboardingData,
      locale,
      rules,
      configHash: "fixture",
      duplicateError: null,
      labelScopesGranted: true,
      labelLoadError: null,
      guidedConfirmations: [],
      labelState: {
        ...onboardingData.labelState,
        mode: "guided",
        decision: "pending",
        address2FormMode: "optional",
        address2Decision: "pending",
      },
      labelSnapshot: {
        revision: "fixture",
        locales: [{ locale, primary: true, published: true }],
        markets: [
          {
            id: "gid://shopify/Market/1",
            name: "Italy",
            defaultLocale: locale,
            locales: [locale],
            resolution: "ambiguous",
          },
        ],
        issues: [],
        address2: { classification: "expected", hasMarketOverride: false },
        slots: [
          labelSlot({
            name: "taxCode",
            key: "shopify.checkout.localized_fields.additional_information.tax_credential_it",
            locale,
            family: locale,
            currentValue: "Codice fiscale (opzionale)",
          }),
          labelSlot({
            name: "pec",
            key: "shopify.checkout.localized_fields.additional_information.tax_email_it",
            locale,
            family: locale,
            currentValue: "PEC (opzionale)",
          }),
          labelSlot({ locale, family: locale, currentValue: "Interno" }),
        ],
      },
      checkoutSettingsUrl: "https://admin.shopify.com/store/demo/settings/checkout",
      storefrontUrl: "https://demo.myshopify.com",
    };
    const labels = await mount(<CheckoutRules />);
    for (const disclosure of labels.container.querySelectorAll<HTMLDetailsElement>(
      ".rules-layout__labels details",
    ))
      disclosure.open = true;
    for (const badge of labels.container.querySelectorAll(".checkout-labels-title s-badge")) {
      for (const element of badge.shadowRoot!.querySelectorAll<HTMLElement>("*")) {
        if (element.textContent === badge.textContent && element.clientWidth > 0) {
          expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
        }
      }
    }
    // BFS 4.1.2 (review del 16 novembre): titolo, badge e riepilogo di ogni pannello restano
    // dentro il pannello anche a 320px, con il badge e il riepilogo più lunghi del campo Interno.
    const labelTexts = texts(locale).rules.labels;
    const address = labels.container.querySelector(".checkout-labels-title")!;
    address.querySelector("s-badge")!.textContent = labelTexts.addressStatus.expected;
    address.parentElement!.querySelector("s-paragraph")!.textContent =
      labelTexts.addressSummary.expected;
    await new Promise(requestAnimationFrame);
    for (const disclosure of labels.container.querySelectorAll<HTMLElement>(
      ".checkout-labels-disclosure",
    )) {
      const limit = disclosure.getBoundingClientRect().right;
      for (const element of disclosure.querySelectorAll(
        ".cf-disclosure__summary s-badge, .cf-disclosure__summary s-paragraph",
      )) {
        expect(surfaceRect(element).right).toBeLessThanOrEqual(limit + 1);
      }
    }
    expect(labels.container.querySelector(".checkout-label-context")).not.toBeNull();
    for (const context of labels.container.querySelectorAll<HTMLElement>(
      ".checkout-label-context",
    )) {
      expect(context.scrollWidth).toBeLessThanOrEqual(context.clientWidth + 1);
      const limit = context.getBoundingClientRect().right;
      for (const element of context.querySelectorAll("s-text, s-badge, s-button")) {
        if (element.closest("s-modal")) continue;
        expect(surfaceRect(element).right).toBeLessThanOrEqual(limit + 1);
      }
    }
    expect(labels.container.scrollWidth).toBeLessThanOrEqual(width);
    await captureSurface(
      labels.container,
      `__screenshots__/visual/gruppo1-labels-${locale}-${server.browser}-${width}.png`,
    );
    const labelCopy = texts(locale).rules.labels;
    expect(labels.container.querySelectorAll(".checkout-label-context s-badge")).toHaveLength(0);
    await page.getByRole("button", { name: labelCopy.manualOpen, exact: true }).click();
    const manualDialog = page.getByRole("dialog", { name: labelCopy.manualHeading });
    await expect.element(manualDialog).toBeVisible();
    const closeManual = labels.container.querySelector(
      's-modal[id^="manual-labels-"] s-button[slot="secondary-actions"]',
    )!;
    await userEvent.click(closeManual);
    await expect.poll(() => manualDialog.query()).toBeNull();
    await act(async () => {
      await page.getByRole("checkbox", { name: labelCopy.enableGuided, exact: true }).click();
    });
    await expect.element(page.getByText(labelCopy.disableWarning, { exact: true })).toBeVisible();
    await labels.unmount();

    router.loaderData = {
      locale,
      configHash: "fixture",
      rules,
      messages: DEFAULT_CONFIG.messages,
    };
    const messages = await mount(<CustomerMessages />);
    expect(
      messages.container.querySelector('.customer-messages-preview s-icon[type="info"]'),
    ).toBeNull();
    const aside = messages.container.querySelector<HTMLElement>('s-stack[slot="aside"]')!;
    expect(getComputedStyle(aside).display).not.toBe("none");
    expect(messages.container.textContent).toContain(texts(locale).messages.previewHint);
    await captureSurface(
      messages.container,
      `__screenshots__/visual/gruppo1-messages-${locale}-${server.browser}-${width}.png`,
    );
    await messages.unmount();

    router.loaderData = { ...onboardingData, locale, rules, step: 3 };
    const onboarding = await mount(<Onboarding />);
    expect(onboarding.container.querySelectorAll(".customer-messages-preview__error")).toHaveLength(
      4,
    );
    expect(onboarding.container.textContent).toContain(texts(locale).messages.previewHint);
    expect(
      onboarding.container.querySelector('.onboarding-message s-icon[type="alert-circle"]'),
    ).toBeNull();
    await captureSurface(
      onboarding.container,
      `__screenshots__/visual/gruppo1-onboarding-${locale}-${server.browser}-${width}.png`,
    );
    await onboarding.unmount();

    router.loaderData = {
      locale,
      shopDomain: "demo.myshopify.com",
      version: "2.0.2",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const guide = await mount(<Guide />);
    for (const disclosure of guide.container.querySelectorAll<HTMLDetailsElement>(
      ".guide-faq__entry",
    ))
      disclosure.open = true;
    expect(guide.container.querySelector(".guide-faq__entries s-divider")).not.toBeNull();
    expect(guide.container.scrollWidth).toBeLessThanOrEqual(width);
    await captureSurface(
      guide.container,
      `__screenshots__/visual/gruppo1-guide-${locale}-${server.browser}-${width}.png`,
    );
    await guide.unmount();
  },
  30000,
);

test("Polaris reale: il banner di esito resta separato dalle card che seguono", async () => {
  await page.viewport(1280, 844);
  const view = await mount(
    <s-page heading="Regole">
      <RevealBanner tone="warning">{texts("it").rules.labelsSaved}</RevealBanner>
      <s-section heading="Card">
        <s-paragraph>Contenuto</s-paragraph>
      </s-section>
    </s-page>,
  );
  const banner = surfaceRect(view.container.querySelector("s-banner")!);
  const card = surfaceRect(view.container.querySelector("s-section")!);
  expect(card.top - banner.bottom).toBeGreaterThanOrEqual(16);
});

test("Polaris reale: simulatore stretto e focus tastiera leggibile", async () => {
  await page.viewport(320, 844);
  const view = await mount(
    <CheckoutSimulator
      locale="it"
      rules={DEFAULT_CONFIG.rules}
      messages={DEFAULT_CONFIG.messages}
    />,
  );
  const summaries = view.container.querySelectorAll("summary");
  const simulatorLanguage = view.container.querySelector("s-query-container > div")!;
  expect(simulatorLanguage.getAttribute("lang")).toBe("it");
  expect(summaries).toHaveLength(2);
  for (const summary of summaries) {
    expect(getComputedStyle(summary).cursor).toBe("pointer");
  }
  const advanced = Array.from(view.container.querySelectorAll<HTMLDetailsElement>("details")).find(
    (details) => details.querySelector('s-select[label="Lingua dell’anteprima"]'),
  )!;
  expect(advanced.open).toBe(false);
  expect(advanced.querySelector('s-select[label="Lingua dell’anteprima"]')).not.toBeNull();
  await page.elementLocator(advanced.querySelector("summary")!).click();
  await act(async () => {
    await page
      .getByRole("combobox", {
        name: texts("it").rules.simulator.previewLanguage,
      })
      .selectOptions("en");
  });
  expect(view.container.textContent).toContain(texts("en").rules.simulator.heading);
  expect(simulatorLanguage.getAttribute("lang")).toBe("en");
  for (const [label, expected] of [
    [texts("en").rules.simulator.deliveryCountry, "Italy"],
    [texts("en").rules.simulator.billingCountry, "Italy"],
    [texts("en").rules.simulator.checkoutStep, "Entering details"],
  ]) {
    const select = view.container
      .querySelector(`s-select[label="${label}"]`)!
      .shadowRoot!.querySelector("select")!;
    expect(select.selectedOptions[0].text).toBe(expected);
  }
  // R-B1: la riga scenario e "Continua" hanno gli stessi bordi dei campi sopra.
  const simulator = texts("en").rules.simulator;
  const delivery = surfaceRect(
    view.container.querySelector(`s-select[label="${simulator.deliveryCountry}"]`)!,
  );
  const billing = surfaceRect(
    view.container.querySelector(`s-select[label="${simulator.billingCountry}"]`)!,
  );
  const scenario = surfaceRect(
    view.container.querySelector(".checkout-simulator__scenario s-select")!,
  );
  expect(scenario.left).toBe(delivery.left);
  expect(
    surfaceRect(view.container.querySelector(".checkout-simulator__continue s-button")!).right,
  ).toBe(billing.right);
  // Decisione del 4 ottobre (sostituisce R-S1): l'esito sta in alto a destra
  // nell'intestazione, senza una riga propria.
  const button = view.container.querySelector<HTMLElement>(
    ".checkout-simulator__continue s-button",
  )!;
  // BFS 4.1.1: «Continua» è il primario Polaris, non un pulsante di marca.
  expect(button.tagName).toBe("S-BUTTON");
  expect(button.getAttribute("variant")).toBe("primary");
  const header = view.container.querySelector<HTMLElement>(".checkout-simulator__header")!;
  const outcome = surfaceRect(header.querySelector(".checkout-simulator__outcome s-badge")!);
  expect(header.querySelector("s-heading")!.textContent).toBe(simulator.heading);
  expect(Math.abs(outcome.right - header.getBoundingClientRect().right)).toBeLessThan(1);
  expect(outcome.bottom).toBeLessThan(surfaceRect(button).top);
  expect(view.container.textContent).not.toContain("Labels follow the rules");
  expect(view.container.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
  await captureSurface(
    view.container,
    `__screenshots__/visual/simulator-${server.browser}-320.png`,
  );
  await act(async () => {
    await page
      .getByRole("combobox", { name: texts("en").rules.simulator.previewLanguage })
      .selectOptions("it");
  });
  expect(simulatorLanguage.getAttribute("lang")).toBe("it");
  expect(view.container.textContent).toContain(texts("it").rules.simulator.heading);
});

test("Polaris reale: Continua completa uno scenario senza consegna e mette a fuoco il primo errore", async () => {
  await page.viewport(390, 360);
  const view = await mount(
    <CheckoutSimulator
      locale="it"
      rules={{ taxCode: "required_validated", pec: "required_validated" }}
      messages={DEFAULT_CONFIG.messages}
    />,
  );
  const simulator = texts("it").rules.simulator;
  const delivery = view.container.querySelector<HTMLElement & { value: string }>(
    `s-select[label="${simulator.deliveryCountry}"]`,
  )!;
  await page.getByRole("combobox", { name: simulator.deliveryCountry }).selectOptions("unknown");
  expect(delivery.value).toBe("unknown");
  expect(view.container.querySelector(".checkout-simulator__outcome")!.textContent).toBe(
    simulator.outcomes.editing,
  );
  const [taxCode] = view.container.querySelectorAll("s-text-field");
  const button = view.container.querySelector<HTMLElement>(
    ".checkout-simulator__continue s-button",
  )!;
  button.scrollIntoView({ block: "end" });
  await page.elementLocator(button).click();
  // R-S2: lo spostamento dovuto agli errori porta l'utente sul campo da correggere.
  await expect.poll(() => document.activeElement).toBe(taxCode);
  await expect
    .poll(() => {
      const field = surfaceRect(taxCode);
      return field.top >= 0 && field.bottom <= window.innerHeight;
    })
    .toBe(true);
  expect(view.container.querySelector(".checkout-simulator__outcome")!.textContent).toBe(
    simulator.outcomes.blocked,
  );
  expect(button.textContent).toBe(simulator.checkAgain);
});

test("Polaris reale: onboarding stretto, avanzamento visivo e passo 3 a blocchi", async () => {
  await page.viewport(1280, 844);
  const it = texts("it");
  router.loaderData = { ...onboardingData, step: 1 };
  const view = await mount(<Onboarding />);
  // O1: pagina stretta nativa, righe di testo più corte.
  const card = surfaceRect(view.container.querySelector("s-section")!);
  expect(card.right - card.left).toBeLessThan(800);
  // O5: barra di avanzamento oltre al testo "Passo 1 di 4".
  const progress = view.container.querySelector("s-progress")!;
  expect(progress.getAttribute("value")).toBe("1");
  expect(progress.getAttribute("max")).toBe("4");
  // O4, N-3: solo il marchio piccolo accanto all'introduzione, senza avatar né fondo.
  expect(view.container.querySelectorAll(".onboarding-step s-image")).toHaveLength(1);
  expect(view.container.querySelector("s-avatar")).toBeNull();
  const welcome = [...view.container.querySelectorAll(".onboarding-step s-paragraph")].find(
    (paragraph) => paragraph.textContent === it.onboarding.step1Body,
  )!;
  const mark = welcome.closest("s-grid")!.querySelector('s-image[src="/cf-ready-mark.svg"]')!;
  expect(mark).not.toBeNull();
  expect(surfaceRect(mark).right - surfaceRect(mark).left).toBeLessThanOrEqual(32);
  // Il titolo del passo resta quello nativo della sezione, senza un altro titolo interno.
  const stepSection = view.container.querySelector("s-section")!;
  expect(stepSection.getAttribute("heading")).toBe(it.onboarding.welcomeHeading);
  expect(view.container.querySelector(".onboarding-step s-heading")).toBeNull();
  const stepSurface = [...stepSection.shadowRoot!.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.getBoundingClientRect().width > 100 &&
      getComputedStyle(element).backgroundColor === "rgb(255, 255, 255)",
  )!;
  expect(sectionHeadingTop(stepSection)).toBeLessThan(stepSurface.getBoundingClientRect().top);
  expect(sectionHeadingTop(stepSection)).toBeLessThan(surfaceRect(welcome).top);
  await view.unmount();

  // O7: al passo 2 non resta la frase tecnica sui permessi.
  router.loaderData = { ...onboardingData, step: 2 };
  const step2 = await mount(<Onboarding />);
  expect(
    step2.container.querySelectorAll(".onboarding-step s-box, .onboarding-step s-checkbox"),
  ).toHaveLength(0);
  expect(step2.container.querySelectorAll(".onboarding-step s-choice-list")).toHaveLength(2);
  expect(step2.container.textContent).not.toContain("permessi per confrontare le etichette");
  // Il titolo di Codice Fiscale sta vicino alle sue opzioni, come nelle card di Regole.
  const taxHeading = [...step2.container.querySelectorAll(".onboarding-step s-heading")].find(
    (heading) => heading.textContent === it.rules.taxCodeLabel,
  )!;
  const choices = step2.container.querySelector(".onboarding-step s-choice-list")!;
  // Distanza dal titolo al primo radio, come nelle card di Regole (prima 16 px di griglia).
  const radio = [choices, ...choices.querySelectorAll("s-choice")]
    .flatMap((element) => [...(element.shadowRoot?.querySelectorAll("*") ?? [])])
    .map((element) => element.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0 && rect.width < 40)
    .toSorted((a, b) => a.top - b.top)[0];
  expect(radio.top - surfaceRect(taxHeading).bottom).toBeLessThanOrEqual(12);
  // P2-T8: il gruppo PEC è più distante dalle opzioni del Codice Fiscale che il titolo dalle sue.
  const pecHeading = [...step2.container.querySelectorAll(".onboarding-step s-heading")].find(
    (heading) => heading.textContent === it.rules.pecLabel,
  )!;
  const headingGap = surfaceRect(choices).top - surfaceRect(taxHeading).bottom;
  const groupGap = surfaceRect(pecHeading).top - surfaceRect(choices).bottom;
  expect(groupGap).toBeGreaterThanOrEqual(headingGap * 2);
  await step2.unmount();

  // O2, O3: ogni messaggio è un blocco con etichetta e anteprima, separato dagli altri.
  router.loaderData = {
    ...onboardingData,
    step: 3,
    rules: { taxCode: "required_validated", pec: "required_validated" },
  };
  const step3 = await mount(<Onboarding />);
  const blocks = [...step3.container.querySelectorAll<HTMLElement>(".onboarding-message")];
  expect(blocks).toHaveLength(4);
  for (const block of blocks) {
    expect(block.querySelector(".customer-messages-preview__error")).not.toBeNull();
  }
  const inside =
    blocks[0].querySelector(".customer-messages-preview__error")!.getBoundingClientRect().top -
    surfaceRect(blocks[0].querySelector('s-text[type="strong"]')!).bottom;
  const between = blocks[1].getBoundingClientRect().top - blocks[0].getBoundingClientRect().bottom;
  expect(between).toBeGreaterThan(inside);
  await step3.unmount();

  // EN2: a 1200 px il riepilogo inglese sta su una riga e i valori restano allineati.
  await page.viewport(1200, 844);
  router.loaderData = {
    ...onboardingData,
    locale: "en",
    step: 4,
    completed: true,
    enabled: true,
    entitled: true,
    entitlementKind: "one_time",
    rules: { taxCode: "required_validated", pec: "unmanaged" },
    taxCodeLabelReview: { status: "current" },
    labelState: { ...onboardingData.labelState, address2Classification: "expected" },
  };
  const step4 = await mount(<Onboarding />);
  const rows = [...step4.container.querySelectorAll<HTMLElement>(".cf-status-list__label")];
  expect(rows).toHaveLength(5);
  for (const label of rows) {
    const range = document.createRange();
    range.selectNodeContents(label);
    expect(new Set([...range.getClientRects()].map((line) => Math.round(line.top))).size).toBe(1);
  }
  const lefts = [...step4.container.querySelectorAll<HTMLElement>(".cf-status-list__value")].map(
    (value) => Math.round(value.getBoundingClientRect().left),
  );
  expect(new Set(lefts).size).toBe(1);
  const badges = [...step4.container.querySelectorAll(".cf-status-list__value s-badge")].map(
    surfaceRect,
  );
  expect(badges).toHaveLength(5);
  expect(new Set(badges.map(({ right, left }) => Math.round(right - left))).size).toBe(1);
  expect(new Set(badges.map(({ bottom, top }) => Math.round(bottom - top))).size).toBe(1);
  await captureSurface(
    step4.container,
    `__screenshots__/visual/onboarding-step4-en-${server.browser}-1200.png`,
  );
  await step4.unmount();

  // I badge mantengono tutti gli stati leggibili anche nel riepilogo più stretto.
  await page.viewport(320, 666);
  for (const locale of ["it", "en"] as const) {
    for (const address2Classification of [
      "unknown",
      "expected",
      "nonstandard",
      "fiscal_conflict",
    ] as const) {
      router.loaderData = {
        ...onboardingData,
        locale,
        step: 4,
        rules: { taxCode: "required_validated", pec: "required_when_company" },
        taxCodeLabelReview: { status: "unavailable" },
        labelState: { ...onboardingData.labelState, address2Classification },
      };
      const summary = await mount(<Onboarding />);
      // NP-1: impilata, l'etichetta usa tutta la riga invece di andare a capo a metà.
      for (const label of summary.container.querySelectorAll<HTMLElement>(
        ".cf-status-list__label",
      )) {
        const lines = document.createRange();
        lines.selectNodeContents(label);
        expect(new Set([...lines.getClientRects()].map((line) => Math.round(line.top))).size).toBe(
          1,
        );
      }
      for (const value of summary.container.querySelectorAll<HTMLElement>(
        ".cf-status-list__value",
      )) {
        expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth);
        const badge = value.querySelector("s-badge")!;
        expect(surfaceRect(badge).right).toBeLessThanOrEqual(
          value.getBoundingClientRect().right + 1,
        );
        // C-2: `s-badge` non va a capo e taglia con i puntini il testo che non entra.
        const text = document.createRange();
        text.selectNodeContents(badge);
        expect(text.getBoundingClientRect().width).toBeLessThanOrEqual(
          surfaceRect(badge).right - surfaceRect(badge).left + 1,
        );
      }
      await summary.unmount();
    }
  }
});

test("Polaris reale: cambio passo ripristina focus e scorrimento mobile", async () => {
  await page.viewport(390, 844);
  router.loaderData = {
    ...onboardingData,
    step: 1,
    completed: true,
    rules: { taxCode: "required_validated", pec: "optional_validated" },
  };
  const view = await mount(<Onboarding />);
  for (const width of [390, 1280]) {
    await page.viewport(width, 844);
    await captureSurface(
      view.container,
      `__screenshots__/visual/onboarding-step1-${server.browser}-${width}.png`,
    );
  }
  // Con la View Transition direzionale il passo nuovo arriva al frame successivo al clic.
  const stepHeading = () => view.container.querySelector("s-section")?.getAttribute("heading");
  await page.viewport(390, 844);
  await act(async () => {
    await page.getByRole("button", { name: texts("it").onboarding.next, exact: true }).click();
  });
  await expect.poll(stepHeading).toBe(texts("it").onboarding.step2Heading);
  for (const width of [390, 1280]) {
    await page.viewport(width, 844);
    await captureSurface(
      view.container,
      `__screenshots__/visual/onboarding-step2-${server.browser}-${width}.png`,
    );
  }
  await page.viewport(390, 844);
  await act(async () => {
    await page.getByRole("button", { name: texts("it").onboarding.next, exact: true }).click();
  });
  await expect.poll(stepHeading).toBe(texts("it").onboarding.step3Heading);
  const content = view.container.querySelector<HTMLElement>(".onboarding-step")!;
  expect(document.activeElement).toBe(content);
  // Il titolo del passo, fuori dalla card, resta in vista sopra il contenuto.
  const stepSection = content.closest("s-section")!;
  expect(sectionHeadingTop(stepSection)).toBeGreaterThanOrEqual(0);
  expect(content.getBoundingClientRect().top).toBeGreaterThan(sectionHeadingTop(stepSection));
  expect(content.getBoundingClientRect().top).toBeLessThan(200);
  expect(content.closest("s-section")!.getAttribute("heading")).toBe(
    texts("it").onboarding.step3Heading,
  );
  expect(content.querySelectorAll(".onboarding-message")).toHaveLength(3);
  expect(content.textContent).not.toContain(texts("it").messages.pecRequired);
  await captureSurface(
    view.container,
    `__screenshots__/visual/onboarding-step3-${server.browser}-390.png`,
  );
  await page.viewport(1280, 844);
  await captureSurface(
    view.container,
    `__screenshots__/visual/onboarding-step3-${server.browser}-1280.png`,
  );
  await page.viewport(390, 844);
  // Da tastiera Chrome mostrerebbe il contorno sul contenitore che riceve il focus.
  (
    page
      .getByRole("button", { name: texts("it").onboarding.next, exact: true })
      .element() as HTMLElement
  ).focus();
  await act(async () => {
    await userEvent.keyboard("{Enter}");
  });
  await expect.poll(stepHeading).toBe(texts("it").onboarding.step4Heading);
  const step4 = view.container.querySelector<HTMLElement>(".onboarding-step")!;
  expect(step4.closest("s-section")!.getAttribute("heading")).toBe(
    texts("it").onboarding.step4Heading,
  );
  expect(document.activeElement).toBe(step4);
  expect(getComputedStyle(step4).outlineStyle).toBe("none");
  await captureSurface(
    view.container,
    `__screenshots__/visual/onboarding-step4-${server.browser}-390.png`,
  );
  await page.viewport(1280, 844);
  await captureSurface(
    view.container,
    `__screenshots__/visual/onboarding-step4-${server.browser}-1280.png`,
  );
});

// Bordo sinistro della prima card della colonna principale, misurato sulla superficie bianca.
function firstMainCardLeft(container: HTMLElement) {
  const section = [...container.querySelectorAll("s-section")].find(
    (candidate) => !candidate.closest('[slot="aside"]'),
  )!;
  const surface = [...section.shadowRoot!.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.getBoundingClientRect().width > 100 &&
      getComputedStyle(element).backgroundColor === "rgb(255, 255, 255)",
  )!;
  return surface.getBoundingClientRect().left;
}

// Un caso per lingua e larghezza: con l'instrumentazione coverage un caso unico supera il timeout.
test.each([
  ["it", 1440],
  ["it", 1054],
  ["it", 500],
  ["en", 1440],
  ["en", 1054],
  ["en", 500],
] as const)(
  "Polaris reale: P2, impianto di pagina e logo unico, %s a %i px",
  async (locale, width) => {
    await page.viewport(width, 900);
    const lefts: Record<string, number> = {};

    const homeFixture = {
      ...homeData,
      locale,
      onboarding: "completed",
      rules: { taxCode: "required_validated", pec: "required_when_company" },
    };
    router.loaderData = confirmedHome(homeFixture);
    const home = await mount(<HomePage />);
    await act(async () => {
      await new Promise((done) => setTimeout(done, 0));
    });
    lefts.home = firstMainCardLeft(home.container);
    // P2-T4: le regole configurate sono valori, non esiti.
    const ruleBadges = [...home.container.querySelectorAll(".cf-status-list__value s-badge")];
    expect(ruleBadges).toHaveLength(3);
    expect(ruleBadges.every((badge) => badge.getAttribute("tone") === "neutral")).toBe(true);
    // Decisione del 4 ottobre: righe più fitte, al massimo 28 px da una all'altra.
    const rowTops = [...home.container.querySelectorAll(".cf-status-list__label")].map(
      (label) => label.getBoundingClientRect().top,
    );
    for (let index = 1; index < rowTops.length; index++)
      expect(rowTops[index] - rowTops[index - 1]).toBeLessThanOrEqual(28);
    // P2-T5: lockup a 128 px, allineato al testo della colonna laterale.
    const lockup = home.container.querySelector('s-image[src="/cf-ready-lockup.svg"]')!;
    const lockupRect = surfaceRect(lockup);
    expect(Math.round(lockupRect.right - lockupRect.left)).toBe(128);
    const asideText = surfaceRect(home.container.querySelector('[slot="aside"] s-paragraph')!);
    expect(Math.abs(lockupRect.left - asideText.left)).toBeLessThan(1);
    await captureSurface(
      home.container,
      `__screenshots__/visual/p2-home-${locale}-${server.browser}-${width}.png`,
    );
    await home.unmount();

    router.loaderData = {
      locale,
      duplicateError: null,
      configHash: "fixture",
      rules: { taxCode: "required_validated", pec: "optional_validated" },
      messages: DEFAULT_CONFIG.messages,
      enabled: true,
      entitled: true,
      labelScopesGranted: true,
      labelState: onboardingData.labelState,
      labelSnapshot: null,
      guidedConfirmations: [],
      labelLoadError: null,
      checkoutSettingsUrl: "https://admin.shopify.com/store/demo/settings/checkout",
      storefrontUrl: "https://demo.myshopify.com",
    };
    const rules = await mount(<CheckoutRules />);
    // Decisione del 4 ottobre: regole e simulatore al 50%, etichette a tutta larghezza sotto.
    const simulator = rules.container.querySelector<HTMLElement>("#simulatore")!;
    expect(simulator.closest('[slot="aside"]')).toBeNull();
    const fields = rules.container.querySelector<HTMLElement>(".rules-layout__fields")!;
    const labels = rules.container.querySelector<HTMLElement>(".rules-layout__labels")!;
    const simulatorRect = simulator.getBoundingClientRect();
    const fieldsRect = fields.getBoundingClientRect();
    if (width >= 1054) {
      expect(simulatorRect.left).toBeGreaterThan(fieldsRect.right);
      expect(Math.abs(simulatorRect.top - fieldsRect.top)).toBeLessThan(1);
      expect(Math.abs(simulatorRect.width - fieldsRect.width)).toBeLessThan(1);
      expect(simulatorRect.width).toBeGreaterThan(380);
    } else {
      expect(simulatorRect.top).toBeGreaterThan(fieldsRect.bottom);
    }
    expect(labels.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      Math.max(simulatorRect.bottom, fieldsRect.bottom),
    );
    if (width >= 1054)
      expect(labels.getBoundingClientRect().width).toBeGreaterThan(simulatorRect.width);
    expect(rules.container.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
    // Decisione del 4 ottobre: un solo fondo panna per tutto il simulatore (brand A-19).
    const surface = rules.container.querySelector<HTMLElement>(".checkout-simulator")!;
    expect(getComputedStyle(surface).backgroundColor).toBe("rgb(247, 245, 238)");
    expect(surface.querySelector('s-box[background="subdued"]')).toBeNull();
    // N-3: marchio senza fondo, niente avatar.
    expect(rules.container.querySelector("s-avatar")).toBeNull();
    expect(rules.container.querySelector('s-image[src="/cf-ready-mark.svg"]')).not.toBeNull();
    await captureSurface(
      rules.container,
      `__screenshots__/visual/p2-rules-${locale}-${server.browser}-${width}.png`,
    );
    await rules.unmount();

    router.loaderData = {
      locale,
      configHash: "fixture",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const messages = await mount(<CustomerMessages />);
    lefts.messages = firstMainCardLeft(messages.container);
    await captureSurface(
      messages.container,
      `__screenshots__/visual/p2-messages-${locale}-${server.browser}-${width}.png`,
    );
    await messages.unmount();

    router.loaderData = {
      locale,
      shopDomain: "demo.myshopify.com",
      version: "2.0.5",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const guide = await mount(<Guide />);
    lefts.guide = firstMainCardLeft(guide.container);
    const guideLockup = guide.container.querySelector('s-image[src="/cf-ready-lockup.svg"]')!;
    const guideLockupRect = surfaceRect(guideLockup);
    expect(Math.round(guideLockupRect.right - guideLockupRect.left)).toBe(128);
    await captureSurface(
      guide.container,
      `__screenshots__/visual/p2-guide-${locale}-${server.browser}-${width}.png`,
    );
    await guide.unmount();

    // P2-T1: Home, Messaggi e Guida hanno lo stesso bordo; Regole è l'eccezione dichiarata.
    for (const left of Object.values(lefts)) expect(Math.abs(left - lefts.home)).toBeLessThan(1);
  },
  30000,
);

test("Polaris reale: P2-T9, chevron nativo allineato anche nel disclosure annidato", async () => {
  await page.viewport(1054, 900);
  const view = await mount(
    <div style={{ inlineSize: "480px" }}>
      <Disclosure panel summary={<s-heading>Testi del checkout</s-heading>}>
        <Disclosure summary={<s-text type="strong">Come completare la verifica manuale</s-text>}>
          <s-paragraph>Passi della procedura.</s-paragraph>
        </Disclosure>
      </Disclosure>
    </div>,
  );
  const [outer, inner] = [...view.container.querySelectorAll("details")];
  const icon = (details: HTMLDetailsElement) =>
    [
      ...details
        .querySelector(":scope > summary")!
        .querySelectorAll<HTMLElement>(".cf-disclosure__icon"),
    ]
      .find((icon) => getComputedStyle(icon).display !== "none")!
      .getBoundingClientRect();
  const label = (details: HTMLDetailsElement) =>
    details.querySelector(":scope > summary > .cf-disclosure__label")!.getBoundingClientRect();
  const closedHeight = outer.querySelector("summary")!.getBoundingClientRect().height;
  await act(async () => {
    outer.open = true;
    inner.open = true;
  });
  expect(outer.querySelector("summary")!.getBoundingClientRect().height).toBe(closedHeight);
  expect(Math.abs(icon(outer).left - icon(inner).left)).toBeLessThan(1);
  // Il chevron sta subito prima dell'etichetta, non al bordo opposto del pannello.
  for (const details of [outer, inner]) {
    expect(label(details).left - icon(details).right).toBeLessThanOrEqual(12);
  }
  expect(
    outer.querySelector(":scope > summary .cf-disclosure__icon--open s-icon")!.getAttribute("type"),
  ).toBe("chevron-down");
  await view.unmount();
});

test.each(
  [1440, 1054, 500, 390].flatMap((width) =>
    (["it", "en"] as const).map((locale) => ({ width, locale })),
  ),
)(
  "Polaris reale: il banner della prova è equidistante ($width px, $locale)",
  async ({ width, locale }) => {
    await page.viewport(width, 844);
    const data = {
      ...homeData,
      locale,
      validationEnabled: true,
      onboarding: "completed",
      entitlement: { kind: "trial", validThrough: "2026-10-16" },
      trialStatus: "active",
      trialEndsAt: "2026-10-16",
      firstChargeAt: "2026-10-17",
      remaining: 13,
    };
    router.loaderData = confirmedHome(data);
    const home = await mount(<HomePage />);
    await expect.poll(() => home.container.querySelector("s-banner")).not.toBeNull();
    const [validation, plans] = [...home.container.querySelectorAll("s-section")].filter(
      (section) => !section.closest('[slot="aside"]'),
    );
    const card = [...validation.shadowRoot!.querySelectorAll<HTMLElement>("*")]
      .find(
        (element) =>
          element.getBoundingClientRect().width > 100 &&
          getComputedStyle(element).backgroundColor === "rgb(255, 255, 255)",
      )!
      .getBoundingClientRect();
    const banner = surfaceRect(home.container.querySelector("s-banner")!);
    // La riga del titolo «Scegli il piano», non l'intera sezione.
    const titleTop = sectionHeadingTop(plans);
    const above = banner.top - card.bottom;
    const below = titleTop - banner.bottom;
    expect(Math.abs(above - below), `Sopra: ${above}px; sotto: ${below}px`).toBeLessThanOrEqual(1);
    await home.unmount();
  },
);
