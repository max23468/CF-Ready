import { describe, expect, test, vi } from "vitest";

import { TAX_CODE_LABEL_FAQ_ANCHOR } from "../../app/app-routes";
import { texts } from "../../app/i18n";
import { formatDateTime } from "../../app/i18n/format";
import Guide from "../../app/routes/app.guide";
import { click, dispatch } from "./render";
import { router, mount } from "./route-support";

describe("Guida", () => {
  test("trova le FAQ anche con sinonimi e segnala una ricerca senza risultati", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "2.13.0",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const view = await mount(<Guide />);
    const search = view.container.querySelector("s-search-field")!;
    await click(view.container.querySelector("#faq s-button[slot=secondary-actions]")!);
    expect(view.container.querySelector("#faq details[open]")).not.toBeNull();
    for (const [query, question] of [["Indirizzo 2", "Come devo gestire il campo «Interno»?"]]) {
      search.value = query;
      await dispatch(search, new Event("input", { bubbles: true }));
      expect(
        [...view.container.querySelectorAll("#faq summary")].map((item) => item.textContent),
      ).toEqual([question]);
      expect(view.container.querySelector("#faq details[open]")).toBeNull();
    }
    search.value = "parola introvabile";
    await dispatch(search, new Event("input", { bubbles: true }));
    expect(view.container.querySelector("#faq [role=status]")!.textContent).toBe(
      texts("it").guide.faqNoResults,
    );
  });

  test("il link all’etichetta apre solo la risposta interessata e porta lì il focus", async () => {
    router.location = {
      pathname: "/app/guide",
      hash: `#${TAX_CODE_LABEL_FAQ_ANCHOR}`,
      state: null,
    };
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "2.12.0",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const view = await mount(<Guide />);
    const answer = view.container.querySelector<HTMLDetailsElement>(
      `#${TAX_CODE_LABEL_FAQ_ANCHOR}`,
    )!;
    expect(answer.open).toBe(true);
    expect(view.container.querySelectorAll("#faq details[open]")).toHaveLength(1);
    expect(document.activeElement).toBe(answer.querySelector("summary"));
    expect(answer.querySelectorAll("s-ordered-list s-list-item")).toHaveLength(3);
    expect(answer.textContent).toContain("Tax credential it");
    expect(answer.textContent).not.toMatch(/B2B locations|Aggiorna da Shopify/);

    const editorUrl = "shopify://admin/themes/42/language?category=checkout+%26+system&query=CF";
    router.fetcher.data = { editorUrl };
    await view.rerender(<Guide />);
    expect(answer.querySelector("s-ordered-list")).toBeNull();
    expect(answer.textContent).toContain("Tax credential it");
    const editor = answer.querySelector('s-link[target="_blank"]');
    expect(editor?.getAttribute("href")).toBe(editorUrl);
    expect(editor?.textContent).toBe(texts("it").taxCodeLabelReview.editPrimary);
    expect(editor?.closest("s-paragraph")?.textContent).toContain(
      texts("it").taxCodeLabelReview.openEditor,
    );
  });

  test("la diagnosi distingue stato appena verificato, errore e controlli manuali", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "1.2.2",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: { lastSyncAt: "2026-09-05T00:00:00Z", errorCode: "generic" },
    };
    const view = await mount(<Guide />);
    expect(view.container.textContent).toContain(texts("it").guide.diagnosis.notChecked);
    await click(
      [...view.container.querySelectorAll("s-button")].find(
        (button) => button.textContent === texts("it").guide.diagnosis.refresh,
      )!,
    );
    expect(router.fetcher.submit).toHaveBeenCalledWith(
      { intent: "check_validation" },
      { method: "post" },
    );
    for (const active of [true, false]) {
      router.fetcher.data = {
        ok: true,
        check: {
          checkedAt: "2026-09-05T00:01:00Z",
          enabled: active,
          entitled: active,
          configured: active,
          errorCode: null,
        },
      };
      await view.rerender(<Guide />);
      expect(view.container.textContent).toContain(
        active ? texts("it").guide.diagnosis.enabled : texts("it").guide.diagnosis.disabled,
      );
    }
    router.fetcher.data = {
      ok: true,
      check: {
        checkedAt: "2026-09-05T00:01:00Z",
        enabled: true,
        entitled: true,
        configured: true,
        errorCode: "billing_read_failed",
      },
    };
    await view.rerender(<Guide />);
    expect(view.container.textContent).not.toContain(texts("it").guide.diagnosis.entitled);
    router.fetcher.data = { ok: false };
    await view.rerender(<Guide />);
    expect(view.container.textContent).toContain(texts("it").guide.diagnosis.failed);
    expect(view.container.textContent).not.toContain("verificate il");
  });

  test("la diagnosi mostra esiti leggibili con icone e porta al simulatore", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "1.15.20",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: {},
    };
    const view = await mount(<Guide />);
    const it = texts("it");
    // G-B4: il link porta al simulatore, non in cima a Regole.
    expect(
      [...view.container.querySelectorAll("s-link")]
        .find((link) => link.textContent === it.guide.diagnosis.simulate)!
        .getAttribute("href"),
    ).toBe("/app/rules#simulatore");
    router.fetcher.data = {
      ok: true,
      check: {
        checkedAt: "2026-09-05T00:01:00Z",
        timeZone: "Europe/Rome",
        enabled: true,
        entitled: true,
        configured: true,
        errorCode: null,
        checkoutLabelsStatus: "synced",
        address2Classification: "fiscal_conflict",
        address2Decision: "accepted",
      },
    };
    await view.rerender(<Guide />);
    // G-B1: niente valori interni né il termine inglese "Validation".
    const text = view.container.querySelector("#validation-diagnosis")!.textContent!;
    // Un solo orario dopo la verifica: l'ultima verifica coincide con quella appena fatta.
    expect(text).not.toContain("verificate il");
    expect(text).toContain(
      `${it.guide.diagnosis.lastSync}: ${formatDateTime("2026-09-05T00:01:00Z", "it", "Europe/Rome")}`,
    );
    expect(text).not.toMatch(/synced|fiscal_conflict|accepted|Validation/);
    expect(text).toContain(it.guide.diagnosis.labelsStatus.synced);
    expect(text).toContain(it.rules.labels.addressSummary.fiscal_conflict);
    expect(text).toContain(it.guide.diagnosis.address2Decision.accepted);
    const icons = [...view.container.querySelectorAll("#validation-diagnosis s-icon")];
    expect(icons.map((icon) => icon.getAttribute("tone"))).toEqual([
      "success",
      "success",
      "success",
      "success",
      "success",
    ]);
    expect(text).toContain(it.guide.diagnosis.checked);
    expect(
      view.container.querySelectorAll('#validation-diagnosis s-link[href="/app/rules"]'),
    ).toHaveLength(3);
    expect(text).toContain(it.guide.diagnosis.openRules);
    expect(text).toContain(it.guide.diagnosis.openLabels);
    expect(text).toContain(it.guide.diagnosis.openAddress2);
    router.fetcher.data = {
      ok: true,
      check: {
        ...(router.fetcher.data as { check: object }).check,
        checkoutLabelsStatus: "action_required",
        address2Decision: "pending",
      },
    };
    await view.rerender(<Guide />);
    expect(
      [...view.container.querySelectorAll("#validation-diagnosis s-icon")]
        .slice(3)
        .map((icon) => icon.getAttribute("tone")),
    ).toEqual(["warning", "warning"]);
    expect(view.container.textContent).toContain(it.guide.diagnosis.needsAttention);
    router.fetcher.data = {
      ok: true,
      check: {
        ...(router.fetcher.data as { check: object }).check,
        checkoutLabelsStatus: "unknown",
        address2Classification: "unknown",
      },
    };
    await view.rerender(<Guide />);
    expect(view.container.textContent).toContain(it.guide.diagnosis.incomplete);
    expect([
      ...view.container.querySelectorAll('#validation-diagnosis s-icon[tone="info"]'),
    ]).toHaveLength(2);
  });

  test("riapre l'onboarding in una finestra dell'app, non a pagina intera", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "1.15.20",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: { entitlementKind: "complimentary" },
    };
    const view = await mount(<Guide />);
    // BFS 4.1.1 n. 11: nessuna sottopagina senza ritorno alla Guida.
    const reopen = [...view.container.querySelectorAll("s-link")].find(
      (link) => link.textContent?.trim() === texts("it").onboarding.reopen,
    )!;
    expect(reopen.getAttribute("href")).toBeNull();
    const target =
      reopen.getAttribute("commandfor") ?? (reopen as { commandFor?: string }).commandFor;
    expect(view.container.querySelector(`s-app-window#${target}`)?.getAttribute("src")).toBe(
      "/app/onboarding",
    );
  });

  test("la card Assistenza segue testo, argomento, invio e lascia il salto in fondo", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "1.15.20",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: { entitlementKind: "complimentary" },
    };
    const view = await mount(<Guide />);
    const it = texts("it");
    // G-B9, G-N1: spiegazione prima dei comandi, salto alla diagnosi in fondo.
    const support = view.container.querySelector("#support")!;
    const order = [
      it.support.body,
      it.support.privacyNote,
      it.support.chooseCategory,
      it.support.requestSupport,
      it.support.copyDiagnostics,
      it.guide.diagnosis.heading,
    ].map((label) =>
      [...support.querySelectorAll("*")].findIndex(
        (element) => element.textContent === label || element.getAttribute("label") === label,
      ),
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order.toSorted((a, b) => a - b)).toEqual(order);
    expect(support.querySelector('s-button[variant="primary"]')).toBeNull();
    // G-B2: il salto porta il focus alla sezione di arrivo.
    await click(
      [...support.querySelectorAll("s-link")].find(
        (button) => button.textContent === it.guide.diagnosis.heading,
      )!,
    );
    expect(document.activeElement?.id).toBe("validation-diagnosis");
    // G-B8: con piano omaggio la FAQ su prova e pagamenti non parla di 14 giorni.
    const faq = view.container.querySelector("#faq")!.textContent!;
    expect(faq).toContain(it.guide.complimentaryBillingAnswer);
    expect(faq).not.toContain("14 giorni");
    const search = view.container.querySelector("s-search-field")!;
    search.value = "omaggio permanente";
    await dispatch(search, new Event("input", { bubbles: true }));
    expect(view.container.querySelectorAll("#faq details")).toHaveLength(1);
    expect(view.container.querySelector("#faq")!.textContent).toContain(
      it.guide.complimentaryBillingAnswer,
    );
  });

  test("espande FAQ, cambia categoria e registra copia riuscita o fallita", async () => {
    router.loaderData = {
      locale: "it",
      shopDomain: "demo.myshopify.com",
      version: "1.1.4",
      diagnosticId: "123e4567-e89b-42d3-a456-426614174000",
      diagnostics: { validationStatus: "active", billingStatus: "active" },
    };
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const view = await mount(<Guide />);
    const faqEntries = [
      ...view.container.querySelectorAll<HTMLDetailsElement>(".guide-faq__entry"),
    ];
    const expectedFaqCount = texts("it").guide.groups.reduce(
      (sum, group) => sum + group.entries.length,
      0,
    );
    expect(faqEntries).toHaveLength(expectedFaqCount);
    expect(
      [...view.container.querySelectorAll("s-button")].some((button) =>
        button.textContent?.includes(texts("it").support.heading),
      ),
    ).toBe(false);
    expect(view.container.querySelector("#support")).not.toBeNull();
    expect(
      [...view.container.querySelectorAll("#support s-link")].some((button) =>
        button.textContent?.includes(texts("it").guide.diagnosis.heading),
      ),
    ).toBe(true);
    expect(texts("en").guide.groups.map((group) => group.entries.length)).toEqual(
      texts("it").guide.groups.map((group) => group.entries.length),
    );
    expect(faqEntries.every((entry) => !entry.open)).toBe(true);
    const buttons = [...view.container.querySelectorAll("#faq s-button")];
    expect(buttons[0].textContent).toBe(texts("it").guide.expandAll);
    for (const entry of faqEntries) entry.open = true;
    await dispatch(faqEntries.at(-1)!, new Event("toggle"));
    expect(buttons[0].textContent).toBe(texts("it").guide.collapseAll);
    await click(buttons[0]);
    expect(faqEntries.every((entry) => !entry.open)).toBe(true);
    await click(buttons[0]);
    expect(faqEntries.every((entry) => entry.open)).toBe(true);
    expect(buttons[0].textContent).toBe(texts("it").guide.collapseAll);
    await click(buttons[0]);
    expect(faqEntries.every((entry) => !entry.open)).toBe(true);

    const copyButton = () =>
      [...view.container.querySelectorAll("s-button")].find(
        (button) => button.textContent === texts("it").support.copyDiagnostics,
      )!;
    // La regione che annuncia l'errore esiste prima della copia, vuota.
    const copyStatus = view.container.querySelector('#support [role="status"]')!;
    expect(copyStatus.textContent).toBe("");
    const select = view.container.querySelector("s-select")!;
    select.value = "billing";
    await dispatch(select, new Event("change", { bubbles: true }));
    await click(copyButton());
    expect(writeText).toHaveBeenCalledOnce();
    expect(shopify.toast.show).toHaveBeenCalledWith(texts("it").support.diagnosticsCopied);
    expect(router.fetcher.submit).toHaveBeenCalledWith(
      {
        intent: "diagnostics_copied",
        diagnostic_id: "123e4567-e89b-42d3-a456-426614174000",
      },
      { method: "post" },
    );

    writeText.mockRejectedValueOnce(new Error("clipboard negata"));
    await click(copyButton());
    expect(view.container.querySelector('#support [role="status"]')).toBe(copyStatus);
    expect(copyStatus.textContent).toBe(texts("it").support.diagnosticsCopyFailed);
  });
});
