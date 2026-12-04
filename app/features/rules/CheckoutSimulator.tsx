import { useEffect, useReducer, useRef, useState } from "react";

import {
  isValidPec,
  isValidTaxCode,
  pecIsRequired,
  requiredFieldsAreDue,
} from "../../checkout-field-validation";
import { checkoutLabelCopy } from "../../checkout-labels/domain";
import { hasManagedField, hasRequiredField, type Messages, type Rules } from "../../config";
import { texts } from "../../i18n";
import type { Locale } from "../../i18n";
import { BrandMark } from "../../ui/ui-brand";
import { Disclosure } from "../../ui/ui-disclosure";
import { scrollRespectingMotion } from "../../ui/ui-scroll";
import {
  absentRequiredFieldsDue,
  hasVisibleFiscalFields,
  rulesForBuyer,
  simulatorDeliveryGroups,
  simulatorErrorMessage,
  simulatorException,
  simulatorFieldError,
  simulatorOutcome,
  simulatorScenarioValues,
} from "./checkout-simulator";
import type {
  SimulatorFieldError,
  SimulatorOutcome,
  SimulatorScenario,
} from "./checkout-simulator";

import "./CheckoutSimulator.css";
import { rulesException } from "./checkout-summary";
import { b2bFieldsOptional } from "./rules-form";

const outcomeTone: Record<SimulatorOutcome, "neutral" | "info" | "success" | "critical"> = {
  notApplied: "neutral",
  noChecks: "neutral",
  editing: "info",
  blocked: "critical",
  ready: "success",
};

const outcomeIcon = {
  notApplied: "globe-europe",
  noChecks: "minus-circle",
  editing: "clock",
  blocked: "alert-circle",
  ready: "check-circle",
} as const;

type SimulatorState = {
  deliveryCountry: string;
  billingCountry: string;
  company: string;
  taxCode: string;
  pec: string;
  step: "CHECKOUT_INTERACTION" | "CHECKOUT_COMPLETION";
  shippingSelected: boolean;
  mixedDelivery: boolean;
  taxCodePresent: boolean;
  pecPresent: boolean;
  b2bBuyer: boolean;
  scenario: SimulatorScenario | "";
};

const initialSimulatorState: SimulatorState = {
  deliveryCountry: "IT",
  billingCountry: "IT",
  company: "",
  taxCode: "",
  pec: "",
  step: "CHECKOUT_INTERACTION",
  shippingSelected: false,
  mixedDelivery: false,
  taxCodePresent: true,
  pecPresent: true,
  b2bBuyer: false,
  scenario: "",
};

function updateSimulatorState(current: SimulatorState, patch: Partial<SimulatorState>) {
  return { ...current, ...patch };
}

// Campi il cui errore di formato è già visibile: dopo l'uscita dal campo, «Continua» o uno
// scenario. Mentre il merchant digita la prima volta un valore incompleto non è un errore.
type TouchedFields = { taxCode: boolean; pec: boolean };
const untouchedFields: TouchedFields = { taxCode: false, pec: false };
const touchedFields: TouchedFields = { taxCode: true, pec: true };

export function CheckoutSimulator({
  locale,
  rules: configuredRules,
  messages,
}: {
  locale: Locale;
  rules: Rules;
  messages: Record<Locale, Messages>;
}) {
  const [selectedPreviewLocale, setSelectedPreviewLocale] = useState<Locale | null>(null);
  const previewLocale = selectedPreviewLocale ?? locale;
  const t = texts(previewLocale);
  const copy = t.rules.simulator;
  const [state, updateState] = useReducer(updateSimulatorState, initialSimulatorState);
  const [continueCount, setContinueCount] = useState(0);
  const [touched, setTouched] = useState(untouchedFields);
  const rootRef = useRef<HTMLDivElement>(null);
  const {
    deliveryCountry,
    billingCountry,
    company,
    taxCode,
    pec,
    step,
    shippingSelected,
    mixedDelivery,
    taxCodePresent,
    pecPresent,
    b2bBuyer,
    scenario,
  } = state;
  const b2bOption = b2bFieldsOptional(configuredRules) && hasRequiredField(configuredRules);
  const rules = rulesForBuyer(configuredRules, b2bOption && b2bBuyer);
  const previewMessages = messages[previewLocale];
  const deliveryGroups = simulatorDeliveryGroups(deliveryCountry, mixedDelivery, shippingSelected);
  const input = {
    rules,
    billingCountry,
    company,
    taxCode,
    pec,
    step,
    deliveryGroups,
    taxCodePresent,
    pecPresent,
  };
  const outcome = simulatorOutcome(input);
  const exception = outcome === "notApplied" ? simulatorException(input) : null;

  useEffect(() => {
    if (continueCount === 0) return;
    const field =
      rootRef.current?.querySelector<HTMLElement>(".checkout-simulator__missing-fields") ??
      [
        ...(rootRef.current?.querySelectorAll<HTMLElement & { error?: string }>("s-text-field") ??
          []),
      ].find((element) => element.error);
    if (!field) return;
    // L'host Polaris è `display: contents`: si fa scorrere il primo box reale del campo.
    void scrollRespectingMotion(field.shadowRoot?.firstElementChild ?? field, "center");
    field.focus({ preventScroll: true });
  }, [continueCount]);

  const applyScenario = (nextScenario: SimulatorScenario) => {
    updateState(scenarioPatch(nextScenario));
    setTouched(touchedFields);
  };

  return (
    <s-query-container>
      <div ref={rootRef} lang={previewLocale} className="checkout-simulator">
        <s-box background="transparent" border="base" borderRadius="large" overflow="hidden">
          <s-box padding="@container (inline-size > 420px) small-200, small-100">
            <div className="checkout-simulator__header">
              <BrandMark />
              <s-heading>{copy.heading}</s-heading>
              {/* La regione live resta montata: una regione nuova che nasce già piena spesso
                  non viene annunciata. Si rimonta solo il contenuto, per rilanciare l'animazione. */}
              <span
                aria-atomic="true"
                aria-live="polite"
                className="checkout-simulator__outcome"
                role="status"
              >
                <span className="cf-motion-swap" key={outcome}>
                  <s-badge tone={outcomeTone[outcome]} icon={outcomeIcon[outcome]}>
                    {copy.outcomes[outcome]}
                  </s-badge>
                </span>
              </span>
            </div>
          </s-box>

          <s-divider />

          <s-box padding="@container (inline-size > 420px) small-200, small-100">
            <s-stack direction="block" gap="base">
              <s-box background="transparent" borderRadius="base" padding="none">
                <s-stack direction="block" gap="small-200">
                  <s-stack direction="inline" gap="small-100" alignItems="center">
                    <s-icon type="location" color="subdued" />
                    <s-heading>{copy.orderContext}</s-heading>
                  </s-stack>
                  <Disclosure summary={t.rules.exceptionsHeading}>
                    <s-box paddingBlockStart="small-100">
                      <s-paragraph color="subdued">
                        {rulesException(rules, previewLocale)}
                      </s-paragraph>
                    </s-box>
                  </Disclosure>
                  <s-grid
                    gridTemplateColumns="@container (inline-size > 280px) 1fr 1fr, 1fr"
                    alignItems="end"
                    gap="small-200"
                  >
                    <SimulatorCountrySelect
                      key={`delivery-${previewLocale}`}
                      label={copy.deliveryCountry}
                      value={deliveryCountry}
                      onChange={(value) => updateState({ deliveryCountry: value })}
                      copy={copy}
                    />
                    <SimulatorCountrySelect
                      key={`billing-${previewLocale}`}
                      label={copy.billingCountry}
                      value={billingCountry}
                      onChange={(value) => updateState({ billingCountry: value })}
                      copy={copy}
                    />
                  </s-grid>
                  <Disclosure summary={copy.advanced}>
                    <s-box paddingBlockStart="small-200">
                      <s-stack direction="block" gap="small-200">
                        <s-select
                          label={copy.previewLanguage}
                          value={previewLocale}
                          onChange={(event) =>
                            setSelectedPreviewLocale(event.currentTarget.value as Locale)
                          }
                        >
                          <s-option value="it">{copy.italian}</s-option>
                          <s-option value="en">{copy.english}</s-option>
                        </s-select>
                        <s-select
                          key={`stage-${previewLocale}`}
                          label={copy.checkoutStep}
                          value={step}
                          onChange={(event) =>
                            updateState({
                              step: event.currentTarget.value as SimulatorState["step"],
                            })
                          }
                        >
                          <s-option value="CHECKOUT_INTERACTION">{copy.interaction}</s-option>
                          <s-option value="CHECKOUT_COMPLETION">{copy.completion}</s-option>
                        </s-select>
                        <s-checkbox
                          label={copy.shippingSelected}
                          checked={shippingSelected}
                          onChange={(event) =>
                            updateState({ shippingSelected: event.currentTarget.checked })
                          }
                        />
                        <s-checkbox
                          label={copy.mixedDelivery}
                          checked={mixedDelivery}
                          onChange={(event) =>
                            updateState({ mixedDelivery: event.currentTarget.checked })
                          }
                        />
                        <s-checkbox
                          label={copy.taxCodePresent}
                          checked={taxCodePresent}
                          onChange={(event) =>
                            updateState({ taxCodePresent: event.currentTarget.checked })
                          }
                        />
                        <s-checkbox
                          label={copy.pecPresent}
                          checked={pecPresent}
                          onChange={(event) =>
                            updateState({ pecPresent: event.currentTarget.checked })
                          }
                        />
                        {b2bOption ? (
                          <s-checkbox
                            label={copy.b2bBuyer}
                            checked={b2bBuyer}
                            onChange={(event) =>
                              updateState({ b2bBuyer: event.currentTarget.checked })
                            }
                          />
                        ) : null}
                      </s-stack>
                    </s-box>
                  </Disclosure>
                </s-stack>
              </s-box>

              <s-divider />

              {exception && exception !== "missingFields" ? (
                <s-paragraph>{copy.exceptions[exception]}</s-paragraph>
              ) : null}
              <SimulatorCustomerFields
                locale={previewLocale}
                rules={rules}
                configuredPecMode={configuredRules.pec}
                messages={previewMessages}
                outcome={outcome}
                requiredErrorsDue={requiredFieldsAreDue(step, deliveryGroups)}
                absentRequiredFieldsDue={absentRequiredFieldsDue(
                  rules,
                  step,
                  deliveryGroups,
                  billingCountry,
                )}
                company={company}
                taxCode={taxCode}
                pec={pec}
                taxCodePresent={taxCodePresent}
                pecPresent={pecPresent}
                touched={touched}
                onCompanyChange={(value) => updateState({ scenario: "", company: value })}
                onTaxCodeChange={(value) => {
                  updateState({ scenario: "", taxCode: value });
                }}
                onPecChange={(value) => {
                  updateState({ scenario: "", pec: value });
                }}
                onFieldBlur={(field) =>
                  setTouched((current) =>
                    current[field] ? current : { ...current, [field]: true },
                  )
                }
              />
            </s-stack>
          </s-box>

          <s-divider />

          <s-box padding="@container (inline-size > 420px) small-200, small-100">
            <div className="checkout-simulator__actions">
              <div className="checkout-simulator__secondary-actions">
                <div className="checkout-simulator__scenario">
                  <s-select
                    key={`scenario-${previewLocale}`}
                    label={copy.scenarioLabel}
                    placeholder={copy.scenarioPlaceholder}
                    value={scenario}
                    onChange={(event) =>
                      applyScenario(event.currentTarget.value as SimulatorScenario)
                    }
                  >
                    <SimulatorScenarioOptions
                      rules={rules}
                      configuredPecMode={configuredRules.pec}
                      copy={copy}
                    />
                  </s-select>
                </div>
                <s-button
                  onClick={() => {
                    updateState({
                      company: "",
                      taxCode: "",
                      pec: "",
                      scenario: "",
                    });
                    setTouched(untouchedFields);
                  }}
                >
                  {copy.clear}
                </s-button>
              </div>
              {/* BFS 4.1.1: le azioni usano le varianti Polaris, anche dentro il simulatore. */}
              <div className="checkout-simulator__continue">
                <s-button
                  variant="primary"
                  inlineSize="fill"
                  onClick={() => {
                    updateState({ step: "CHECKOUT_COMPLETION" });
                    setTouched(touchedFields);
                    setContinueCount((count) => count + 1);
                  }}
                >
                  {step === "CHECKOUT_COMPLETION" ? copy.checkAgain : copy.continue}
                </s-button>
              </div>
            </div>
          </s-box>
        </s-box>
      </div>
    </s-query-container>
  );
}

function scenarioPatch(nextScenario: SimulatorScenario): Partial<SimulatorState> {
  return {
    ...simulatorScenarioValues[nextScenario],
    scenario: nextScenario,
    deliveryCountry: "IT",
    billingCountry: "IT",
    mixedDelivery: false,
    shippingSelected: true,
    taxCodePresent: true,
    pecPresent: true,
  };
}

function SimulatorCustomerFields({
  locale,
  rules,
  configuredPecMode,
  messages,
  outcome,
  requiredErrorsDue,
  absentRequiredFieldsDue,
  company,
  taxCode,
  pec,
  taxCodePresent,
  pecPresent,
  touched,
  onCompanyChange,
  onTaxCodeChange,
  onPecChange,
  onFieldBlur,
}: {
  locale: Locale;
  rules: Rules;
  configuredPecMode: Rules["pec"];
  messages: Messages;
  outcome: SimulatorOutcome;
  requiredErrorsDue: boolean;
  absentRequiredFieldsDue: boolean;
  company: string;
  taxCode: string;
  pec: string;
  taxCodePresent: boolean;
  pecPresent: boolean;
  touched: TouchedFields;
  onCompanyChange: (value: string) => void;
  onTaxCodeChange: (value: string) => void;
  onPecChange: (value: string) => void;
  onFieldBlur: (field: keyof TouchedFields) => void;
}) {
  const t = texts(locale);
  const copy = t.rules.simulator;
  const applies = outcome !== "notApplied";
  const hasManagedFields = hasManagedField(rules);
  const showsFiscalField = hasVisibleFiscalFields(rules, taxCodePresent, pecPresent);
  const missingFields =
    applies && absentRequiredFieldsDue
      ? [
          !taxCodePresent && rules.taxCode === "required_validated"
            ? checkoutLabelCopy("taxCode", locale, rules.taxCode)
            : null,
          !pecPresent && pecIsRequired(rules.pec, company)
            ? checkoutLabelCopy("pec", locale, rules.pec)
            : null,
        ].filter((label) => label !== null)
      : [];

  return (
    <s-stack direction="block" gap="small-200">
      <s-stack direction="inline" gap="small-100" alignItems="center">
        <s-icon type="identity-card" color="subdued" />
        <s-heading>{copy.customerData}</s-heading>
      </s-stack>
      {missingFields.length > 0 ? (
        <div className="checkout-simulator__missing-fields" tabIndex={-1}>
          <s-banner tone="critical">
            <s-stack direction="block" gap="small-100">
              {missingFields.map((label) => (
                <s-paragraph key={label}>{copy.missingRequiredField(label)}</s-paragraph>
              ))}
              <s-paragraph>{copy.showMissingFields}</s-paragraph>
            </s-stack>
          </s-banner>
        </div>
      ) : null}
      {hasManagedFields ? (
        <>
          <SimulatorCompanyField
            mode={configuredPecMode}
            label={copy.company}
            value={company}
            onInput={onCompanyChange}
          />
          <SimulatorTaxCodeField
            locale={locale}
            mode={rules.taxCode}
            messages={messages}
            value={taxCode}
            present={taxCodePresent}
            applies={applies}
            requiredErrorsDue={requiredErrorsDue}
            touched={touched.taxCode}
            onInput={onTaxCodeChange}
            onBlur={() => onFieldBlur("taxCode")}
          />
          <SimulatorPecField
            locale={locale}
            mode={rules.pec}
            messages={messages}
            company={company}
            value={pec}
            present={pecPresent}
            applies={applies}
            requiredErrorsDue={requiredErrorsDue}
            touched={touched.pec}
            onInput={onPecChange}
            onBlur={() => onFieldBlur("pec")}
          />
          {!showsFiscalField && missingFields.length === 0 ? (
            <s-box background="base" borderRadius="base" padding="base">
              <s-paragraph color="subdued">{copy.noFieldsShown}</s-paragraph>
            </s-box>
          ) : null}
        </>
      ) : (
        <s-box background="base" borderRadius="base" padding="base">
          <s-paragraph color="subdued">{t.checkout.nothing}</s-paragraph>
        </s-box>
      )}
    </s-stack>
  );
}

function SimulatorTaxCodeField({
  locale,
  mode,
  messages,
  value,
  present,
  applies,
  requiredErrorsDue,
  touched,
  onInput,
  onBlur,
}: {
  locale: Locale;
  mode: Rules["taxCode"];
  messages: Messages;
  value: string;
  present: boolean;
  applies: boolean;
  requiredErrorsDue: boolean;
  touched: boolean;
  onInput: (value: string) => void;
  onBlur: () => void;
}) {
  if (mode === "unmanaged" || !present) return null;
  const problem = applies ? simulatorFieldError(mode, value, isValidTaxCode) : null;
  return (
    <s-text-field
      label={checkoutLabelCopy("taxCode", locale, mode)!}
      value={value}
      required={applies && mode === "required_validated"}
      error={simulatorErrorMessage(
        messages,
        "taxCode",
        problem,
        revealsError(problem, touched, requiredErrorsDue),
        value,
        locale,
      )}
      onInput={(event) => onInput(event.currentTarget.value)}
      onBlur={onBlur}
    />
  );
}

function SimulatorPecField({
  locale,
  mode,
  messages,
  company,
  value,
  present,
  applies,
  requiredErrorsDue,
  touched,
  onInput,
  onBlur,
}: {
  locale: Locale;
  mode: Rules["pec"];
  messages: Messages;
  company: string;
  value: string;
  present: boolean;
  applies: boolean;
  requiredErrorsDue: boolean;
  touched: boolean;
  onInput: (value: string) => void;
  onBlur: () => void;
}) {
  if (mode === "unmanaged" || !present) return null;
  const required = applies && pecIsRequired(mode, company);
  const problem = applies ? simulatorFieldError(mode, value, isValidPec, required) : null;
  return (
    <s-text-field
      label={checkoutLabelCopy("pec", locale, mode)!}
      value={value}
      required={required}
      error={simulatorErrorMessage(
        messages,
        "pec",
        problem,
        revealsError(problem, touched, requiredErrorsDue),
        value,
        locale,
      )}
      onInput={(event) => onInput(event.currentTarget.value)}
      onBlur={onBlur}
    />
  );
}

// Il formato errato si mostra dopo l'interazione; il campo obbligatorio vuoto quando il
// checkout lo segnalerebbe. Un valore che torna valido toglie subito l'errore.
function revealsError(problem: SimulatorFieldError, touched: boolean, requiredErrorsDue: boolean) {
  return problem === "invalid" ? touched : requiredErrorsDue;
}

function SimulatorCompanyField({
  mode,
  label,
  value,
  onInput,
}: {
  mode: Rules["pec"];
  label: string;
  value: string;
  onInput: (value: string) => void;
}) {
  if (mode !== "required_when_company") return null;
  return (
    <s-text-field
      label={label}
      value={value}
      onInput={(event) => onInput(event.currentTarget.value)}
    />
  );
}

function SimulatorScenarioOptions({
  rules,
  configuredPecMode,
  copy,
}: {
  rules: Rules;
  configuredPecMode: Rules["pec"];
  copy: ReturnType<typeof texts>["rules"]["simulator"];
}) {
  return (
    <>
      <s-option value="valid">{copy.scenarios.valid}</s-option>
      {rules.taxCode === "unmanaged" ? null : (
        <s-option value="invalidTaxCode">{copy.scenarios.invalidTaxCode}</s-option>
      )}
      {rules.taxCode === "unmanaged" ? null : (
        <>
          <s-option value="numericTaxCode">{copy.scenarios.numericTaxCode}</s-option>
          <s-option value="omocodiaTaxCode">{copy.scenarios.omocodiaTaxCode}</s-option>
        </>
      )}
      {rules.pec === "unmanaged" ? null : (
        <s-option value="invalidPec">{copy.scenarios.invalidPec}</s-option>
      )}
      {configuredPecMode === "required_when_company" ? (
        <s-option value="companyWithoutPec">{copy.scenarios.companyWithoutPec}</s-option>
      ) : null}
      <s-option value="empty">{copy.scenarios.empty}</s-option>
    </>
  );
}

function SimulatorCountrySelect({
  label,
  value,
  onChange,
  copy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  copy: ReturnType<typeof texts>["rules"]["simulator"];
}) {
  return (
    <s-select
      label={label}
      value={value || "unknown"}
      onChange={(event) =>
        onChange(event.currentTarget.value === "unknown" ? "" : event.currentTarget.value)
      }
    >
      <s-option value="unknown">{copy.unknownCountry}</s-option>
      <s-option value="IT">{copy.countries.IT}</s-option>
      <s-option value="FR">{copy.countries.FR}</s-option>
      <s-option value="DE">{copy.countries.DE}</s-option>
    </s-select>
  );
}
