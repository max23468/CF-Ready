import { boundary } from "@shopify/shopify-app-react-router/server";
import { useEffect, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { data, useActionData, useFetcher, useLoaderData } from "react-router";

import { authenticateAdminTimed } from "../admin-auth.server";
import { APP_ROUTES } from "../app-routes";
import { observedLabelForSlot } from "../checkout-labels/domain";
import type { CheckoutLabelsSnapshot } from "../checkout-labels/domain";
import {
  MESSAGE_KEYS,
  MESSAGE_MAX_LENGTH,
  messageAppears,
  readConfig,
  validateMessages,
} from "../config";
import type { CheckoutConfig } from "../config";
import { databaseContext } from "../context.server";
import { ConfigConflict, ConfigSaveError } from "../features/ConfigConflict";
import {
  CheckoutErrorPreview,
  CustomerMessagesPreview,
} from "../features/messages/CustomerMessagesPreview";
import {
  messageField,
  proposedFieldLabel,
  type MessageKey,
} from "../features/messages/message-fields";
import { UncontrolledMessageTextArea } from "../features/messages/UncontrolledMessageTextArea";
import { MESSAGES_SAVE_BAR, useMessagesDraft } from "../features/messages/use-messages-draft";
import {
  isCheckoutLabelsRead,
  RULES_INTENTS,
  type CheckoutLabelsLoadAction,
} from "../features/rules/rules-intents";
import { resolveLocale, texts } from "../i18n";
import type { Locale } from "../i18n";
import { skipRevalidationWhenLeaving, useSavedData } from "../revalidation";
import { createServerTiming } from "../server-timing.server";
import { PageWithAside } from "../ui/ui-page";
import { SaveBar } from "../ui/ui-save-bar";
import { observedConfigHash } from "../validation/domain";
import { readOwnValidation } from "../validation/shopify.server";
import { saveValidationConfig } from "../validation/write.server";

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
  const timing = createServerTiming();
  const { admin } = await authenticateAdminTimed(request, context, timing);
  const validation = await timing.measure("shopify_context", () => readOwnValidation(admin));
  const config = readConfig(validation?.metafield?.jsonValue);

  return data(
    {
      locale: resolveLocale(request),
      configHash: await observedConfigHash(validation),
      messages: config.messages,
      rules: config.rules,
    },
    { headers: { "Server-Timing": timing.header() } },
  );
};

export const headers: HeadersFunction = (args) => boundary.headers(args);

export const shouldRevalidate: ShouldRevalidateFunction = (args) => {
  if (isCheckoutLabelsRead(args.actionResult)) return false;
  return skipRevalidationWhenLeaving(args);
};

export const action = async ({ request, context }: ActionFunctionArgs) => {
  const timing = createServerTiming();
  const { admin, session } = await authenticateAdminTimed(request, context, timing);
  const form = Object.fromEntries(await request.formData());
  const validated = validateMessages(form);
  if ("problem" in validated)
    return data(
      { ok: false as const, problem: validated.problem },
      { headers: { "Server-Timing": timing.header() } },
    );

  const result = await saveValidationConfig(admin, context.get(databaseContext), session.shop, {
    update: { messages: validated.messages },
    expectedHash: (form.configHash as string) || null,
    timing,
  });

  return data(
    result.ok
      ? { ok: true as const, saved: result.saved }
      : { ok: false as const, errorCode: result.errorCode },
    {
      headers: { "Server-Timing": timing.header() },
    },
  );
};

const MESSAGE_GROUPS = (["taxCode", "pec"] as const).map((field) => ({
  field,
  keys: MESSAGE_KEYS.filter((key) => messageField(key) === field),
}));

function rowsFor(text: string) {
  return Math.max(
    2,
    text
      .split(/\r\n|\r|\n/)
      .reduce((rows, line) => rows + Math.max(1, Math.ceil((line.length + 1) / 45)), 0),
  );
}

export default function CustomerMessages() {
  const loaded = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const saved = useSavedData(loaded, result?.ok ? result.saved : undefined);
  const labelsFetcher = useFetcher<CheckoutLabelsLoadAction>();
  const labelLoadStarted = useRef(false);
  const {
    draft,
    busy,
    conflict,
    errorCode,
    problem,
    activeLocale,
    setActiveLocale,
    selectedKey,
    setSelectedKey,
    mounted,
    readDraft,
    save,
    discard,
    reapply,
    restore,
  } = useMessagesDraft(saved, result);
  const t = texts(saved.locale);

  useEffect(() => {
    if (labelLoadStarted.current) return;
    labelLoadStarted.current = true;
    void labelsFetcher.submit(
      {
        intent: RULES_INTENTS.loadCheckoutLabels,
        taxCode: saved.rules.taxCode,
        pec: saved.rules.pec,
      },
      { method: "post", action: APP_ROUTES.rules },
    );
  }, [labelsFetcher, saved.rules]);

  const labelSnapshot = labelsFetcher.data?.ok ? labelsFetcher.data.loaded.snapshot : null;
  const labelsPending = !labelsFetcher.data;
  const fieldLabelFor = (key: MessageKey) => ({
    ...messageFieldLabel(t, saved.rules, activeLocale, key, labelSnapshot),
    pending: labelsPending,
  });

  return (
    <form className="customer-messages-page" onInput={readDraft}>
      <PageWithAside
        heading={t.messages.heading}
        aside={<MessageVisibilityAside t={t} rules={saved.rules} />}
      >
        {conflict ? (
          <ConfigConflict
            locale={saved.locale}
            busy={busy}
            onReapply={reapply}
            onDiscard={discard}
            rows={(["it", "en"] as const).flatMap((locale) =>
              MESSAGE_KEYS.map((key) => ({
                label: `${t.messages[key]} (${t.rules.labels.languageNames[locale]})`,
                current: saved.messages[locale][key],
                draft: draft[locale][key],
              })),
            )}
          />
        ) : null}
        <ConfigSaveError errors={t.errors} errorCode={errorCode} conflict={conflict} />

        <SaveBar
          id={MESSAGES_SAVE_BAR}
          locale={saved.locale}
          busy={busy}
          conflict={conflict}
          onSave={save}
          onDiscard={discard}
        />

        <MessagesEditor
          t={t}
          activeLocale={activeLocale}
          setActiveLocale={setActiveLocale}
          fieldLabelFor={fieldLabelFor}
          draft={draft}
          selectedKey={selectedKey}
          setSelectedKey={setSelectedKey}
          mounted={mounted}
          problem={problem}
        />

        <RestoreMessageModals t={t} restore={restore} activeLocale={activeLocale} />
      </PageWithAside>
    </form>
  );
}

type MessagesCopy = ReturnType<typeof texts>;
type MessagesData = ReturnType<typeof useLoaderData<typeof loader>>;

function MessagesEditor({
  t,
  activeLocale,
  setActiveLocale,
  fieldLabelFor,
  draft,
  selectedKey,
  setSelectedKey,
  mounted,
  problem,
}: {
  t: MessagesCopy;
  activeLocale: Locale;
  setActiveLocale: (locale: Locale) => void;
  fieldLabelFor: (key: MessageKey) => { label: string; observed: boolean; pending: boolean };
  draft: CheckoutConfig["messages"];
  selectedKey: MessageKey;
  setSelectedKey: (key: MessageKey) => void;
  mounted: Record<string, number>;
  problem: { locale: Locale; key: MessageKey } | undefined;
}) {
  const previewField = fieldLabelFor(selectedKey);
  // Un campo si giudica quando il merchant lo lascia: mentre scrive non vede errori, e
  // tornando nel campo per correggere l'errore sparisce fino all'uscita successiva.
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [visitedFields, setVisitedFields] = useState<ReadonlySet<string>>(() => new Set());
  const leaveField = (name: string) => {
    setFocusedField((current) => (current === name ? null : current));
    setVisitedFields((current) => (current.has(name) ? current : new Set(current).add(name)));
  };
  return (
    <div className="customer-messages-editor">
      <s-section heading={t.messages.editorHeading}>
        <s-stack direction="block" gap="base">
          <s-link href={APP_ROUTES.rules}>{t.messages.manageLabels}</s-link>
          <s-select
            label={t.messages.languageSelector}
            value={activeLocale}
            onChange={(event) => setActiveLocale(event.currentTarget.value as Locale)}
          >
            <s-option value="it">{t.messages.italian}</s-option>
            <s-option value="en">{t.messages.english}</s-option>
          </s-select>
          <s-paragraph color="subdued">{t.messages.previewHint}</s-paragraph>
          <CustomerMessagesPreview
            activeLocale={activeLocale}
            fieldLabel={previewField.label}
            fieldLabelHeading={
              previewField.pending
                ? undefined
                : previewField.observed
                  ? t.messages.previewCurrentFieldLabel
                  : t.messages.previewProposedFieldLabel
            }
            heading={t.messages.previewHeading}
            message={draft[activeLocale][selectedKey]}
            messageKey={selectedKey}
            selectedLabel={t.messages[selectedKey]}
          />
          <div>
            <s-query-container>
              <s-grid
                gridTemplateColumns="@container (inline-size > 560px) 1fr 1fr, 1fr"
                gap="base"
                alignItems="start"
              >
                {MESSAGE_GROUPS.map(({ field, keys }) => (
                  <s-stack key={field} direction="block" gap="base">
                    {keys.map((key) => {
                      const value = draft[activeLocale][key];
                      const name = `${activeLocale}.${key}`;
                      const rejected = problem?.locale === activeLocale && problem.key === key;
                      const invalid =
                        focusedField === name
                          ? undefined
                          : value.trim().length > MESSAGE_MAX_LENGTH
                            ? t.messages.tooLong
                            : rejected || (visitedFields.has(name) && !value.trim())
                              ? t.messages.empty
                              : undefined;
                      return (
                        <s-stack key={key} direction="block" gap="small-100">
                          <UncontrolledMessageTextArea
                            key={`${activeLocale}-${mounted[`${activeLocale}.${key}`] ?? 0}`}
                            initialValue={value}
                            label={t.messages[key]}
                            name={name}
                            rows={rowsFor(value)}
                            details={t.messages.counter(value.length)}
                            error={invalid}
                            onFocus={() => {
                              setSelectedKey(key);
                              setFocusedField(name);
                            }}
                            onBlur={() => leaveField(name)}
                          />
                          <div>
                            <s-button
                              variant="tertiary"
                              accessibilityLabel={`${t.messages.resetOne} · ${t.messages[key]}`}
                              commandFor={`restore-${activeLocale}-${key}`}
                              command="--show"
                            >
                              {t.messages.resetOne}
                            </s-button>
                          </div>
                          <div className="customer-messages-preview__local">
                            <s-box background="subdued" borderRadius="base" padding="base">
                              <s-stack direction="block" gap="small-100">
                                {!fieldLabelFor(key).pending ? (
                                  <s-text color="subdued">
                                    {fieldLabelFor(key).observed
                                      ? t.messages.previewCurrentFieldLabel
                                      : t.messages.previewProposedFieldLabel}
                                  </s-text>
                                ) : null}
                                <CheckoutErrorPreview
                                  locale={activeLocale}
                                  label={fieldLabelFor(key).label}
                                  message={value}
                                  messageKey={key}
                                />
                              </s-stack>
                            </s-box>
                          </div>
                        </s-stack>
                      );
                    })}
                  </s-stack>
                ))}
              </s-grid>
            </s-query-container>
          </div>
          <s-button commandFor={`restore-${activeLocale}`} command="--show">
            {t.messages.reset}
          </s-button>
        </s-stack>
      </s-section>
    </div>
  );
}

function MessageVisibilityAside({ t, rules }: { t: MessagesCopy; rules: MessagesData["rules"] }) {
  const keys = MESSAGE_KEYS.filter((key) => messageAppears(rules, key));
  return (
    <s-section heading={t.messages.appearHeading}>
      <s-stack direction="block" gap="base">
        {keys.length > 0 ? (
          <s-unordered-list>
            {keys.map((key) => (
              <s-list-item key={key}>{t.messages[key]}</s-list-item>
            ))}
          </s-unordered-list>
        ) : (
          <s-paragraph>{t.messages.noneExpected}</s-paragraph>
        )}
        <s-link href={APP_ROUTES.rules}>{t.nav.rules}</s-link>
      </s-stack>
    </s-section>
  );
}

function RestoreMessageModals({
  t,
  restore,
  activeLocale,
}: {
  t: MessagesCopy;
  restore: (locale: Locale, key?: MessageKey) => void;
  activeLocale: Locale;
}) {
  const targets = [
    { locale: "it", key: undefined },
    { locale: "en", key: undefined },
    ...MESSAGE_KEYS.map((key) => ({ locale: activeLocale, key })),
  ] as const;
  return targets.map(({ locale, key }) => {
    const id = key ? `restore-${locale}-${key}` : `restore-${locale}`;
    const heading = key ? t.messages[key] : t.messages.reset;
    const button = key ? t.messages.resetOne : t.messages.reset;
    return (
      <s-modal key={id} id={id} heading={heading} accessibilityLabel={heading}>
        <s-paragraph>
          {key
            ? t.messages.resetOneConfirm(heading)
            : t.messages.resetConfirm(t.rules.labels.languageNames[locale])}
        </s-paragraph>
        <s-button slot="secondary-actions" commandFor={id} command="--hide">
          {t.common.cancel}
        </s-button>
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor={id}
          command="--hide"
          onClick={() => restore(locale, key)}
        >
          {button}
        </s-button>
      </s-modal>
    );
  });
}

function messageFieldLabel(
  t: ReturnType<typeof texts>,
  rules: CheckoutConfig["rules"],
  locale: Locale,
  key: MessageKey,
  snapshot: CheckoutLabelsSnapshot | null,
) {
  const field = messageField(key);
  const matching = snapshot?.slots.filter(
    (slot) => slot.name === field && slot.family === locale && slot.marketId === null,
  );
  const observed =
    matching?.find((slot) => slot.kind === "source") ??
    matching?.find((slot) => slot.kind === "global_translation");
  return observed
    ? { label: observedLabelForSlot(observed), observed: true }
    : { label: proposedFieldLabel(t, rules, locale, field), observed: false };
}
