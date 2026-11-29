import { expect, test } from "vitest";

import {
  pecIsRequired,
  diagnosePec,
  diagnoseTaxCode,
  invalidTaxCodeMessage,
  taxCodeHint,
  isValidPec,
  isValidTaxCode,
  requiredFieldsAreDue,
} from "../app/checkout-field-validation";
import { DEFAULT_CONFIG } from "../app/config";
import {
  simulatorErrorMessage,
  simulatorDeliveryGroups,
  simulatorException,
  simulatorFieldError,
  rulesForBuyer,
  simulatorOutcome,
  simulatorScenarioValues,
  shopifyRejectsValidTaxCode,
} from "../app/features/rules/checkout-simulator";
import { mergeRulesFormDraft, rebaseRulesDraft } from "../app/features/rules/rules-form";
import { texts } from "../app/i18n";

const requiredTaxCode = { taxCode: "required_validated", pec: "unmanaged" } as const;

test("il simulatore applica le regole soltanto con consegna e fatturazione italiane", () => {
  const input = {
    rules: requiredTaxCode,
    billingCountry: "IT",
    step: "CHECKOUT_COMPLETION" as const,
    deliveryGroups: [{ countryCode: "IT" }],
    taxCode: "",
    pec: "",
  };

  expect(simulatorOutcome(input)).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [{ countryCode: "FR" }] })).toBe(
    "notApplied",
  );
  expect(simulatorOutcome({ ...input, billingCountry: "DE" })).toBe("notApplied");
  expect(simulatorException({ ...input, billingCountry: "DE" })).toBe("foreignBilling");
  expect(
    simulatorException({ ...input, deliveryGroups: simulatorDeliveryGroups("", true, false) }),
  ).toBe("foreignDelivery");
  expect(simulatorException({ ...input, deliveryGroups: [], taxCodePresent: false })).toBe(
    "missingFields",
  );
});

test.each(["numericTaxCode", "omocodiaTaxCode"] as const)(
  "il verdetto segnala il blocco nativo Shopify per %s",
  (scenario) => {
    expect(
      simulatorOutcome({
        ...simulatorScenarioValues[scenario],
        rules: requiredTaxCode,
        billingCountry: "IT",
        step: "CHECKOUT_COMPLETION",
        deliveryGroups: simulatorDeliveryGroups("IT", false, true),
      }),
    ).toBe("blockedByShopify");
  },
);

test("il simulatore attende Continua per un required vuoto ma segnala subito un valore invalido", () => {
  const input = {
    rules: requiredTaxCode,
    billingCountry: "IT",
    step: "CHECKOUT_INTERACTION" as const,
    deliveryGroups: [{ countryCode: "IT" }],
    taxCode: "",
    pec: "",
  };

  expect(simulatorOutcome(input)).toBe("editing");
  expect(
    simulatorOutcome({
      ...input,
      deliveryGroups: [{ countryCode: "IT", selectedDeliveryOption: true }],
    }),
  ).toBe("blocked");
  expect(simulatorOutcome({ ...input, taxCode: "non valido" })).toBe("blocked");
});

test("il simulatore distingue nessun controllo, valori pronti ed errore PEC", () => {
  const base = {
    billingCountry: "IT",
    step: "CHECKOUT_COMPLETION" as const,
    deliveryGroups: [{ countryCode: "IT" }],
    taxCode: "RSSMRA85T10A562S",
    pec: "mario.rossi@example.com",
  };

  expect(simulatorOutcome({ ...base, rules: { taxCode: "unmanaged", pec: "unmanaged" } })).toBe(
    "noChecks",
  );
  expect(simulatorOutcome({ ...base, rules: requiredTaxCode })).toBe("ready");
  expect(
    simulatorOutcome({
      ...base,
      rules: { taxCode: "unmanaged", pec: "required_validated" },
      pec: "mario@",
    }),
  ).toBe("blocked");
});

test("campi facoltativi vuoti passano, mentre valori compilati male vengono bloccati", () => {
  expect(simulatorFieldError("optional_validated", "", () => false)).toBeNull();
  expect(simulatorFieldError("optional_validated", "non valido", () => false)).toBe("invalid");
  expect(simulatorFieldError("required_validated", "", () => true)).toBe("required");
});

test("il simulatore mostra i messaggi configurati effettivi", () => {
  const messages = {
    ...DEFAULT_CONFIG.messages.it,
    taxCodeRequired: "Messaggio merchant corrente",
  };

  expect(simulatorErrorMessage(messages, "taxCode", "required", true)).toBe(
    "Messaggio merchant corrente",
  );
  expect(simulatorErrorMessage(messages, "taxCode", "required", false)).toBeUndefined();
  expect(simulatorErrorMessage(messages, "taxCode", "invalid", true, "IT01234567890", "it")).toBe(
    `${messages.taxCodeInvalid} Sembra una Partita IVA: inserisci il Codice Fiscale senza il prefisso IT.`,
  );
  expect(simulatorErrorMessage(messages, "taxCode", "invalid", true, "RSSMRA85T10A56")).toBe(
    `${messages.taxCodeInvalid} Make sure you entered your full Italian tax code.`,
  );
  expect(simulatorErrorMessage(messages, "pec", "required", true)).toBe(messages.pecRequired);
  expect(simulatorErrorMessage(messages, "pec", "invalid", true, "mario@", "it")).toBe(
    `${messages.pecInvalid} Controlla il dominio dopo @, per esempio pec.example.it.`,
  );
  expect(simulatorErrorMessage(messages, "pec", null, true)).toBeUndefined();
});

test("gli scenari pronti coprono valori validi, non validi, Azienda e campi vuoti", () => {
  expect(isValidTaxCode(simulatorScenarioValues.valid.taxCode)).toBe(true);
  expect(isValidPec(simulatorScenarioValues.valid.pec)).toBe(true);
  expect(isValidTaxCode(simulatorScenarioValues.invalidTaxCode.taxCode)).toBe(false);
  expect(isValidPec(simulatorScenarioValues.invalidPec.pec)).toBe(false);
  expect(isValidTaxCode(simulatorScenarioValues.numericTaxCode.taxCode)).toBe(true);
  expect(isValidTaxCode(simulatorScenarioValues.omocodiaTaxCode.taxCode)).toBe(true);
  expect(simulatorScenarioValues.companyWithoutPec).toEqual({
    company: "Acme S.r.l.",
    taxCode: "RSSMRA85T10A562S",
    pec: "",
  });
  expect(simulatorScenarioValues.empty).toEqual({ company: "", taxCode: "", pec: "" });
});

test("il simulatore segnala i codici validi che il campo nativo di Shopify rifiuta (D-215)", () => {
  expect(shopifyRejectsValidTaxCode(simulatorScenarioValues.numericTaxCode.taxCode)).toBe(true);
  expect(shopifyRejectsValidTaxCode(simulatorScenarioValues.omocodiaTaxCode.taxCode)).toBe(true);
  expect(shopifyRejectsValidTaxCode("00743110157")).toBe(true);
  expect(shopifyRejectsValidTaxCode("RSSMRA85T10A562S")).toBe(false);
  expect(shopifyRejectsValidTaxCode(" rssmra85t10a562s ")).toBe(false);
  expect(shopifyRejectsValidTaxCode("12345678901")).toBe(false);
  expect(shopifyRejectsValidTaxCode("")).toBe(false);
});

test("la causa aggiunta al checkout resta formale", () => {
  expect(taxCodeHint("it 012.345.678-90", "en")).toBe(
    "This looks like a VAT number: enter the tax code without the IT prefix.",
  );
  expect(taxCodeHint("RSSMRA85T10A562S.", "en")).toBe("Enter it without spaces, dots, or hyphens.");
  expect(invalidTaxCodeMessage("Messaggio merchant.", "RSSMRA85T10A562A", "it")).toBe(
    "Messaggio merchant. Controlla ogni carattere: l’ultimo non corrisponde agli altri.",
  );
  expect(taxCodeHint("AAAAAA00B30A000K", "en")).toBe(
    "Check the order of letters and numbers and the date of birth.",
  );
});

test("la diagnostica distingue le cause formali senza cambiare il contratto booleano", () => {
  expect(diagnoseTaxCode("ABC")).toBe("length");
  expect(diagnoseTaxCode("AAAAAA00A01-A000")).toBe("characters");
  expect(diagnoseTaxCode("AAAAAA00B30A000K")).toBe("date_structure");
  expect(diagnoseTaxCode("RSSMRA85T10A562A")).toBe("check_character");
  expect(diagnoseTaxCode("12345678903")).toBe("valid");
  expect(diagnoseTaxCode("AAAAAAL0A01A000K")).toBe("valid");
  expect(diagnosePec("mario@")).toBe("domain");
  expect(diagnosePec("mario@example.com")).toBe("valid");
  expect(isValidTaxCode("RSSMRA85T10A562A")).toBe(false);
  expect(isValidPec("mario@")).toBe(false);
});

test("la soglia dei required segue fase, selezione spedizione e consegne miste", () => {
  expect(requiredFieldsAreDue("CHECKOUT_INTERACTION", [{ countryCode: "IT" }])).toBe(false);
  expect(
    requiredFieldsAreDue("CHECKOUT_INTERACTION", [
      { countryCode: "IT", selectedDeliveryOption: true },
      { countryCode: "FR" },
    ]),
  ).toBe(true);
  expect(
    requiredFieldsAreDue("CHECKOUT_INTERACTION", [
      { countryCode: "IT", selectedDeliveryOption: true },
      {},
    ]),
  ).toBe(false);
  expect(requiredFieldsAreDue("CHECKOUT_COMPLETION", [])).toBe(true);
});

test("la PEC condizionale è richiesta soltanto con Azienda compilata", () => {
  expect(pecIsRequired("required_when_company", "")).toBe(false);
  expect(pecIsRequired("required_when_company", "   ")).toBe(false);
  expect(pecIsRequired("required_when_company", "Acme S.r.l.")).toBe(true);

  const input = {
    rules: { taxCode: "unmanaged", pec: "required_when_company" } as const,
    billingCountry: "IT",
    step: "CHECKOUT_COMPLETION" as const,
    deliveryGroups: [{ countryCode: "IT" }],
    taxCode: "",
    pec: "",
  };
  expect(simulatorOutcome({ ...input, company: "" })).toBe("ready");
  expect(simulatorOutcome({ ...input, company: "Acme S.r.l." })).toBe("blocked");
  expect(simulatorOutcome({ ...input, company: "", pec: "mario@" })).toBe("blocked");
  expect(simulatorOutcome({ ...input, company: "", pec: "mario@example.com" })).toBe("ready");
});

test("il selettore degli scenari ha solo la sua etichetta, senza spiegazione", () => {
  // Decisione del 4 ottobre: la spiegazione era superflua accanto all'etichetta nativa.
  expect(texts("it").rules.simulator.scenarioLabel).toBe("Prova uno scenario");
  expect(texts("en").rules.simulator.scenarioLabel).toBe("Try a scenario");
  expect("scenarioHelp" in texts("it").rules.simulator).toBe(false);
  expect(JSON.stringify([texts("it"), texts("en")])).not.toMatch(/sintetic|synthetic/i);
});

test("cambiare una regola aggiorna la bozza", () => {
  const data = new FormData();
  data.set("taxCode", "optional_validated");
  data.set("pec", "required_validated");

  expect(
    mergeRulesFormDraft({ rules: { taxCode: "required_validated", pec: "unmanaged" } }, data),
  ).toEqual({
    rules: { taxCode: "optional_validated", pec: "required_validated" },
  });
});

test("una bozza incompleta conserva i valori precedenti", () => {
  const current = {
    rules: { taxCode: "required_validated", pec: "optional_validated" },
  } as const;
  const missing = new FormData();
  expect(mergeRulesFormDraft(current, missing)).toEqual(current);
});

test("gli indirizzi non ancora disponibili non escludono i campi fiscali presenti", () => {
  const input = {
    rules: requiredTaxCode,
    billingCountry: "IT",
    step: "CHECKOUT_COMPLETION" as const,
    deliveryGroups: [{ countryCode: "IT" }],
    taxCode: "",
    pec: "",
  };
  expect(simulatorOutcome({ ...input, billingCountry: "" })).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [] })).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [], billingCountry: "" })).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [], billingCountry: "FR" })).toBe(
    "notApplied",
  );
});

test("il simulatore distingue campi localized assenti e consegna non osservabile", () => {
  const input = {
    rules: { taxCode: "required_validated", pec: "required_validated" } as const,
    billingCountry: "IT",
    step: "CHECKOUT_INTERACTION" as const,
    deliveryGroups: [] as Array<{ countryCode?: string }>,
    taxCode: "RSSMRA85T10A562S",
    pec: "mario.rossi@example.com",
  };
  expect(simulatorOutcome({ ...input, taxCodePresent: false, pecPresent: false })).toBe(
    "notApplied",
  );
  expect(simulatorOutcome({ ...input, taxCodePresent: false })).toBe("ready");
  expect(simulatorOutcome({ ...input, pecPresent: false })).toBe("ready");
  expect(
    simulatorOutcome({
      ...input,
      step: "CHECKOUT_COMPLETION",
      deliveryGroups: [{ countryCode: "IT" }],
      taxCodePresent: false,
    }),
  ).toBe("blocked");
  expect(
    simulatorOutcome({
      ...input,
      step: "CHECKOUT_COMPLETION",
      deliveryGroups: [{ countryCode: "IT" }],
      pecPresent: false,
    }),
  ).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [{}] })).toBe("ready");
});

test("la riapplicazione conserva modifiche locali e regole remote non toccate", () => {
  const base = {
    rules: { taxCode: "optional_validated", pec: "unmanaged" },
  } as const;
  const current = {
    ...base,
    rules: { taxCode: "required_validated", pec: "optional_validated" },
  } as const;
  const local = {
    ...base,
    rules: { ...base.rules, pec: "required_validated" },
  } as const;
  expect(rebaseRulesDraft(base, local, current)).toEqual({
    rules: {
      taxCode: "required_validated",
      pec: "required_validated",
      blockAbsentWithoutDelivery: false,
      normalizeOrderFields: false,
      b2bFieldsOptional: false,
    },
  });
  expect(
    rebaseRulesDraft(
      base,
      { rules: { ...base.rules, b2bFieldsOptional: true } },
      { rules: { ...current.rules, b2bFieldsOptional: false } },
    ).rules.b2bFieldsOptional,
  ).toBe(true);
  expect(
    rebaseRulesDraft(
      base,
      { rules: { ...base.rules, blockAbsentWithoutDelivery: true } },
      { rules: { ...current.rules, blockAbsentWithoutDelivery: false } },
    ).rules.blockAbsentWithoutDelivery,
  ).toBe(true);
  expect(
    rebaseRulesDraft(base, base, {
      rules: { ...current.rules, blockAbsentWithoutDelivery: true },
    }).rules.blockAbsentWithoutDelivery,
  ).toBe(true);
  expect(
    mergeRulesFormDraft(
      { rules: { ...base.rules, blockAbsentWithoutDelivery: true } },
      new FormData(),
    ).rules.blockAbsentWithoutDelivery,
  ).toBe(true);
});

test("D-226: per un cliente B2B il simulatore rende facoltativi solo i campi obbligatori", () => {
  const rules = {
    taxCode: "required_validated",
    pec: "required_when_company",
    b2bFieldsOptional: true,
  } as const;
  expect(rulesForBuyer(rules, true)).toMatchObject({
    taxCode: "optional_validated",
    pec: "optional_validated",
  });
  expect(rulesForBuyer(rules, false)).toEqual(rules);
  expect(rulesForBuyer({ ...rules, b2bFieldsOptional: false }, true)).toMatchObject({
    taxCode: "required_validated",
    pec: "required_when_company",
  });
  expect(
    rulesForBuyer(
      { taxCode: "unmanaged", pec: "optional_validated", b2bFieldsOptional: true },
      true,
    ),
  ).toMatchObject({ taxCode: "unmanaged", pec: "optional_validated" });
});

test("D-192: il simulatore blocca i required assenti senza consegna solo con la spunta", () => {
  const input = {
    rules: { ...requiredTaxCode, blockAbsentWithoutDelivery: true },
    billingCountry: "IT",
    step: "CHECKOUT_COMPLETION" as const,
    deliveryGroups: [] as Array<{ countryCode?: string }>,
    taxCode: "",
    pec: "",
    taxCodePresent: false,
    pecPresent: false,
  };
  expect(simulatorOutcome(input)).toBe("blocked");
  expect(simulatorOutcome({ ...input, deliveryGroups: [{}] })).toBe("blocked");
  expect(simulatorOutcome({ ...input, step: "CHECKOUT_INTERACTION" })).toBe("ready");
  expect(simulatorOutcome({ ...input, billingCountry: "" })).toBe("notApplied");
  expect(simulatorOutcome({ ...input, rules: requiredTaxCode })).toBe("notApplied");
  expect(simulatorOutcome({ ...input, taxCodePresent: true, taxCode: "RSSMRA85T10A562S" })).toBe(
    "ready",
  );
});
