import {
  absentFieldsBlockOrder,
  checkoutCountryApplies,
  pecIsRequired,
  invalidPecMessage,
  invalidTaxCodeMessage,
  isValidPec,
  isValidTaxCode,
  requiredFieldsAreDue,
  ruleForBuyer,
} from "../../checkout-field-validation";
import type { Messages, Rules } from "../../config";

// D-226: il simulatore applica a un cliente B2B le stesse modalità che vedrà la Function.
export function rulesForBuyer(rules: Rules, businessBuyer: boolean): Rules {
  const optional = rules.b2bFieldsOptional === true && businessBuyer;
  return {
    ...rules,
    taxCode: ruleForBuyer(rules.taxCode, optional),
    pec: ruleForBuyer(rules.pec, optional),
  };
}

export type SimulatorFieldError = "required" | "invalid" | null;
export type SimulatorOutcome =
  | "notApplied"
  | "noChecks"
  | "editing"
  | "blocked"
  | "blockedByShopify"
  | "ready";
export type SimulatorScenario =
  | "valid"
  | "invalidTaxCode"
  | "invalidPec"
  | "numericTaxCode"
  | "omocodiaTaxCode"
  | "companyWithoutPec"
  | "empty";

export const simulatorScenarioValues: Record<
  SimulatorScenario,
  { company: string; taxCode: string; pec: string }
> = {
  valid: { company: "Acme S.r.l.", taxCode: "RSSMRA85T10A562S", pec: "mario.rossi@example.com" },
  invalidTaxCode: {
    company: "Acme S.r.l.",
    taxCode: "RSSMRA85T10A562A",
    pec: "mario.rossi@example.com",
  },
  invalidPec: { company: "Acme S.r.l.", taxCode: "RSSMRA85T10A562S", pec: "mario.rossi@" },
  numericTaxCode: {
    company: "Acme S.r.l.",
    taxCode: "12345678903",
    pec: "mario.rossi@example.com",
  },
  omocodiaTaxCode: {
    company: "Acme S.r.l.",
    taxCode: "AAAAAAL0A01A000K",
    pec: "mario.rossi@example.com",
  },
  companyWithoutPec: { company: "Acme S.r.l.", taxCode: "RSSMRA85T10A562S", pec: "" },
  empty: { company: "", taxCode: "", pec: "" },
};

// D-215: dal 6 novembre 2026 il campo nativo di Shopify accetta solo la struttura ordinaria a
// 16 caratteri, prima della Function. Il simulatore lo segnala per i codici che CF Ready accetta
// (11 cifre, omocodia) ma che il checkout reale oggi blocca; la Function non cambia.
const shopifyNativeTaxCodePattern = /^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/;

export function shopifyRejectsValidTaxCode(value: string) {
  return (
    isValidTaxCode(value) &&
    !shopifyNativeTaxCodePattern.test(value.replace(/\s/g, "").toUpperCase())
  );
}

export function simulatorFieldError(
  mode: Rules["taxCode"] | Rules["pec"],
  value: string,
  validate: (value: string) => boolean,
  required = mode === "required_validated",
): SimulatorFieldError {
  const normalized = value.trim();
  if (!normalized) return required ? "required" : null;
  return validate(normalized) ? null : "invalid";
}

export function simulatorOutcome({
  rules,
  billingCountry,
  company,
  taxCode,
  pec,
  step,
  deliveryGroups,
  taxCodePresent = true,
  pecPresent = true,
}: SimulatorInput): SimulatorOutcome {
  if (
    simulatorException({
      rules,
      billingCountry,
      company,
      deliveryGroups,
      taxCodePresent,
      pecPresent,
    })
  ) {
    return "notApplied";
  }
  if (rules.taxCode === "unmanaged" && rules.pec === "unmanaged") return "noChecks";
  if (rules.taxCode !== "unmanaged" && taxCodePresent && shopifyRejectsValidTaxCode(taxCode)) {
    return "blockedByShopify";
  }

  const checkRequiredEmpty = requiredFieldsAreDue(step, deliveryGroups);
  const absentRequiredField = absentRequiredFieldsDue(rules, step, deliveryGroups, billingCountry);
  const problems = [
    rules.taxCode === "unmanaged"
      ? null
      : taxCodePresent || absentRequiredField
        ? simulatorFieldError(
            rules.taxCode,
            taxCodePresent ? taxCode : "",
            isValidTaxCode,
            rules.taxCode === "required_validated",
          )
        : null,
    rules.pec === "unmanaged"
      ? null
      : pecPresent || absentRequiredField
        ? simulatorFieldError(
            rules.pec,
            pecPresent ? pec : "",
            isValidPec,
            pecIsRequired(rules.pec, company ?? ""),
          )
        : null,
  ];
  if (
    problems.some(
      (problem) => problem === "invalid" || (problem === "required" && checkRequiredEmpty),
    )
  ) {
    return "blocked";
  }
  return problems.includes("required") ? "editing" : "ready";
}

type SimulatorInput = {
  rules: Rules;
  billingCountry: string;
  company?: string;
  taxCode: string;
  pec: string;
  step: "CHECKOUT_INTERACTION" | "CHECKOUT_COMPLETION";
  deliveryGroups: readonly { countryCode?: string | null; selectedDeliveryOption?: boolean }[];
  taxCodePresent?: boolean;
  pecPresent?: boolean;
};

export function simulatorDeliveryGroups(
  deliveryCountry: string,
  mixedDelivery: boolean,
  shippingSelected: boolean,
) {
  return [
    ...(deliveryCountry
      ? [{ countryCode: deliveryCountry, selectedDeliveryOption: shippingSelected }]
      : []),
    ...(mixedDelivery ? [{ countryCode: "FR", selectedDeliveryOption: shippingSelected }] : []),
  ];
}

export function hasVisibleFiscalFields(rules: Rules, taxCodePresent: boolean, pecPresent: boolean) {
  return (
    (rules.taxCode !== "unmanaged" && taxCodePresent) || (rules.pec !== "unmanaged" && pecPresent)
  );
}

export function simulatorException({
  rules,
  billingCountry,
  company = "",
  deliveryGroups,
  taxCodePresent = true,
  pecPresent = true,
}: Pick<
  SimulatorInput,
  "rules" | "billingCountry" | "company" | "deliveryGroups" | "taxCodePresent" | "pecPresent"
>) {
  if (billingCountry && billingCountry !== "IT") return "foreignBilling";
  if (!checkoutCountryApplies(billingCountry, deliveryGroups)) return "foreignDelivery";
  if (rules.taxCode === "unmanaged" && rules.pec === "unmanaged") return null;
  if (hasVisibleFiscalFields(rules, taxCodePresent, pecPresent)) return null;
  const canBlockAbsent =
    (rules.taxCode === "required_validated" || pecIsRequired(rules.pec, company)) &&
    absentFieldsBlockOrder(rules.blockAbsentWithoutDelivery, deliveryGroups, billingCountry);
  return canBlockAbsent ? null : "missingFields";
}

type SimulatorDeliveryGroups = readonly { countryCode?: string | null }[];

export function absentRequiredFieldsDue(
  rules: Rules,
  step: "CHECKOUT_INTERACTION" | "CHECKOUT_COMPLETION",
  deliveryGroups: SimulatorDeliveryGroups,
  billingCountry: string,
) {
  return (
    step === "CHECKOUT_COMPLETION" &&
    absentFieldsBlockOrder(rules.blockAbsentWithoutDelivery, deliveryGroups, billingCountry)
  );
}

export function simulatorErrorMessage(
  messages: Messages,
  field: "taxCode" | "pec",
  problem: SimulatorFieldError,
  revealErrors: boolean,
  value = "",
  language: "it" | "en" = "en",
): string | undefined {
  if (!revealErrors || !problem) return undefined;
  if (field === "taxCode") {
    return problem === "required"
      ? messages.taxCodeRequired
      : invalidTaxCodeMessage(messages.taxCodeInvalid, value, language);
  }
  return problem === "required"
    ? messages.pecRequired
    : invalidPecMessage(messages.pecInvalid, value, language);
}
