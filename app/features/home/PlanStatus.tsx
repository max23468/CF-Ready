import { texts } from "../../i18n";
import { formatDate } from "../../i18n/format";
import { commercialState } from "./commercial-state";
import type { HomeData } from "./home.server";

export function PlanStatus({
  data,
  trialDateInBanner = false,
}: {
  data: HomeData;
  trialDateInBanner?: boolean;
}) {
  const t = texts(data.locale);
  const status = planStatusText(data, trialDateInBanner);

  return (
    <s-section heading={t.plan.heading}>
      <s-stack direction="block" gap="small-100">
        <s-paragraph>{status}</s-paragraph>
        {data.entitlement.kind === "trial" ? (
          <s-paragraph color="subdued">{t.plan.trialEndNote}</s-paragraph>
        ) : null}
        {data.periodEnd && data.planKind !== "one_time" ? (
          <s-paragraph>
            {data.accountStatus === "ending"
              ? t.plan.periodEnds(formatDate(data.periodEnd, data.locale))
              : t.plan.nextCharge(formatDate(data.periodEnd, data.locale))}
          </s-paragraph>
        ) : null}
      </s-stack>
    </s-section>
  );
}

function planStatusText(data: HomeData, trialDateInBanner: boolean) {
  const t = texts(data.locale);
  if (data.entitlement.kind === "trial") {
    return trialDateInBanner
      ? t.plan.trialActive
      : t.plan.trial(formatDate(data.trialEndsAt, data.locale));
  }
  if (data.entitlement.kind === "one_time") {
    return data.complimentary ? t.plan.complimentary : t.plan.oneTime;
  }
  if (data.entitlement.kind === "subscription") {
    return t.plan.subscription(formatDate(data.entitlement.validThrough, data.locale));
  }
  if (data.trialStatus === "expired") return t.plan.trialEnded;
  return commercialState(data) === "first_run" ? t.plan.notStartedStatus : t.plan.none;
}
