import type { ReactNode } from "react";

import { APP_ROUTES } from "../../app-routes";
import type { texts } from "../../i18n";
import { formatDateTime } from "../../i18n/format";
import { BrandLockup } from "../../ui/ui-brand";
import { StatusList } from "../../ui/ui-status-list";
import {
  deactivationConsequence,
  homeCheckoutSummary,
  pecModeBadgeText,
  rulesException,
  validationStatus,
} from "../rules/checkout-summary";
import { trialContinuityNotice } from "./commercial-state";
import type { HomeIntent } from "./home-intents";
import { homeValidationPresentation } from "./home-next-step";
import type { HomeData } from "./home.server";
import { showPlans } from "./show-plans";

type Texts = ReturnType<typeof texts>;
type Submit = (intent: HomeIntent, source?: string) => void;
type HomeIssue = "retry" | "repair";

function MotionBanner({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "critical" | "info" | "warning";
}) {
  return (
    <div className="cf-motion-reveal">
      <s-banner tone={tone}>{children}</s-banner>
    </div>
  );
}

export function HomeValidationSection({
  data,
  entitled,
  firstRun,
  busy,
  pendingIntent,
  pendingSource,
  submit,
  verification,
  issue,
  retryVerification,
  t,
}: {
  data: HomeData;
  entitled: boolean;
  firstRun: boolean;
  busy: boolean;
  pendingIntent: string | null;
  pendingSource: string | null;
  submit: Submit;
  verification: "pending" | "confirmed" | "failed";
  issue: HomeIssue | null;
  retryVerification: () => void;
  t: Texts;
}) {
  const status = validationStatus(data.validationEnabled, entitled);
  const presentation = homeValidationPresentation(data, status, firstRun, t);
  const badge =
    verification === "pending"
      ? { tone: "info" as const, text: t.home.verifying }
      : issue
        ? { tone: "warning" as const, text: t.home.verificationUnavailable }
        : { tone: presentation.tone, text: presentation.badge };
  return (
    <s-section heading={t.home.validationHeading} data-layout-region="validation">
      <s-stack direction="block" gap="base">
        <s-stack direction="block" gap="small-100">
          <div role="status">
            <s-badge tone={badge.tone}>{badge.text}</s-badge>
          </div>
          {firstRun ? null : (
            <s-paragraph>
              {homeCheckoutSummary({ rules: data.rules, status }, data.locale)}
            </s-paragraph>
          )}
        </s-stack>
        <s-divider />
        <s-stack direction="block" gap="small-100">
          <HomeRulesSummary data={data} t={t} />
          <s-box background="subdued" borderRadius="base" padding="small-200">
            <s-grid gridTemplateColumns="auto 1fr" columnGap="small-100" alignItems="start">
              <s-icon type="location" color="subdued" />
              <s-text color="subdued">{rulesException(data.rules, data.locale)}</s-text>
            </s-grid>
          </s-box>
        </s-stack>
        <HomeValidationActions
          data={data}
          entitled={entitled}
          busy={busy}
          pendingIntent={pendingIntent}
          pendingSource={pendingSource}
          submit={submit}
          issue={issue}
          retryVerification={retryVerification}
          t={t}
        />
      </s-stack>
    </s-section>
  );
}

export function HomeTrialNotice({ data, busy }: { data: HomeData | null; busy: boolean }) {
  const continuity = data && trialContinuityNotice(data);
  if (!continuity) return null;
  return (
    <div className="cf-trial-notice" data-layout-region="trial">
      <MotionBanner tone={continuity.tone}>
        {continuity.text}
        {continuity.action ? (
          <s-button slot="secondary-actions" onClick={showPlans} disabled={busy}>
            {continuity.action}
          </s-button>
        ) : null}
      </MotionBanner>
    </div>
  );
}

function HomeRulesSummary({ data, t }: { data: HomeData; t: Texts }) {
  return (
    <StatusList
      rows={[
        {
          key: "taxCode",
          label: <s-text>{t.rules.taxCodeLabel}</s-text>,
          value: <s-badge tone="neutral">{t.rules.taxCode[data.rules.taxCode]}</s-badge>,
        },
        {
          key: "pec",
          label: <s-text>{t.rules.pecLabel}</s-text>,
          value: <s-badge tone="neutral">{pecModeBadgeText(data.rules.pec, t)}</s-badge>,
        },
        {
          key: "messages",
          label: <s-text>{t.home.messagesLabel}</s-text>,
          value: (
            <s-badge tone="neutral">
              {data.messagesDefault ? t.home.messagesDefault : t.home.messagesCustom}
            </s-badge>
          ),
        },
        ...(data.validationActiveSince
          ? [
              {
                key: "activeSince",
                label: <s-text>{t.home.activeSince}</s-text>,
                value: (
                  <s-text>
                    {formatDateTime(data.validationActiveSince, data.locale, data.timeZone)}
                  </s-text>
                ),
              },
            ]
          : []),
        ...(data.validationEnabled && data.lastConfirmedAt
          ? [
              {
                key: "lastConfirmed",
                label: <s-text>{t.home.lastConfirmed}</s-text>,
                value: (
                  <s-text>
                    {formatDateTime(data.lastConfirmedAt, data.locale, data.timeZone)}
                  </s-text>
                ),
              },
            ]
          : []),
      ]}
    />
  );
}

function HomeValidationActions({
  data,
  entitled,
  busy,
  pendingIntent,
  pendingSource,
  submit,
  issue,
  retryVerification,
  t,
}: {
  data: HomeData;
  entitled: boolean;
  busy: boolean;
  pendingIntent: string | null;
  pendingSource: string | null;
  submit: Submit;
  issue: HomeIssue | null;
  retryVerification: () => void;
  t: Texts;
}) {
  if (issue) {
    return (
      <s-stack direction="inline" gap="base">
        {issue === "retry" ? (
          <s-button variant="primary" onClick={retryVerification}>
            {t.home.verificationRetry}
          </s-button>
        ) : (
          <s-button
            variant="primary"
            disabled={busy}
            loading={pendingIntent === "repair"}
            onClick={() => submit("repair")}
          >
            {t.home.repair}
          </s-button>
        )}
        <s-button href={APP_ROUTES.rules}>{t.home.editRules}</s-button>
      </s-stack>
    );
  }
  const activateFirst = !data.validationEnabled && entitled;
  const editRules = (
    <s-button href={APP_ROUTES.rules} variant={activateFirst ? "secondary" : "primary"}>
      {t.home.editRules}
    </s-button>
  );
  const toggle = data.validationEnabled ? (
    <s-button
      variant="tertiary"
      tone="critical"
      commandFor="deactivate"
      command="--show"
      disabled={busy}
    >
      {t.home.deactivate}
    </s-button>
  ) : (
    <s-button
      variant={entitled ? "primary" : "secondary"}
      disabled={!entitled || busy}
      loading={pendingIntent === "enable" && pendingSource === "status"}
      onClick={() => submit("enable", "status")}
    >
      {t.home.activate}
    </s-button>
  );
  // La disattivazione, azione critica, sta in fondo alla riga e lontano da «Modifica regole».
  const actions = (
    <s-stack
      direction="inline"
      gap="base"
      justifyContent={data.validationEnabled ? "space-between" : undefined}
    >
      {activateFirst ? toggle : editRules}
      {activateFirst ? editRules : toggle}
    </s-stack>
  );
  // BFS 4.3.7: un'azione legata al piano, se disattivata, dice perché.
  if (data.validationEnabled || entitled) return actions;
  return (
    <s-stack direction="block" gap="small-200">
      {actions}
      <s-text color="subdued">{t.home.activateNeedsPlan}</s-text>
    </s-stack>
  );
}

export function HomeAside({
  nextStep,
  t,
}: {
  nextStep: { text: string; href: string | null; label: string } | null;
  t: Texts;
}) {
  return (
    <>
      {nextStep ? (
        <s-section heading={t.home.nextHeading}>
          <s-stack direction="block" gap="small-100" alignItems="start">
            <s-paragraph>{nextStep.text}</s-paragraph>
            {nextStep.href ? (
              <s-link href={nextStep.href}>{nextStep.label}</s-link>
            ) : (
              <s-link onClick={showPlans}>{nextStep.label}</s-link>
            )}
          </s-stack>
        </s-section>
      ) : null}
      <s-section>
        <s-stack direction="block" gap="small-100" alignItems="start">
          <s-link href={APP_ROUTES.guide}>{t.nav.guide}</s-link>
          <BrandLockup />
        </s-stack>
      </s-section>
    </>
  );
}

export function DeactivateModal({
  data,
  pendingIntent,
  submit,
  t,
}: {
  data: HomeData;
  pendingIntent: string | null;
  submit: Submit;
  t: Texts;
}) {
  return (
    <s-modal id="deactivate" heading={t.home.deactivate} accessibilityLabel={t.home.deactivate}>
      <s-stack direction="block" gap="base">
        {deactivationConsequence(data.rules, data.locale).map((paragraph) => (
          <s-paragraph key={paragraph}>{paragraph}</s-paragraph>
        ))}
      </s-stack>
      <s-button slot="secondary-actions" commandFor="deactivate" command="--hide">
        {t.common.cancel}
      </s-button>
      <s-button
        slot="primary-action"
        variant="primary"
        tone="critical"
        loading={pendingIntent === "disable"}
        commandFor="deactivate"
        command="--hide"
        onClick={() => submit("disable")}
      >
        {t.home.deactivate}
      </s-button>
    </s-modal>
  );
}
