import { hasRequiredField, type Rules } from "../../config";
import { texts, type Locale } from "../../i18n";

type CheckoutStatus = "active" | "disabled" | "lapsed";

export const validationStatus = (enabled: boolean, entitled: boolean): CheckoutStatus =>
  !enabled ? "disabled" : entitled ? "active" : "lapsed";

export function describeCheckout(
  { rules, status }: { rules: Rules; status: CheckoutStatus },
  locale: Locale,
) {
  const t = texts(locale).checkout;
  const lines: string[] = [];

  if (rules.taxCode === "required_validated") lines.push(t.taxCodeRequired);
  else if (rules.taxCode === "optional_validated") lines.push(t.taxCodeOptional);

  if (rules.pec === "required_validated") lines.push(t.pecRequired);
  else if (rules.pec === "required_when_company") lines.push(t.pecRequiredWhenCompany);
  else if (rules.pec === "optional_validated") lines.push(t.pecOptional);

  if (!lines.length) return [t.nothing];

  if (rules.b2bFieldsOptional === true && hasRequiredField(rules)) lines.push(t.b2bOptional);
  if (status !== "active") lines.push(status === "lapsed" ? t.lapsed : t.disabled);
  return lines;
}

export function rulesException(rules: Rules, locale: Locale) {
  const t = texts(locale).rules;
  return rules.blockAbsentWithoutDelivery === true && hasRequiredField(rules)
    ? t.exceptionsBlockingAbsent
    : t.exceptions[0];
}

// In Home una sola frase dice che cosa succede all'ordine con la combinazione salvata.
export function summariseCheckout(
  { rules, status }: { rules: Rules; status: CheckoutStatus },
  locale: Locale,
) {
  const t = texts(locale).checkout;
  const required = fieldSet(rules, "required_validated");
  const optional = fieldSet(rules, "optional_validated");
  const sentences: string[] = [];

  if (required) sentences.push(t.summaryRequired[required]);
  if (rules.pec === "required_when_company") {
    sentences.push(required ? t.summaryCompanyPec.also : t.summaryCompanyPec.alone);
  }
  if (optional) sentences.push(t.summaryOptional[optional]);
  if (!sentences.length) return [t.nothing];

  const lines = [sentences.join(" ")];
  if (status !== "active") lines.push(status === "lapsed" ? t.lapsed : t.disabled);
  return lines;
}

// La conferma di disattivazione dice che cosa il cliente potrà fare senza le regole salvate.
export function deactivationConsequence(rules: Rules, locale: Locale) {
  const t = texts(locale).home.deactivateConsequence;
  const required = fieldSet(rules, "required_validated");
  const optional = fieldSet(rules, "optional_validated");
  const sentences: string[] = [];

  if (required) sentences.push(t.required[required]);
  if (rules.pec === "required_when_company") {
    sentences.push(sentences.length ? t.companyPec.next : t.companyPec.first);
  }
  if (optional) sentences.push((sentences.length ? t.optional.next : t.optional.first)[optional]);
  // La conseguenza e la rassicurazione stanno in due paragrafi distinti della conferma.
  return [sentences.join(" "), t.kept];
}

function fieldSet(rules: Rules, mode: "required_validated" | "optional_validated") {
  const taxCode = rules.taxCode === mode;
  const pec = rules.pec === mode;
  return taxCode && pec ? "both" : taxCode ? "taxCode" : pec ? "pec" : null;
}

// La forma breve tiene il badge leggibile anche a 320 px.
export function pecModeBadgeText(mode: Rules["pec"], t: ReturnType<typeof texts>) {
  return mode === "required_when_company" ? t.home.pecRequiredForCompanies : t.rules.pec[mode];
}

export function homeCheckoutSummary(
  { rules, status }: { rules: Rules; status: CheckoutStatus },
  locale: Locale,
) {
  if (status === "active") return summariseCheckout({ rules, status }, locale)[0];
  const t = texts(locale).checkout;
  return status === "lapsed" ? t.lapsed : t.disabled;
}
