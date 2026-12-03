import { expect, test } from "vitest";

import type { Rules } from "../../app/config";
import {
  deactivationConsequence,
  describeCheckout,
  homeCheckoutSummary,
  summariseCheckout,
  validationStatus,
} from "../../app/features/rules/checkout-summary";
import { texts } from "../../app/i18n";

test("la conferma di disattivazione dice che cosa il cliente potrà fare senza le regole", () => {
  const consequence = (taxCode: Rules["taxCode"], pec: Rules["pec"]) =>
    deactivationConsequence({ taxCode, pec }, "it");
  const kept = texts("it").home.deactivateConsequence.kept;

  expect(consequence("required_validated", "optional_validated")).toBe(
    `Disattivando il controllo, i clienti potranno di nuovo completare l’ordine senza Codice Fiscale o con un Codice Fiscale non valido. La PEC inserita non sarà più controllata e negli ordini potranno arrivare indirizzi non validi. ${kept}`,
  );
  expect(consequence("optional_validated", "required_when_company")).toBe(
    `Disattivando il controllo, chi compila Azienda potrà di nuovo ordinare senza PEC. Il Codice Fiscale inserito non sarà più controllato e negli ordini potranno arrivare codici non validi. ${kept}`,
  );
  expect(consequence("unmanaged", "optional_validated")).toBe(
    `Disattivando il controllo, la PEC inserita dal cliente non sarà più controllata e negli ordini potranno arrivare indirizzi non validi. ${kept}`,
  );
  expect(
    deactivationConsequence({ taxCode: "required_validated", pec: "required_validated" }, "en"),
  ).toBe(
    `${texts("en").home.deactivateConsequence.required.both} ${texts("en").home.deactivateConsequence.kept}`,
  );
});

test("l'anteprima dice la conseguenza per il cliente, non lo stato dei campi", () => {
  const lines = describeCheckout(
    {
      rules: { taxCode: "required_validated", pec: "unmanaged" },
      status: "active",
    },
    "it",
  );

  expect(lines[0]).toBe("Il Codice Fiscale è obbligatorio e deve essere valido.");
  expect(lines).not.toContain(texts("it").checkout.disabled);
});

test("la revisione onboarding descrive lo stato reale della Validation", () => {
  expect(validationStatus(true, true)).toBe("active");
  expect(validationStatus(true, false)).toBe("lapsed");
  expect(validationStatus(false, true)).toBe("disabled");
  expect(validationStatus(false, false)).toBe("disabled");
});

test("senza regole attive l'anteprima non promette nulla", () => {
  expect(
    describeCheckout(
      {
        rules: { taxCode: "unmanaged", pec: "unmanaged" },
        status: "active",
      },
      "it",
    ),
  ).toEqual([texts("it").checkout.nothing]);
});

test("una Validation disattivata lo dichiara nell'anteprima", () => {
  expect(
    describeCheckout(
      {
        rules: { taxCode: "unmanaged", pec: "required_validated" },
        status: "disabled",
      },
      "en",
    ),
  ).toContain(texts("en").checkout.disabled);
});

test("l'anteprima descrive la PEC condizionata al campo Azienda", () => {
  expect(
    describeCheckout(
      {
        rules: { taxCode: "unmanaged", pec: "required_when_company" },
        status: "active",
      },
      "it",
    ),
  ).toEqual([texts("it").checkout.pecRequiredWhenCompany]);
  expect(
    summariseCheckout(
      {
        rules: { taxCode: "unmanaged", pec: "required_when_company" },
        status: "active",
      },
      "en",
    ),
  ).toEqual([texts("en").checkout.summaryCompanyPec.alone]);
});

test("una Validation attiva senza piano non viene descritta come disattivata", () => {
  const lines = describeCheckout(
    {
      rules: { taxCode: "required_validated", pec: "unmanaged" },
      status: "lapsed",
    },
    "it",
  );

  expect(lines).toContain(texts("it").checkout.lapsed);
  expect(lines).not.toContain(texts("it").checkout.disabled);
});

test("la Home descrive lo stato reale prima delle regole", () => {
  const rules = { taxCode: "required_validated", pec: "unmanaged" } as const;

  expect(homeCheckoutSummary({ rules, status: "active" }, "it")).toBe(
    "Senza un Codice Fiscale valido il cliente non completa l’ordine.",
  );
  expect(homeCheckoutSummary({ rules, status: "disabled" }, "it")).toBe(
    texts("it").checkout.disabled,
  );
  expect(homeCheckoutSummary({ rules, status: "lapsed" }, "en")).toBe(texts("en").checkout.lapsed);
});

// ui-content.md, Requisiti: massimo tre frasi per blocco. È il caso più affollato possibile: due campi gestiti
// e Validation disattivata.
test("l'anteprima non supera mai le tre frasi", () => {
  for (const status of ["active", "disabled", "lapsed"] as const) {
    const lines = describeCheckout(
      {
        rules: { taxCode: "required_validated", pec: "required_validated" },
        status,
      },
      "it",
    );

    expect(lines.length).toBeLessThanOrEqual(3);
    expect(new Set(lines).size).toBe(lines.length);
  }
});

test("in Home il riepilogo descrive l'effetto della combinazione salvata", () => {
  const summary = (taxCode: Rules["taxCode"], pec: Rules["pec"]) =>
    summariseCheckout({ rules: { taxCode, pec }, status: "active" }, "it");

  expect(summary("required_validated", "required_validated")).toEqual([
    "Senza un Codice Fiscale e una PEC validi il cliente non completa l’ordine.",
  ]);
  expect(summary("required_validated", "required_when_company")).toEqual([
    "Senza un Codice Fiscale valido il cliente non completa l’ordine. Se compila Azienda, deve inserire anche una PEC valida.",
  ]);
  expect(summary("optional_validated", "required_when_company")).toEqual([
    "Se il cliente compila Azienda, deve inserire una PEC valida. Il Codice Fiscale è facoltativo e, se inserito, deve essere valido.",
  ]);
  expect(summary("optional_validated", "optional_validated")).toEqual([
    "Codice Fiscale e PEC sono facoltativi e, se inseriti, devono essere validi.",
  ]);
  expect(summary("unmanaged", "required_validated")).toEqual([
    "Senza una PEC valida il cliente non completa l’ordine.",
  ]);
});

test("in Home lo stato sta in una riga, due se le regole non valgono", () => {
  const active = summariseCheckout(
    { rules: { taxCode: "required_validated", pec: "optional_validated" }, status: "active" },
    "it",
  );
  expect(active).toEqual([
    "Senza un Codice Fiscale valido il cliente non completa l’ordine. La PEC è facoltativa e, se inserita, deve essere valida.",
  ]);

  const lapsed = summariseCheckout(
    { rules: { taxCode: "optional_validated", pec: "unmanaged" }, status: "lapsed" },
    "it",
  );
  expect(lapsed).toEqual([
    texts("it").checkout.summaryOptional.taxCode,
    texts("it").checkout.lapsed,
  ]);

  expect(
    summariseCheckout(
      { rules: { taxCode: "unmanaged", pec: "unmanaged" }, status: "disabled" },
      "en",
    ),
  ).toEqual([texts("en").checkout.nothing]);
});
