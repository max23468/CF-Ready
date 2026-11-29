import type { PecRuleMode } from "./config";

// Codice condiviso fra la Function e il simulatore merchant: l'anteprima deve applicare gli
// stessi controlli formali che verranno eseguiti nel checkout, senza conservarne i valori.
const omocodiaDigits: Record<string, string> = {
  L: "0",
  M: "1",
  N: "2",
  P: "3",
  Q: "4",
  R: "5",
  S: "6",
  T: "7",
  U: "8",
  V: "9",
};

const oddValues: Record<string, number> = {
  0: 1,
  1: 0,
  2: 5,
  3: 7,
  4: 9,
  5: 13,
  6: 15,
  7: 17,
  8: 19,
  9: 21,
  A: 1,
  B: 0,
  C: 5,
  D: 7,
  E: 9,
  F: 13,
  G: 15,
  H: 17,
  I: 19,
  J: 21,
  K: 2,
  L: 4,
  M: 18,
  N: 20,
  O: 11,
  P: 3,
  Q: 6,
  R: 8,
  S: 12,
  T: 14,
  U: 16,
  V: 10,
  W: 22,
  X: 25,
  Y: 24,
  Z: 23,
};

type TaxCodeDiagnostic = "valid" | "length" | "characters" | "date_structure" | "check_character";
type PecDiagnostic = "valid" | "length" | "spaces" | "at_sign" | "local_part" | "domain";

type CheckoutDeliveryContext = {
  countryCode?: string | null;
  selectedDeliveryOption?: boolean;
};

export function checkoutCountryApplies(
  billingCountry: string | null | undefined,
  deliveryGroups: readonly CheckoutDeliveryContext[],
) {
  if (billingCountry && billingCountry !== "IT") return false;
  const countries = deliveryGroups.flatMap(({ countryCode }) => (countryCode ? [countryCode] : []));
  return countries.length === 0 || countries.includes("IT");
}

// D-028 e D-192: i campi assenti bloccano con consegna italiana oppure, su scelta del
// merchant, senza Paese di consegna e con fatturazione esplicitamente italiana.
export function absentFieldsBlockOrder(
  blockAbsentWithoutDelivery: boolean | undefined,
  deliveryGroups: readonly CheckoutDeliveryContext[],
  billingCountry: string | null | undefined,
) {
  return (
    deliveryGroups.some(({ countryCode }) => countryCode === "IT") ||
    (blockAbsentWithoutDelivery === true &&
      deliveryGroups.every(({ countryCode }) => !countryCode) &&
      billingCountry === "IT")
  );
}

export function pecIsRequired(mode: PecRuleMode, company: string) {
  return (
    mode === "required_validated" || (mode === "required_when_company" && company.trim() !== "")
  );
}

// D-226: nei checkout di un account aziendale Shopify, se il merchant lo sceglie, i campi
// obbligatori diventano facoltativi; un valore compilato resta validato.
export function ruleForBuyer<Mode extends PecRuleMode>(
  mode: Mode,
  requiredFieldsOptional: boolean,
): Mode | "optional_validated" {
  return requiredFieldsOptional &&
    (mode === "required_validated" || mode === "required_when_company")
    ? "optional_validated"
    : mode;
}

export function requiredFieldsAreDue(
  step: "CHECKOUT_INTERACTION" | "CHECKOUT_COMPLETION",
  deliveryGroups: readonly CheckoutDeliveryContext[],
) {
  if (step === "CHECKOUT_COMPLETION") return true;
  return (
    deliveryGroups.length > 0 &&
    deliveryGroups.every(({ countryCode }) => Boolean(countryCode)) &&
    deliveryGroups.some(({ countryCode }) => countryCode === "IT") &&
    deliveryGroups
      .filter(({ countryCode }) => countryCode === "IT")
      .every(({ selectedDeliveryOption }) => selectedDeliveryOption === true)
  );
}

export function diagnoseTaxCode(rawValue: string): TaxCodeDiagnostic {
  const value = rawValue.trim().toUpperCase();
  if (value.length !== 11 && value.length !== 16) return "length";
  if (value.length === 11) {
    if (!/^\d+$/.test(value)) return "characters";
    if (value === "00000000000") return "check_character";

    let sum = 0;
    for (let index = 0; index < 10; index += 1) {
      let digit = value.charCodeAt(index) - 48;
      if (index % 2 === 1) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
    }
    return value.charCodeAt(10) - 48 === (10 - (sum % 10)) % 10 ? "valid" : "check_character";
  }
  if (!/^[A-Z0-9]+$/.test(value)) return "characters";
  if (
    !/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(
      value,
    )
  ) {
    return "date_structure";
  }

  const decoded = value
    .split("")
    .map((character, index) =>
      [6, 7, 9, 10, 12, 13, 14].includes(index)
        ? (omocodiaDigits[character] ?? character)
        : character,
    );
  const month = "ABCDEHLMPRST".indexOf(decoded[8]);
  const encodedDay = Number(decoded[9] + decoded[10]);
  const day = encodedDay > 40 ? encodedDay - 40 : encodedDay;
  const maxDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (
    month < 0 ||
    encodedDay === 0 ||
    (encodedDay > 31 && encodedDay < 41) ||
    encodedDay > 71 ||
    day > maxDays[month]
  ) {
    return "date_structure";
  }

  const checksum = value
    .slice(0, 15)
    .split("")
    .reduce((sum, character, index) => {
      if (index % 2 === 0) return sum + oddValues[character];
      return sum + (/\d/.test(character) ? Number(character) : character.charCodeAt(0) - 65);
    }, 0);

  return value[15] === String.fromCharCode(65 + (checksum % 26)) ? "valid" : "check_character";
}

export function isValidTaxCode(rawValue: string): boolean {
  return diagnoseTaxCode(rawValue) === "valid";
}

// Frase fissa aggiunta al messaggio del merchant per un Codice Fiscale rifiutato: indica al
// cliente la causa formale senza sostituire il testo personalizzato né attestarne l'identità.
const taxCodeHints = {
  it: {
    vatPrefix: "Sembra una Partita IVA: inserisci il Codice Fiscale senza il prefisso IT.",
    separators: "Scrivilo senza spazi, punti o trattini.",
    length: "Controlla di aver scritto il Codice Fiscale per intero.",
    characters: "Usa solo lettere e numeri.",
    date_structure: "Controlla l’ordine di lettere e numeri e la data di nascita.",
    check_character: "Controlla ogni carattere: l’ultimo non corrisponde agli altri.",
  },
  en: {
    vatPrefix: "This looks like a VAT number: enter the tax code without the IT prefix.",
    separators: "Enter it without spaces, dots, or hyphens.",
    length: "Make sure you entered your full Italian tax code.",
    characters: "Use only letters and numbers.",
    date_structure: "Check the order of letters and numbers and the date of birth.",
    check_character: "Check each character: the last one does not match the others.",
  },
} as const;

// Chiamata soltanto per un valore già rifiutato da `isValidTaxCode`.
export function taxCodeHint(rawValue: string, language: "it" | "en"): string {
  const compact = rawValue
    .trim()
    .toUpperCase()
    .replace(/[\s.-]/g, "");
  const hints = taxCodeHints[language];
  if (/^IT\d{11}$/.test(compact)) return hints.vatPrefix;
  if (isValidTaxCode(compact)) return hints.separators;
  return hints[diagnoseTaxCode(rawValue) as Exclude<TaxCodeDiagnostic, "valid">];
}

export function invalidTaxCodeMessage(message: string, rawValue: string, language: "it" | "en") {
  return `${message} ${taxCodeHint(rawValue, language)}`;
}

export function diagnosePec(rawValue: string): PecDiagnostic {
  const value = rawValue.trim();
  if (value.length > 254) return "length";
  if (/\s/.test(value)) return "spaces";

  const parts = value.split("@");
  if (parts.length !== 2) return "at_sign";
  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    !/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return "local_part";
  }

  const labels = domain.split(".");
  return domain.length <= 253 &&
    labels.length >= 2 &&
    labels.every(
      (label) =>
        label.length > 0 && label.length <= 63 && /^[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?$/i.test(label),
    )
    ? "valid"
    : "domain";
}

export const pecHints = {
  it: {
    length: "L’indirizzo deve avere al massimo 254 caratteri.",
    spaces: "Scrivi l’indirizzo senza spazi.",
    at_sign: "Inserisci una sola @ tra il nome e il dominio.",
    local_part:
      "Controlla il testo prima di @: non può essere vuoto né iniziare o finire con un punto o contenere punti consecutivi.",
    domain: "Controlla il dominio dopo @, per esempio pec.example.it.",
  },
  en: {
    length: "The address must contain at most 254 characters.",
    spaces: "Enter the address without spaces.",
    at_sign: "Enter one @ between the name and the domain.",
    local_part:
      "Check the text before @: it cannot be empty, start or end with a dot, or contain consecutive dots.",
    domain: "Check the domain after @, for example pec.example.it.",
  },
} as const;

export function invalidPecMessage(message: string, rawValue: string, language: "it" | "en") {
  const diagnostic = diagnosePec(rawValue);
  return diagnostic === "valid" ? message : `${message} ${pecHints[language][diagnostic]}`;
}

export function isValidPec(rawValue: string): boolean {
  return diagnosePec(rawValue) === "valid";
}
