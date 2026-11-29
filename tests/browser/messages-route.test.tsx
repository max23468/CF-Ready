import { describe, expect, test } from "vitest";

import { DEFAULT_CONFIG } from "../../app/config";
import { texts } from "../../app/i18n";
import CustomerMessages from "../../app/routes/app.messages";
import { click, dispatch } from "./render";
import { router, mount, labelSlot } from "./route-support";

describe("Messaggi", () => {
  test("ripristina un solo messaggio e mostra un valore di esempio per il formato errato", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: {
        ...DEFAULT_CONFIG.messages,
        it: {
          ...DEFAULT_CONFIG.messages.it,
          pecInvalid: "PEC personalizzata",
          pecRequired: "PEC richiesta",
        },
      },
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const field = (key: string) =>
      view.container.querySelector<HTMLElement & { value: string }>(
        `s-text-area[name="it.${key}"]`,
      )!;
    const restore = view.container.querySelector(
      "#restore-it-pecInvalid s-button[slot=primary-action]",
    )!;
    await click(restore);
    expect(field("pecInvalid").value).toBe(DEFAULT_CONFIG.messages.it.pecInvalid);
    expect(field("pecRequired").value).toBe("PEC richiesta");
    const preview = view.container.querySelector<HTMLElement & { value?: string }>(
      ".customer-messages-preview s-text-field",
    )!;
    expect(preview.value ?? preview.getAttribute("value")).toBe("cliente@");
  });

  test("elenca solo i messaggi previsti dalle regole in IT e EN", async () => {
    for (const locale of ["it", "en"] as const) {
      for (const rules of [
        DEFAULT_CONFIG.rules,
        { taxCode: "required_validated", pec: "required_when_company" },
        { taxCode: "optional_validated", pec: "unmanaged" },
      ] as const) {
        router.loaderData = {
          locale,
          configHash: "hash",
          messages: DEFAULT_CONFIG.messages,
          rules,
        };
        const view = await mount(<CustomerMessages />);
        const aside = view.container.querySelector('s-stack[slot="aside"]')!;
        const copy = texts(locale).messages;
        const available =
          rules.taxCode === "unmanaged"
            ? []
            : rules.taxCode === "optional_validated"
              ? [copy.taxCodeInvalid]
              : [copy.taxCodeRequired, copy.taxCodeInvalid, copy.pecRequired, copy.pecInvalid];
        expect([...aside.querySelectorAll("s-list-item")].map((item) => item.textContent)).toEqual(
          available,
        );
        expect(aside.textContent?.includes(copy.noneExpected)).toBe(available.length === 0);
        expect(aside.querySelector("s-badge")).toBeNull();
        await view.unmount();
      }
    }
  });

  test("disponibilità nel riepilogo e nota dell'anteprima compaiono una sola volta", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: { taxCode: "required_validated", pec: "optional_validated" },
    };
    const view = await mount(<CustomerMessages />);
    const preview = view.container.querySelector(".customer-messages-preview")!;
    const copy = texts("it").messages;
    expect(preview.textContent).not.toContain(copy.appearHeading);
    expect(
      view.container.querySelectorAll(`s-section[heading="${copy.appearHeading}"]`),
    ).toHaveLength(1);
    expect(view.container.textContent?.split(copy.previewHint)).toHaveLength(2);
    expect(view.container.querySelectorAll('s-link[href="/app/rules"]')).toHaveLength(2);
    expect(view.container.querySelector(".customer-messages-preview__local s-icon")).toBeNull();
  });

  test("mostra tutte le righe esplicite di un messaggio valido", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const field = view.container.querySelector(
      's-text-area[name="it.pecInvalid"]',
    ) as HTMLElement & { value: string };
    Object.assign(field, { name: "it.pecInvalid", value: "Riga di prova\n".repeat(12) });
    await dispatch(field, new Event("input", { bubbles: true }));
    expect(Number(field.getAttribute("rows"))).toBeGreaterThanOrEqual(13);
    expect(field.getAttribute("error")).toBeNull();
  });

  test("segnala l'errore all'uscita dal campo e lo toglie al rientro", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const copy = texts("it").messages;
    const field = view.container.querySelector(
      's-text-area[name="it.pecInvalid"]',
    ) as HTMLElement & { value: string };
    await dispatch(field, new FocusEvent("focusin", { bubbles: true }));
    for (const value of ["", "x".repeat(201)]) {
      Object.assign(field, { name: "it.pecInvalid", value });
      await dispatch(field, new Event("input", { bubbles: true }));
      expect(field.getAttribute("error")).toBeNull();
    }
    await dispatch(field, new FocusEvent("focusout", { bubbles: true }));
    expect(field.getAttribute("error")).toBe(copy.tooLong);

    await dispatch(field, new FocusEvent("focusin", { bubbles: true }));
    expect(field.getAttribute("error")).toBeNull();
    Object.assign(field, { name: "it.pecInvalid", value: " " });
    await dispatch(field, new Event("input", { bubbles: true }));
    await dispatch(field, new FocusEvent("focusout", { bubbles: true }));
    expect(field.getAttribute("error")).toBe(copy.empty);
  });

  test("carica l'anteprima delle etichette dopo il primo render", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    // NP-4: finché la lettura non arriva l'esempio non dichiara da dove viene l'etichetta.
    expect(view.container.textContent).not.toContain(
      texts("it").messages.previewProposedFieldLabel,
    );
    expect(view.container.textContent).not.toContain(texts("it").messages.previewCurrentFieldLabel);
    expect(router.fetcher.submit).toHaveBeenCalledWith(
      {
        intent: "load_checkout_labels",
        taxCode: "unmanaged",
        pec: "unmanaged",
      },
      { method: "post", action: "/app/rules" },
    );
  });

  test("usa nel simulatore l'etichetta osservata per la lingua corrente", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: { taxCode: "required_validated", pec: "optional_validated" },
    };
    router.fetcher.data = {
      ok: true,
      loaded: {
        snapshot: {
          slots: [
            labelSlot({
              name: "taxCode",
              key: "shopify.checkout.localized_fields.additional_information.tax_credential_it",
              kind: "source",
              currentValue: "Codice fiscale corrente",
            }),
            labelSlot({
              name: "taxCode",
              key: "shopify.checkout.localized_fields.additional_information.tax_credential_it",
              locale: "en",
              family: "en",
              kind: "global_translation",
              currentValue: null,
              inheritedValue: "Current tax code",
            }),
          ],
        },
      },
    };
    const view = await mount(<CustomerMessages />);
    expect(view.container.textContent).toContain(texts("it").messages.previewCurrentFieldLabel);
    const field = () =>
      view.container.querySelector<HTMLElement & { error: string; label: string }>(
        ".customer-messages-preview__error s-text-field",
      )!;
    expect(field().label ?? field().getAttribute("label")).toBe("Codice fiscale corrente");

    const language = view.container.querySelector("s-select")!;
    language.value = "en";
    await dispatch(language, new Event("change", { bubbles: true }));
    expect(
      view.container.querySelector('.customer-messages-preview__error[lang="en"]'),
    ).not.toBeNull();
    expect(field().error ?? field().getAttribute("error")).toBe(
      DEFAULT_CONFIG.messages.en.taxCodeRequired,
    );
    expect(
      view.container
        .querySelector("s-text-area")!
        .compareDocumentPosition(view.container.querySelector(".customer-messages-preview")!) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    expect(field().label ?? field().getAttribute("label")).toBe("Current tax code");
  });

  test("il salvataggio normalizzato chiude la bozza senza lasciare spazi nei campi", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "old",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const field = view.container.querySelector("s-text-area")!;
    field.name = "fr.taxCodeRequired";
    await dispatch(field, new Event("input", { bubbles: true }));
    field.name = "it.unknown";
    await dispatch(field, new Event("input", { bubbles: true }));
    field.name = "it.taxCodeRequired";
    field.value = "Messaggio normalizzato ";
    await dispatch(field, new Event("input", { bubbles: true }));
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    const loaded = router.loaderData;
    const verified = {
      configHash: "new",
      messages: {
        ...DEFAULT_CONFIG.messages,
        it: { ...DEFAULT_CONFIG.messages.it, taxCodeRequired: "Messaggio normalizzato" },
      },
    };
    router.actionData = { ok: true, saved: verified };
    await view.rerender(<CustomerMessages />);
    expect(view.container.querySelector("s-text-area")!.value).toBe("Messaggio normalizzato");
    expect(shopify.toast.show).toHaveBeenCalledWith(texts("it").messages.saved);
    expect(shopify.saveBar.hide).toHaveBeenCalled();
    expect(router.loaderData).toBe(loaded);

    // Il secondo invio usa la firma del readback senza dipendere da un nuovo loader.
    const nextField = view.container.querySelector("s-text-area")!;
    nextField.name = "it.taxCodeRequired";
    nextField.value = "Secondo salvataggio";
    await dispatch(nextField, new Event("input", { bubbles: true }));
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    expect(router.submit).toHaveBeenLastCalledWith(
      expect.objectContaining({ configHash: "new", "it.taxCodeRequired": "Secondo salvataggio" }),
      { method: "post" },
    );

    // Una rilettura esplicita prevale sul vecchio successo conservato da React Router.
    router.loaderData = {
      ...(loaded as object),
      configHash: "remote",
      messages: DEFAULT_CONFIG.messages,
    };
    await view.rerender(<CustomerMessages />);
    await click(view.container.querySelector("ui-save-bar button:not([variant])")!);
    expect(view.container.querySelector("s-text-area")!.value).toBe(
      DEFAULT_CONFIG.messages.it.taxCodeRequired,
    );
  });

  test("un conflitto conserva la bozza e riapplica solo i campi modificati", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "old",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const field = view.container.querySelector("s-text-area")!;
    field.name = "it.taxCodeRequired";
    field.value = "La mia modifica";
    await dispatch(field, new Event("input", { bubbles: true }));
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    router.loaderData = {
      ...(router.loaderData as object),
      configHash: "remote",
      messages: {
        ...DEFAULT_CONFIG.messages,
        it: {
          ...DEFAULT_CONFIG.messages.it,
          taxCodeRequired: "Modifica concorrente",
          pecInvalid: "Nuovo testo remoto",
        },
      },
    };
    router.actionData = { ok: false, errorCode: "config_conflict" };
    await view.rerender(<CustomerMessages />);
    expect(view.container.textContent).toContain("Modifica concorrente");
    expect(view.container.textContent).toContain("La mia modifica");
    // Punti 10 e 11: titoli leggibili e conflitto come errore che si porta in vista (BFS 4.2.4).
    expect(view.container.textContent).toContain(
      `${texts("it").messages.taxCodeRequired} (italiano)`,
    );
    expect(view.container.textContent).not.toContain("IT · ");
    expect(
      view.container.querySelector('.cf-reveal-banner s-banner[tone="critical"]'),
    ).not.toBeNull();
    expect(
      view.container
        .querySelector('ui-save-bar button[variant="primary"]')
        ?.hasAttribute("disabled"),
    ).toBe(true);
    await click(
      [...view.container.querySelectorAll("s-button")].find(
        (button) => button.textContent === texts("it").conflict.reapply,
      )!,
    );
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    expect(router.submit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        configHash: "remote",
        "it.taxCodeRequired": "La mia modifica",
        "it.pecInvalid": "Nuovo testo remoto",
      }),
      { method: "post" },
    );
  });

  test("conserva la digitazione successiva all'invio mentre accetta il testo salvato", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "old",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const field = view.container.querySelector("s-text-area")!;
    field.name = "it.taxCodeRequired";
    field.value = "Prima versione ";
    await dispatch(field, new Event("input", { bubbles: true }));
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    field.value = "Seconda versione";
    await dispatch(field, new Event("input", { bubbles: true }));
    router.loaderData = {
      ...(router.loaderData as object),
      configHash: "new",
      messages: {
        ...DEFAULT_CONFIG.messages,
        it: { ...DEFAULT_CONFIG.messages.it, taxCodeRequired: "Prima versione" },
      },
    };
    router.actionData = { ok: true };
    await view.rerender(<CustomerMessages />);
    expect(view.container.querySelector("s-text-area")!.value).toBe("Seconda versione");
    expect(view.container.querySelector("s-text-area")).toBe(field);
    await click(view.container.querySelector('ui-save-bar button[variant="primary"]')!);
    expect(router.submit).toHaveBeenLastCalledWith(
      expect.objectContaining({ configHash: "new", "it.taxCodeRequired": "Seconda versione" }),
      { method: "post" },
    );
  });

  test("modifica, cambia lingua, annulla, ripristina e salva", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    const view = await mount(<CustomerMessages />);
    const form = view.container.querySelector("form");
    const field = view.container.querySelector("s-text-area")!;
    field.name = "it.taxCodeRequired";
    field.value = "Nuovo messaggio";
    await dispatch(field, new Event("input", { bubbles: true }));
    expect(form).toBeTruthy();

    const language = view.container.querySelector("s-select")!;
    language.value = "en";
    await dispatch(language, new Event("change", { bubbles: true }));
    const buttons = [...view.container.querySelectorAll("button")];
    await click(buttons[1]);
    await click(buttons[0]);
    expect(router.submit).toHaveBeenCalled();

    const restore = [...view.container.querySelectorAll('s-button[slot="primary-action"]')].at(-1);
    if (!restore) throw new Error("ripristino assente");
    await click(restore);
    expect(view.container.querySelectorAll("s-text-area")).toHaveLength(4);
  });

  test("mostra errori di campo e di scrittura e conferma il salvataggio", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: {
        ...DEFAULT_CONFIG.messages,
        it: { ...DEFAULT_CONFIG.messages.it, taxCodeRequired: "x".repeat(201) },
      },
      rules: { taxCode: "required_validated", pec: "optional_validated" },
    };
    router.actionData = {
      ok: false,
      problem: { locale: "it", key: "pecInvalid", kind: "empty" },
    };
    const view = await mount(<CustomerMessages />);
    const fields = [...view.container.querySelectorAll("s-text-area")];
    expect(fields).toHaveLength(4);
    await dispatch(fields[0], new FocusEvent("focusin", { bubbles: true }));
    await dispatch(fields[0], new FocusEvent("focusout", { bubbles: true }));

    router.actionData = { ok: false, errorCode: "validation_write_failed" };
    await view.rerender(<CustomerMessages />);
    expect(view.container.querySelector('s-banner[tone="critical"]')).not.toBeNull();

    router.actionData = { ok: true };
    await view.rerender(<CustomerMessages />);
    expect(shopify.toast.show).toHaveBeenCalledWith(texts("it").messages.saved);
  });

  test("annullare la bozza toglie gli errori del salvataggio rifiutato", async () => {
    router.loaderData = {
      locale: "it",
      configHash: "hash",
      messages: DEFAULT_CONFIG.messages,
      rules: DEFAULT_CONFIG.rules,
    };
    router.actionData = {
      ok: false,
      problem: { locale: "it", key: "taxCodeRequired", kind: "empty" },
    };
    const view = await mount(<CustomerMessages />);
    const fieldErrors = () =>
      [...view.container.querySelectorAll("s-text-area")]
        .map((field) => field.getAttribute("error"))
        .filter(Boolean);
    expect(fieldErrors()).toEqual([texts("it").messages.empty]);

    await click([...view.container.querySelectorAll("ui-save-bar button")][1]);
    expect(fieldErrors()).toEqual([]);

    router.actionData = { ok: false, errorCode: "validation_write_failed" };
    await view.rerender(<CustomerMessages />);
    expect(view.container.querySelector('s-banner[tone="critical"]')).not.toBeNull();
    await click([...view.container.querySelectorAll("ui-save-bar button")][1]);
    expect(view.container.querySelector('s-banner[tone="critical"]')).toBeNull();
  });
});
