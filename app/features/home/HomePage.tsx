import { useEffect, useState } from "react";
import { useFetcher, useLoaderData, useLocation, useNavigate, useRevalidator } from "react-router";

import type { AppErrorCode } from "../../app-error";
import type { TaxCodeLabelIssue } from "../../checkout-labels/tax-code-label-review";
import { useCheckoutLabelReturnCheck } from "../../checkout-labels/use-checkout-label-return-check";
import { texts } from "../../i18n";
import { openBillingApproval } from "../../revalidation";
import { showToast } from "../../save-bar";
import { useOnboardingWindowNavigation } from "../onboarding/onboarding-window";
import { isPlanComparisonLocationState } from "../onboarding/plan-comparison";
import { EligibleHome } from "./EligibleHome";
import type { HomeIntent } from "./home-intents";
import type { HomeData, action, loader } from "./home.server";
import { showPlans } from "./show-plans";
import { useNativeReviewPrompt } from "./use-native-review-prompt";

import "./HomePage.css";

export default function HomePage() {
  const { home, confirmed, orderUsage, orderScopeHint, taxCodeLabelNotice } =
    useLoaderData<typeof loader>();
  const { data, verification } = useConfirmedHome(home, confirmed);
  const slow = useSlowPending(verification === "pending");
  const displayedVerification = verification === "pending" && !slow ? "confirmed" : verification;
  const revalidator = useRevalidator();
  const [labelNotice, setLabelNotice] = useState<TaxCodeLabelIssue | null>(null);
  useEffect(() => {
    let current = true;
    void taxCodeLabelNotice?.then((notice) => {
      if (current && notice !== undefined) setLabelNotice(notice);
    });
    return () => {
      current = false;
    };
  }, [taxCodeLabelNotice]);
  const showLabelNotice = Boolean(
    labelNotice && data.validationEnabled && data.rules.taxCode === "required_validated",
  );
  useCheckoutLabelReturnCheck(showLabelNotice);
  const location = useLocation();
  const navigate = useNavigate();
  const fetcher = useFetcher<typeof action>();
  const result = fetcher.data as
    | { ok: boolean; errorCode?: AppErrorCode; confirmationUrl?: string; enabled?: boolean }
    | undefined;
  const confirmationUrl = result?.confirmationUrl;
  const [queuedAction, setQueuedAction] = useState<{ intent: HomeIntent; source?: string } | null>(
    null,
  );
  const submit = (intent: HomeIntent, source?: string) => {
    // La chiusura del check-in scrive solo D1: non dipende dalla verifica Shopify in corso.
    if (verification === "pending" && intent !== "dismiss_checkin") {
      setQueuedAction({ intent, source });
      return;
    }
    if (verification !== "confirmed" && intent !== "dismiss_checkin") return;
    void fetcher.submit(source ? { intent, source } : { intent }, {
      method: "post",
    });
  };

  useEffect(() => {
    if (!queuedAction || verification === "pending") return;
    const actionToRun = queuedAction;
    // oxlint-disable-next-line react/set-state-in-effect -- Svuota l'azione in coda appena termina la verifica iniziale.
    setQueuedAction(null);
    if (verification === "confirmed") {
      void fetcher.submit(
        actionToRun.source
          ? { intent: actionToRun.intent, source: actionToRun.source }
          : { intent: actionToRun.intent },
        { method: "post" },
      );
    }
  }, [queuedAction, verification, fetcher]);

  useNativeReviewPrompt(data.reviewDue);

  const toggled = result?.ok ? result.enabled : undefined;
  const { activated, deactivated } = texts(data.locale).home;
  useEffect(() => {
    if (toggled !== undefined) showToast(toggled ? activated : deactivated);
  }, [result, toggled, activated, deactivated]);

  useEffect(() => {
    openBillingApproval(confirmationUrl);
  }, [confirmationUrl]);

  useOnboardingWindowNavigation(navigate, showPlansAfterPaint);

  useEffect(() => {
    if (isPlanComparisonLocationState(location.state)) showPlansAfterPaint();
  }, [location.state]);

  return (
    <EligibleHome
      data={data}
      orderUsage={orderUsage}
      orderScopeHint={orderScopeHint}
      labelNotice={showLabelNotice ? labelNotice : null}
      fetcherState={queuedAction ? "submitting" : fetcher.state}
      formData={
        queuedAction
          ? (() => {
              const fd = new FormData();
              fd.set("intent", queuedAction.intent);
              if (queuedAction.source) fd.set("source", queuedAction.source);
              return fd;
            })()
          : fetcher.formData
      }
      result={result}
      submit={submit}
      verification={displayedVerification}
      retryVerification={() => void revalidator.revalidate()}
    />
  );
}

// D-167: di solito Shopify conferma entro un secondo e fino ad allora resta lo stato salvato, senza
// far lampeggiare badge e bottoni. `submit` guarda lo stato reale: le azioni restano ferme.
const VERIFICATION_BADGE_DELAY_MS = 1000;

function useSlowPending(pending: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), VERIFICATION_BADGE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);
  return pending && slow;
}

// D-167: la conferma Shopify aggiorna la stessa pagina senza rimontarla, così il primo paint
// resta l'elemento LCP e il layout non viene ricostruito.
function useConfirmedHome(stored: HomeData, confirmed: Promise<HomeData>) {
  const [settled, setSettled] = useState<{
    source: Promise<HomeData>;
    data: HomeData | null;
  } | null>(null);

  useEffect(() => {
    let current = true;
    confirmed.then(
      (data) => current && setSettled({ source: confirmed, data }),
      () => current && setSettled({ source: confirmed, data: null }),
    );
    return () => {
      current = false;
    };
  }, [confirmed]);

  if (settled?.source !== confirmed) return { data: stored, verification: "pending" as const };
  return settled.data
    ? { data: settled.data, verification: "confirmed" as const }
    : { data: stored, verification: "failed" as const };
}

function showPlansAfterPaint() {
  requestAnimationFrame(showPlans);
}
