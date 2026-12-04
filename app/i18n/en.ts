import { MESSAGE_MAX_LENGTH } from "../config";
import { ORDER_BACKFILL_DAYS } from "../order-normalization/domain";
import type { it } from "./it";

// EN-3: un solo nome per il campo. Da solo è «Italian tax code (Codice Fiscale)», nei nomi composti
// «Italian tax code»; mai «Tax code».
const TAX_CODE_NAME = "Italian tax code (Codice Fiscale)";

export const en: typeof it = {
  nav: {
    home: "Home",
    rules: "Checkout rules",
    messages: "Customer messages",
    guide: "Help and FAQ",
  },
  errorPage: {
    reload: "Reload the page",
  },
  common: {
    save: "Save",
    cancel: "Cancel",
  },
  trialContinuity: {
    choosePlan: "Choose a plan",
    goHome: "Go to Home",
    activeHeading: "CF Ready is active",
    trialActive: (date: string) => `Free trial until ${date}.`,
    expired: "Checkout checks are paused. Choose a plan to resume them with your saved settings.",
    confirmed: (date: string) =>
      `Subscription confirmed. Your first charge is expected from ${date}.`,
    onboardingTrial: (date: string) =>
      `Your trial ends on ${date}. To continue without interruption, you can choose a subscription now and keep your remaining free days.`,
  },
  conflict: {
    heading: "The configuration has changed",
    body: "Compare the current configuration with your draft. Reapply keeps only fields you edited: review the result, then save.",
    current: "Current",
    draft: "Your draft",
    reapply: "Reapply my changes",
    discard: "Use current configuration",
  },
  errors: {
    validation_locked: "The check is being updated. Try again shortly.",
    validation_write_failed:
      "Shopify rejected the changes. Try again. If it happens again, contact support.",
    validation_readback_failed:
      "Shopify didn’t confirm the changes. Reload the page to check the status.",
    order_scopes_required: "Grant access to orders to standardize fields in orders.",
    order_webhook_failed:
      "Shopify didn’t confirm new order notifications. Rules weren’t saved: try again.",
    checkout_labels_scope_required:
      "Grant the optional Shopify permissions to read and sync checkout labels.",
    checkout_labels_resource_missing:
      "Shopify doesn’t expose one of the expected labels. Rules still work; use the guided steps.",
    checkout_labels_resource_ambiguous:
      "Shopify returns more than one text for the same label, so CF Ready didn’t change anything. Check the labels in the checkout text editor; if the problem persists, contact us.",
    checkout_labels_locale_missing:
      "Italian or English isn’t available on this store. Publish it or continue with the available languages.",
    checkout_labels_conflict:
      "A label changed after the last read. Select “Refresh from Shopify” before choosing which text to keep.",
    checkout_labels_confirmation_required:
      "Confirm the comparison before the first automatic label write.",
    checkout_labels_confirmation_pending:
      "Rules were saved. Update the listed labels in Shopify, then confirm them in CF Ready.",
    checkout_labels_stale_digest:
      "Shopify updated the content during the save. Select “Refresh from Shopify” and try again.",
    checkout_labels_partial_sync: "Rules were saved, but some labels need another attempt.",
    checkout_labels_readback_failed:
      "Shopify didn’t confirm every label. Select “Refresh from Shopify” before making another change.",
    address2_restore_conflict:
      "The second address line changed after the comparison. Select “Refresh from Shopify” before restoring it.",
    validation_limit_reached:
      "This store already has the maximum number of active checkout checks Shopify allows. Your rules are still saved. Turn off another app’s check in Settings → Checkout, then try again.",
    entitlement_required: "Start the trial or choose a plan to turn on the check.",
    config_conflict:
      "The configuration changed in another window. Compare the values and choose whether to reapply your changes or use the current configuration.",
    duplicate_validations:
      "Shopify returned more than one CF Ready check and didn’t confirm that the copies were deleted, so they’re turned off for now. CF Ready tries again on its own: reload the page in a few minutes.",
    duplicate_validations_active:
      "Shopify returned more than one CF Ready check and didn’t confirm that they were turned off. Try the repair again.",
    billing_read_failed: "Plan information isn’t up to date. Reload the page in a few minutes.",
    one_time_already_active:
      "This store already has the one-time payment: another charge wouldn’t add anything.",
    one_time_on_request:
      "The one-time payment is available on request: contact us to receive an offer.",
    charge_pending:
      "A one-time payment is already waiting for approval. Complete it or wait for it to expire before trying again.",
    charge_failed: "Couldn’t start the payment. Try again shortly.",
    trial_unavailable:
      "This store has already used its trial. Choose how to pay to apply the checkout rules again.",
    no_subscription: "There’s no subscription to cancel.",
    cancel_failed: "The cancellation didn’t go through. Try again shortly.",
    entitlement_write_failed:
      "We couldn’t update the checkout check. Reload the page to check its status.",
    entitlement_readback_failed:
      "Shopify didn’t confirm the update to the checkout check. Reload the page to check its status.",
    subscription_cancel_failed:
      "Cancellation hasn’t been confirmed. Reload the page and check your subscription status before trying again.",
    generic: "Something went wrong. Try again; if it keeps failing, contact us.",
  },
  home: {
    heading: "CF Ready",
    nextHeading: "Next step",
    badgeActive: "Active",
    badgeInactive: "Turned off",
    badgeNotStarted: "Not active yet",
    badgeSuspended: "Paused",
    validationHeading: "Checkout check",
    syncNeeded: "What you see here may not match Shopify. Reload the page in a few minutes.",
    verifying: "Checking with Shopify…",
    verificationUnavailable: "Shopify status needs checking",
    noticeResolved: "Check complete: your status now matches Shopify.",
    verificationRetry: "Try again",
    repair: "Repair configuration",
    messagesLabel: "Customer messages",
    activeSince: "Active since",
    lastConfirmed: "Last Shopify check",
    messagesDefault: "Default",
    messagesCustom: "Edited",
    pecRequiredForCompanies: "Required for companies",
    editRules: "Edit rules",
    activate: "Turn on in checkout",
    activateNeedsPlan: "To turn it on, start the free trial or choose a plan.",
    deactivate: "Turn off in checkout",
    activated: "Check turned on in checkout.",
    deactivated: "Check turned off.",
    openOrders: "Open orders",
    showPlans: "Trial and plans",
    deactivateConsequence: {
      required: {
        taxCode:
          "If you turn off the check, customers will again be able to complete the order without a tax code or with an invalid one.",
        pec: "If you turn off the check, customers will again be able to complete the order without a PEC address or with an invalid one.",
        both: "If you turn off the check, customers will again be able to complete the order without a tax code and PEC address, or with invalid values.",
      },
      companyPec: {
        first:
          "If you turn off the check, customers who fill in Company will again be able to order without a PEC address.",
        next: "Customers who fill in Company will also be able to order without a PEC address.",
      },
      optional: {
        first: {
          taxCode:
            "If you turn off the check, tax codes entered by customers will no longer be checked and orders may contain invalid codes.",
          pec: "If you turn off the check, PEC addresses entered by customers will no longer be checked and orders may contain invalid addresses.",
          both: "If you turn off the check, tax codes and PEC addresses entered by customers will no longer be checked and orders may contain invalid values.",
        },
        next: {
          taxCode:
            "Entered tax codes will no longer be checked and orders may contain invalid codes.",
          pec: "Entered PEC addresses will no longer be checked and orders may contain invalid addresses.",
          both: "Entered tax codes and PEC addresses will no longer be checked and orders may contain invalid values.",
        },
      },
      kept: "Rules and messages stay saved and you can turn the check back on whenever you want.",
    },
    nextConfigure: "Choose which fields to check in checkout.",
    nextActivate: "Your rules are ready. Turn them on to apply them in checkout.",
    nextTestOrder: "Review your next orders to confirm that the rules are applied as expected.",
    nextStartTrial: "Your rules are ready. Start your free trial or choose a plan.",
    nextChoosePlan: "Reactivate your checkout rules.",
    checkInHeading: "Thank you for choosing CF Ready",
    checkInBody:
      "The checkout check is active. If you have feedback on the setup or need help, message us directly.",
    checkInContact: "Message us",
    checkInDismiss: "Don’t show this again",
    orderUsage: {
      heading: "Orders in the last 30 days",
      taxCode: "With tax code",
      pec: "With PEC",
      atLeast: (value: string) => `At least ${value}`,
      noScope: "Allow order access to see how many orders include a tax code and a PEC.",
      grant: "Allow order access",
      unavailable: "Order data isn’t available right now.",
    },
  },
  messages: {
    heading: "Customer messages",
    saved: "Messages saved.",
    italian: "Italian",
    english: "English",
    taxCodeRequired: "Italian tax code required",
    taxCodeInvalid: "Italian tax code invalid",
    pecRequired: "PEC required",
    pecInvalid: "PEC invalid",
    counter: (used: number) => `${used}/${MESSAGE_MAX_LENGTH} characters`,
    tooLong: `${MESSAGE_MAX_LENGTH} characters maximum.`,
    empty: "The message can’t be empty.",
    reset: "Restore default texts",
    resetOne: "Restore default",
    resetOneConfirm: (label: string) => `“${label}” will return to its default text when you save.`,
    resetConfirm: (language: string) =>
      `The ${language} messages will return to their defaults when you save.`,
    appearHeading: "Messages for your rules",
    noneExpected: "Your current rules don’t trigger any messages.",
    languageSelector: "Message language",
    previewHeading: "Message example",
    previewHint:
      "The preview shows the text; its position and appearance at checkout depend on Shopify.",
    editorHeading: "Error messages",
    previewCurrentFieldLabel: "General label in Shopify",
    previewProposedFieldLabel: "Label proposed by CF Ready",
    manageLabels: "Edit field labels",
  },
  setup: {
    heading: "Setup guide",
    progress: (done: number, total: number) => `${done} of ${total} done`,
    rulesTitle: "Choose what to check",
    rulesBody: "Decide whether the tax code and PEC are not managed, optional or required.",
    activateTitle: "Turn on in checkout",
    activateBody: "Until you turn it on, your rules are saved but don’t apply to customers.",
    planTitle: "Start the free trial",
    planTitleLapsed: "Choose a plan",
    planTitleActive: "Access active",
    planBody: "The free trial lasts 14 days, requires no card, and starts only when you launch it.",
    planBodyLapsed:
      "Checkout checks are paused. Choose a plan to apply your rules at checkout again; your configuration and messages stay saved.",
    startTrial: "Start the free trial",
    labelsTitle: "Review checkout labels",
    labelsBody:
      "Compare the tax code and PEC labels in Italian and English; the second address line has a separate check.",
    guided: "Open the guided setup",
  },
  onboarding: {
    heading: "Set up CF Ready",
    stepOf: (current: number, total: number) => `Step ${current} of ${total}`,
    back: "Back",
    next: "Continue",
    welcomeHeading: "Welcome to CF Ready",
    step1Body:
      "Set up checks for the Italian tax code (Codice Fiscale) and certified email address (PEC) in Shopify’s checkout fields.",
    step1Preview:
      "Choose the rules for deliveries in Italy and preview the messages customers will see.",
    step2Heading: "Choose what to check",
    step3Heading: "Rules preview",
    labelsMixedDescription:
      "Mixed mode supports automatic updates and manual checks. “Checkout rules” shows any checks still to complete.",
    step3Messages: "Checkout messages",
    step3MessagesBody:
      "You can edit these messages in Italian and English from “Customer messages”.",
    step3NoMessages:
      "Tax code and PEC are both unmanaged. You can go back to step 2 to choose what to check.",
    step4Heading: "Summary",
    labelsSummary: "Label management",
    address2Summary: "Second address line check",
    step4Body: "Your rules are saved but not active yet.",
    step4TrialBody: "Start the free trial or choose a plan before turning them on.",
    step4StartTrial: "Start the free trial",
    step4SeePlans: "Compare plans",
    step4TrialActive: "The trial is active.",
    step4PlanActive: "Your plan is active.",
    step4Suspended: "The check is paused. Choose a plan to apply your rules again.",
    reviewStep4Body: "The check is already active at checkout.",
    activate: "Turn on in checkout",
    finishWithout: "Return Home without turning on",
    goHome: "Return Home",
    doneHeading: "Setup complete",
    doneBody:
      "Your rules are saved. You can change them whenever you want, and these steps stay available from the Help page.",
    reopen: "Review your initial setup",
  },
  support: {
    heading: "Support",
    body: "The person who builds CF Ready answers you. You can reach us by chat or email.",
    minimizeChat: "Minimize",
    chatTitle: "CF Ready support chat",
    chatFallback: "If the chat does not load, write to",
    privacyNote:
      "The prefilled email includes your store domain, app version, language and technical status. These details are not sent automatically in chat: you can copy them with “Copy diagnostics”.",
    subject: "CF Ready support",
    chooseCategory: "Choose a topic",
    requestSupport: "Write an email",
    categories: {
      checkout: "Checkout and rules",
      billing: "Plan and payment",
      other: "Other",
    },
    technicalHeading: "--- Technical details, you can delete them ---",
    fieldShop: "Store",
    fieldVersion: "App version",
    fieldLanguage: "Language",
    fieldCountry: "Detected country",
    fieldEntitlement: "Trial or plan active",
    fieldEntitlementKind: "Access type",
    fieldValidation: "Check active at checkout",
    fieldErrorCode: "Last error code",
    fieldConfigSchema: "Configuration schema version",
    fieldConfigHash: "Configuration hash",
    fieldStateRevision: "State revision",
    fieldLastSync: "Last synchronization",
    fieldDiagnosticId: "Diagnostic ID",
    copyDiagnostics: "Copy diagnostics",
    diagnosticsCopied: "Diagnostics copied. Paste them into your support request.",
    diagnosticsCopyFailed: "The diagnostics could not be copied.",
    entitlementKinds: {
      annual: "annual",
      complimentary: "complimentary",
      monthly: "monthly",
      none: "none",
      one_time: "one-time",
      trial: "trial",
    },
    yes: "yes",
    no: "no",
  },
  taxCodeLabelReview: {
    heading: "Italian tax code label",
    current: "Up to date",
    pending: "Needs review",
    unavailable: "Check not completed",
    currentBody: "The label in the primary language is correct. You can continue.",
    optional: (context: string) =>
      `The Italian tax code label ${context} still says the field is optional, even though you set it to required.`,
    different_field: (value: string, context: string) =>
      `The Italian tax code label ${context} reads “${value}”. Update it so customers know what to enter.`,
    custom: (value: string, context: string) =>
      `The Italian tax code label ${context} reads “${value}”. Check that customers can tell what to enter.`,
    context: (language: string, market: string | null) =>
      market ? `at checkout in ${language} for the ${market} market` : `at checkout in ${language}`,
    primaryContext: "at checkout in the primary language",
    permissionsBody:
      "Grant permissions to compare the label in the primary language with the saved rule.",
    unavailableBody:
      "CF Ready couldn’t check the label in the primary language. You can try again.",
    manual:
      "Due to Shopify’s limitations, CF Ready can’t update this label automatically. You can edit it directly in Shopify.",
    check: "Check the label",
    recheck: "Check the label again",
    fix: "How to fix the label",
    edit: "Edit the label in Shopify",
    openEditor: "To continue, select",
    editPrimary: "Edit the text in the primary language",
    bannerHeading: "Check the Italian tax code label at checkout",
  },
  guide: {
    diagnosis: {
      heading: "Is the check missing?",
      body: "Reads rules, activation and plan again from Shopify. To see the real behavior, then try an order at checkout.",
      refresh: "Refresh and check",
      failed:
        "We couldn’t read the status from Shopify. Try again shortly with “Refresh and check”.",
      enabled: "The check is turned on in Shopify.",
      disabled: "The check is off or missing. You can turn it on from Home.",
      configured: "At least one field is set up for checking.",
      unconfigured: "Both fields are unmanaged: choose which rules to apply.",
      notChecked: "Details on rules, activation and plan appear after “Refresh and check”.",
      openPlan: "Check plan",
      openRules: "Configure the checks",
      openLabels: "Check the checkout labels",
      openAddress2: "Check the “Apartment” field",
      needsAttention: "Some settings need attention.",
      incomplete: "Some settings have not been checked yet.",
      checked: "The checked settings need no changes.",
      lastSync: "Last check of rules and activation",
      unknown: "Unavailable",
      manualHeading: "Check manually at checkout",
      manualBody:
        "Confirm billing and delivery countries, native tax fields and the checkout completion step. “Apartment, suite, etc.” is not the tax code field. These conditions require a manual check.",
      simulate: "Reproduce the case in the simulator",
      entitled: "Trial or plan active.",
      notEntitled: "No active trial or plan.",
      labelsStatus: {
        synced: "Checkout labels are up to date.",
        action_required: "Checkout labels need attention.",
        scope_required: "Grant permissions to check the labels.",
        unknown: "Checkout labels have not been checked yet.",
      },
      address2Decision: {
        accepted: "You chose to keep the customization.",
        manual_restore_required: "Manual restore required.",
      },
    },
    complimentaryBillingAnswer:
      "Your store has a permanent complimentary plan: there is no trial or payment to manage.",
    heading: "Help and FAQ",
    faqHeading: "Frequently asked questions",
    faqSearch: "Search frequently asked questions",
    faqNoResults: "No questions match your search.",
    expandAll: "Expand all",
    collapseAll: "Collapse all",
    asideLinks: "Where to set it up",
    groups: [
      {
        heading: "Rules and checks",
        entries: [
          {
            q: "What does CF Ready do?",
            a: "With CF Ready, you choose when to ask for Codice Fiscale and PEC in Shopify’s native Italian checkout fields. Set rules for each field to check the format when it’s filled in or make it required. You can require PEC when the customer fills in Company in their billing address. You can also align the checkout labels with your rules.",
          },
          {
            id: "taxCodeLabel",
            q: "How do I change the Italian tax code label at checkout?",
            steps: [
              "In Shopify, go to Settings → Checkout. Under “Checkout language”, select “Edit checkout content”.",
              "Select “Search and filter results” and search for the text you see next to the field, for example “Italian tax code”.",
              "In the results, find “Tax credential it” under “Checkout localized fields additional information”. Replace the text with “Italian tax code”. To make the requirement explicit, enter “Italian tax code (required)”. Select “Save”.",
            ],
            a: "To update the label in a translated language, open Translate & Adapt → Default theme content → Checkout and system. Select the language you want to update, search for “Tax credential it” in “Filter fields”, edit the text for that language, and select “Save”.",
          },
          {
            q: "Which checkouts do the rules apply to?",
            a: "Rules apply when at least one delivery is in Italy and the billing address is Italian or not yet available. They don’t apply when the billing address is outside Italy or all specified deliveries are abroad. If Shopify doesn’t provide a delivery country, CF Ready checks only the tax fields present in checkout: a field Shopify doesn’t show doesn’t block the order, unless you turn on the option for orders without shipping in Checkout rules. With that option and an Italian billing address, a field that isn’t shown blocks too, even in payment flows such as PayPal where the customer may not see it.",
          },
          {
            q: "What does CF Ready check?",
            a: "For an ordinary 16-character Italian tax code, CF Ready checks its structure, date, town-code format, omocodia, and check character. For the numeric tax code of companies, organizations, and provisional codes, it checks the 11 digits and check digit. For PEC, it checks that the value has an email-address format.",
          },
          {
            q: "Can I require PEC only when the customer fills in Company?",
            a: "Yes. If you choose “Required when Company is filled in”, PEC becomes required when the customer enters a value in the billing address Company field. Otherwise CF Ready checks it only when entered.",
          },
          {
            q: "When do checkout errors appear?",
            a: "A value that is present but invalid can be reported while the customer proceeds through checkout. An empty required field can be reported earlier once Shopify has established the delivery; attempting to complete the order still runs the final check. You can customize the messages on the “Customer messages” page.",
          },
        ],
      },
      {
        heading: "Labels and second address line",
        entries: [
          {
            q: "How should I manage the second address line?",
            aliases: "address 2 address line 2 interno",
            a: "The second address line (“Apartment, suite, etc.”) must not be used to collect the Italian tax code. On “Checkout rules”, open “Second address line” and indicate whether the field is required, optional, or hidden in Shopify. When it is visible, CF Ready can check its text and restore supported translations. You set the active configuration, because Shopify doesn’t share it with the app.",
          },
          {
            q: "How are checkout labels managed?",
            a: "After you grant permission, CF Ready compares the tax code and PEC labels in Italian and English. It automatically updates only the texts Shopify allows the app to edit; for the others, it shows manual steps. Before writing, it re-reads the current values, so a change made with Translate & Adapt or another app isn’t overwritten without warning.",
          },
          {
            q: "How do I complete a manual label check?",
            a: "On “Checkout rules”, choose the language and open the case that needs attention. Follow the displayed steps to check a real checkout and, if necessary, edit the texts in Shopify’s editor. After saving in Shopify, return to CF Ready and select “Refresh from Shopify”. When the values match, confirm the manual check. “Last read from Shopify” shows when CF Ready read the fields; “Last manual confirmation in checkout” shows when you confirmed the real-checkout check.",
          },
          {
            q: "Why do the tax code or PEC still have a different label?",
            a: "Check that you selected the correct language and open every case listed under “Labels in Italian and English”. A market can inherit the general text or have its own customization. After each Shopify edit, select “Refresh from Shopify”, then check a real checkout for the affected language and market.",
          },
          {
            q: "What happens if I stop label management or uninstall CF Ready?",
            a: "If you stop label management, CF Ready stops checking and updating checkout labels. The tax code and PEC checks stay active. CF Ready restores translations it wrote that still match its last update. If it finds a later change, it preserves it and asks you to resolve the conflict. To restore labels before uninstalling CF Ready, turn off automatic management in “Checkout rules”, save, and check every published language and market. Uninstalling also turns off the field checks.",
          },
        ],
      },
      {
        heading: "Plan, privacy and support",
        entries: [
          {
            q: "How do I contact support?",
            a: "Select “Support” at the bottom right of any app page. You can minimize the chat and reopen it while you continue using the app. The chat asks for your email so we can reply later too; you can also write to us by email directly. To describe a problem, you can paste the details from “Copy diagnostics”, without adding customers’ tax codes or PEC addresses.",
          },
          {
            id: "billing",
            q: "How do the trial and payments work?",
            a: "The free trial lasts 14 days, starts only when you launch it, and is available once per store. It doesn’t require a payment method. If you choose the monthly or annual plan during the trial, the remaining days are added as Shopify subscription trial days. The one-time payment is available on request: contact us and we’ll send you an offer. If you accept it, the charge is immediate and you give up the remaining trial days.",
          },
          {
            q: "Which orders and channels are covered?",
            a: "The check applies to Shopify’s online checkout, including accelerated checkouts supported by Shopify. POS, orders created and completed in the admin and later subscription renewals follow their own paths.",
          },
          {
            q: "What data does CF Ready use?",
            a: "Codice Fiscale and PEC are checked in Shopify at checkout. With your permission, CF Ready counts the orders that contain each field. If you turn on standardization, it reads and updates the values in Shopify without keeping a copy. CF Ready stores your store settings, trial and plan status, the text needed to restore labels, and technical events.",
          },
          {
            q: "What should I do if something doesn’t look right?",
            a: "Use “Refresh and check” under “Is the check missing?” on this page to check rules, activation, and plan. Use “Refresh from Shopify” on Checkout rules to refresh labels. Then check a real checkout for the affected language and market. If the issue remains, select “Copy diagnostics” in the Support box and paste the result into your request.",
          },
        ],
      },
    ],
  },
  plan: {
    heading: "Plan",
    trial: (date: string) => `Trial active until ${date}.`,
    trialActive: "Free trial active.",
    oneTime: "One-time payment active, no renewals.",
    complimentary: "Complimentary permanent plan active, with no renewals.",
    subscription: (date: string) => `Subscription active until ${date}.`,
    trialOver: "Trial over: choose a plan to apply your rules again.",
    trialEnded: "Trial ended.",
    trialEndNote:
      "When the trial ends, you need a plan to keep applying the rules. Rules and messages stay saved, and nothing is charged automatically.",
    none: "No active plan.",
    notStartedStatus: "The free trial has not started yet.",
    notStartedHeading: "Before turning the check on",
    notStartedBody: "Start the free 14-day trial to turn on the rules. No card is required.",
    startTrial: "Start the free trial",
    orChoose: "Or choose a plan directly.",
    monthlyStart: "Start monthly",
    monthlyPeriod: "per month",
    annualPeriod: "per year",
    oneTimePeriod: "once",
    monthlyDescription: "Renews every month. You can cancel at any time.",
    annualDescription: "For the price of 10 months of the monthly plan. Renews every year.",
    monthlySwitch: "Switch to monthly",
    annualStart: "Start annual",
    annualSwitch: "Switch to annual",
    oneTimeStart: "Choose the one-time payment",
    cancelRenewal: "Cancel renewal",
    keepSubscription: "Keep subscription",
    cancelBody:
      "Access stays until the end of the current period, with no credit for unused days. Your rules and messages stay saved.",
    firstCharge: (date: string) => `Start whenever you like: you only pay from ${date}.`,
    firstChargeAfterTrial: "Start whenever you like: you only pay after the trial.",
    firstChargeNow: "The charge starts as soon as you approve it on Shopify.",
    oneTimeCharge: "One charge, no renewals.",
    oneTimeChargeTrial: "One charge, no renewals. The trial ends when you approve.",
    oneTimeChargeNotStarted:
      "One charge as soon as you approve it on Shopify. The free trial will not be started.",
    chooseNowHeading: "Choose a plan now",
    chooseHeading: "Choose your plan",
    chooseBody:
      "Every plan includes the same features. The first charge appears on your Shopify invoice after you approve it.",
    chooseBodyAfterTrial:
      "Every plan includes the same features. For monthly and annual plans, the first charge appears on your Shopify invoice after the trial.",
    chooseBodyOnDate: (date: string) =>
      `Every plan includes the same features. For monthly and annual plans, the first charge appears on your Shopify invoice from ${date}.`,
    oneTimeSettled: "Includes app updates and support, at no extra cost.",
    complimentarySettled: "Includes app updates and support, with no charges.",
    includedHeading: "What the plan includes",
    recommended: "Recommended",
    nextCharge: (date: string) => `Next charge on ${date}.`,
    periodEnds: (date: string) => `The current contract period ends on ${date}.`,
    lastAttempt: "We couldn’t read your plan status. Reload the page in a few minutes.",
    endingAlready: "Renewal canceled: access stays until the end of the current period.",
    monthlyName: "Monthly",
    currentHeading: "Your plan",
    manage: "Manage plan",
    currentSelection: "Current plan",
    changeConfirmation: "The change requires confirmation on Shopify.",
    noRenewals: "No renewals",
    annualName: "Annual",
    oneTimeName: "One-time payment",
    oneTimeRequestHeading: "One-time payment",
    oneTimeRequestPrice: "On request",
    oneTimeRequestBody: "A single charge, no renewals.",
    oneTimeRequest: "Request an offer",
    oneTimeRequestSubject: "One-time payment offer",
    oneTimeRequestMessage: "Hello, I’d like to receive a one-time payment offer for my store.",
    creditExpected: "Shopify will apply any credit for the unused period separately.",
    creditProcessing: "We’re checking whether a credit is due. You don’t need to do anything.",
    creditComplete: "Shopify has recorded the credit.",
  },
  rules: {
    heading: "Checkout rules",
    saved: "Rules saved.",
    labelsSaved: "Rules saved. The labels need attention.",
    showLabels: "Show labels",
    labelsConflict:
      "The Shopify labels changed after the last read. CF Ready read them again and kept your changes: press Save again.",
    taxCodeLabel: TAX_CODE_NAME,
    pecLabel: "Certified email address (PEC)",
    taxCode: {
      unmanaged: "Not managed",
      unmanagedHelp: "Checkout stays as it is today.",
      optional_validated: "Optional, checked when entered",
      optional_validatedHelp: "Customers can leave it empty. If they fill it in, it must be valid.",
      required_validated: "Required and checked",
      required_validatedHelp: "Customers can’t complete the order without a valid tax code.",
    },
    pec: {
      unmanaged: "Not managed",
      unmanagedHelp: "Checkout stays as it is today.",
      optional_validated: "Optional, checked when entered",
      optional_validatedHelp: "Customers can leave it empty. If they fill it in, it must be valid.",
      required_validated: "Required and checked",
      required_validatedHelp: "Customers can’t complete the order without a valid PEC address.",
      required_when_company: "Required when Company is filled in",
      required_when_companyHelp:
        "Requires PEC when the Company field in the billing address is filled in. Otherwise PEC is optional and CF Ready checks it when entered.",
    },
    exceptionsHeading: "When rules apply",
    exceptions: [
      "Rules apply to deliveries in Italy. They do not apply if the billing address is outside Italy. If the delivery country is missing, required fields that Shopify does not show do not block the order.",
    ],
    exceptionsBlockingAbsent:
      "Rules apply to deliveries in Italy. They do not apply if the billing address is outside Italy. If the delivery country is missing and the billing address is in Italy, required fields that Shopify does not show block the order.",
    absentWithoutDelivery: {
      heading: "Orders without shipping",
      label: "Block even when Shopify does not show the field",
      details:
        "Applies to digital services and in-store pickup with an Italian billing address. With some payment methods, such as PayPal, Shop Pay, Google Pay or Apple Pay, the order may be blocked even if the customer cannot see the field to fill in.",
      on: "On",
      off: "Off",
    },
    b2bFieldsOptional: {
      heading: "Business customers (B2B)",
      label: "Optional fields in B2B checkouts",
      details:
        "For customers who buy with a Shopify company account. CF Ready still checks any value they enter.",
      on: "On",
      off: "Off",
    },
    orderFormatting: {
      heading: "Standardized tax code and PEC in orders",
      label: "In orders, save the tax code in uppercase and the PEC in lowercase",
      details: `Applies to new orders and to those from the last ${ORDER_BACKFILL_DAYS} days, for managed fields with valid values. It also removes leading and trailing spaces and requires access to orders.`,
      scopeMissing: "CF Ready can’t access orders: new orders aren’t standardized.",
      grant: "Grant access",
      on: "On",
      off: "Off",
    },
    previewHeading: "What customers will see",
    simulator: {
      unknownCountry: "Not provided",
      heading: "Checkout simulator",
      previewLanguage: "Preview language",
      italian: "Italian",
      english: "English",
      orderContext: "Order destination",
      customerData: "Customer tax details",
      noFieldsShown:
        "In this scenario Shopify doesn’t show the fields managed by CF Ready, so the customer has nothing to fill in.",
      company: "Company",
      deliveryCountry: "Delivery country",
      billingCountry: "Billing country",
      countries: { IT: "Italy", FR: "France", DE: "Germany" },
      advanced: "Advanced options",
      checkoutStep: "Checkout stage",
      interaction: "Entering details",
      completion: "Order completion",
      shippingSelected: "Shipping method selected",
      mixedDelivery: "Add a foreign delivery",
      taxCodePresent: "Shopify shows the Italian tax code field",
      pecPresent: "Shopify shows the PEC field",
      b2bBuyer: "Company account (B2B)",
      missingRequiredField: (label: string) =>
        `The “${label}” field is required, but Shopify does not show it in this scenario: the order is blocked at completion.`,
      showMissingFields:
        "To try entering a value, open “Advanced options” and select “Shopify shows the field” for the missing field.",
      scenarioLabel: "Try a scenario",
      scenarioPlaceholder: "Choose a scenario",
      scenarios: {
        valid: "Valid details",
        invalidTaxCode: "Invalid tax code",
        invalidPec: "Invalid PEC",
        numericTaxCode: "Valid 11-digit numeric tax code",
        omocodiaTaxCode: "Valid tax code with omocodia",
        companyWithoutPec: "Company filled in without PEC",
        empty: "Empty fields",
      },
      clear: "Clear",
      continue: "Continue",
      checkAgain: "Check again",
      exceptions: {
        foreignBilling: "The billing country is outside Italy.",
        foreignDelivery: "All specified delivery destinations are outside Italy.",
      },
      outcomes: {
        notApplied: "Rules not applied",
        noChecks: "No checks",
        editing: "Filling in details",
        blocked: "Checkout blocked",
        ready: "CF Ready checks passed",
      },
    },
    labels: {
      heading: "Checkout labels",
      loading: "Reading Shopify labels…",
      nativeHeading: "Labels in Italian and English",
      permissionsHeading: "Check Shopify labels",
      permissionsBody:
        "To compare labels, CF Ready needs access to translations, languages and markets.",
      requestPermissions: "Grant permissions",
      statusUpToDate: "Up to date",
      statusKept: "Managed by you",
      statusManualRequired: "Needs review",
      statusChoiceRequired: "Setup required",
      statusError: "Check not completed",
      nativeSummaryNeedsReview: (count: number, languages: string[]) =>
        `${count === 1 ? "One checkout" : `${count} checkouts`} in ${languages.join(" and ")} ${count === 1 ? "needs" : "need"} verification.`,
      languageNames: { it: "Italian", en: "English" },
      nativeSummaryNeedsChoice: "Choose whether CF Ready should manage this text.",
      nativeSummaryError: "CF Ready did not complete the latest check.",
      nativeSummaryKept: "You chose to keep the current text.",
      nativeSummaryReady: "The text matches the saved rules.",
      enable: "Automatically manage labels supported by Shopify",
      enableGuided: "Keep guided label checks active",
      disableWarning:
        "When you save, CF Ready restores the labels it wrote and stops updating them. Labels changed by you or by other apps stay as they are.",
      enableConfirmHeading: "Confirm automatic management",
      enableConfirmBody: "CF Ready will update these fields through Shopify:",
      enableConfirmAction: "Confirm and save",
      mode: "Mode",
      modeValues: {
        off: "Off",
        guided: "Guided",
        automatic: "Automatic",
        partial: "Mixed",
      },
      fieldColumn: "Field",
      current: "Current text",
      proposed: "Proposed text",
      language: "Label language",
      italian: "Italian",
      english: "English",
      noChange: "No changes",
      generalText: "Default for this language",
      marketException: (market: string) => `Customization for the ${market} market`,
      unknownMarket: "unidentified market",
      allMarketsSame: "All markets use this text.",
      marketCheckIncluded: (markets: string[]) =>
        `Also check checkout for ${markets.join(", ")}: Shopify doesn’t identify its configuration with certainty.`,
      primary: "Primary language.",
      unpublished: "Language not published.",
      marketAmbiguous:
        "Shopify reports at least one market with an inherited or non-unique configuration. CF Ready groups matching values and identifies the additional checkouts to verify.",
      refresh: "Refresh from Shopify",
      refreshComplete: "Fields refreshed from Shopify.",
      lastReadLabel: "Last read from Shopify",
      neverSynced: "No successful read yet",
      automaticCountLabel: "Labels updated automatically",
      close: "Close",
      manualHeading: "How to complete the manual verification",
      manualOpen: "Instructions",
      manualSteps: (
        language: string,
        market: string | null,
        primary: boolean,
        verificationMarkets: string[],
      ) => [
        market
          ? `Open the storefront and, under “Country/region”, choose an available country in the ${market} market. Select ${language} as the language.`
          : `Open the storefront in the default market and select ${language} as the language.`,
        ...(verificationMarkets.length > 0
          ? [
              `Repeat the check for ${verificationMarkets.join(", ")}: under “Country/region”, choose an available country in each market and keep ${language} as the language.`,
            ]
          : []),
        "For every case listed, add a product to the cart and continue to checkout. Set Italy as the delivery country and select an Italian address recognized by Shopify: the tax code and PEC fields appear after the address is accepted.",
        "Compare the Italian tax code and PEC labels with the “Proposed text” value in the CF Ready table.",
        "If they differ, select “Open the checkout text editor”. In Shopify, under “Checkout language”, select “Edit checkout content”.",
        ...(primary && !market
          ? [
              "In the editor, select “Search and filter results”. For the tax code, search for the value shown as “Current text” and edit “Checkout localized fields additional information → Tax credential it”.",
              "For PEC, search for “PEC”, scroll to “Checkout localized fields additional information”, and edit “Tax email it”. Enter the corresponding “Proposed text” for both fields, then select “Save”.",
              ...(verificationMarkets.length > 0
                ? [
                    `If a label differs only in ${verificationMarkets.join(", ")}, select “Translate” in the editor, open the “Translating into…” selector, and choose “Adapt a market”. Open ${verificationMarkets.join(", ")} one at a time with ${language} selected, then under “Checkout and system” use “Filter fields” to find “Tax credential it” or “Tax email it”, enter the corresponding “Proposed text”, and save.`,
                  ]
                : []),
            ]
          : [
              "In the editor, select “Translate”. If Shopify Translate & Adapt displays its introductory guide, select “Next” through the final screen, then select “Close”.",
              market
                ? `Open the “Translating into…” selector and choose “Adapt a market” → ${market} → ${language}.`
                : `Check that “Translating into ${language}” is selected at the top. If it isn’t, open the “Translating into…” selector and choose ${language} under “Translate for all markets”.`,
              "Open “Checkout and system”. Under “Filter fields”, search for “Tax credential it” and “Tax email it”, enter the corresponding “Proposed text” for each one, then select “Save”.",
            ]),
        "Return to CF Ready and select “Refresh from Shopify”. When the two values match, the confirmation button becomes available.",
      ],
      manualMismatch:
        "Shopify is still returning a different text. Correct it by following the “Instructions”, then select “Refresh from Shopify”.",
      openStorefront: "Open storefront",
      openCheckoutContentEditor: "Open the checkout text editor",
      confirmGuided: "Confirm manual verification",
      lastManualVerification: (value: string) => `Last manual confirmation in checkout: ${value}`,
      checkoutCheckRequired: "Manual checkout verification required.",
      keepNative: "Keep my labels",
      keepNativeAccepted: "Choice recorded: keep the current labels",
      addressHeading: "Second address line",
      addressModeLabel: "Second address line configuration",
      addressModePlaceholder: "Select the active configuration",
      addressModeHelp:
        "Select the option active under Settings → Checkout. Shopify doesn’t expose it automatically to CF Ready.",
      addressModeSummary:
        "Select whether the second address line is required, optional, or hidden.",
      addressRequired: "Required",
      addressOptional: "Optional",
      addressHidden: "Hidden",
      addressHiddenHelp: "There are no labels to check while the field remains hidden.",
      addressStatus: {
        unknown: "Needs checking",
        expected: "No tax label detected",
        nonstandard: "Custom text",
        fiscal_conflict: "Possible duplicate",
      },
      addressSummary: {
        unknown: "Grant access to check the second address line text.",
        expected: "No tax label was detected in the second address line.",
        nonstandard: "The second address line uses custom text that does not look fiscal.",
        fiscal_conflict:
          "The second address line is labeled as a tax code and may create a duplicate.",
      },
      addressLimit:
        "CF Ready checks the text. Visibility and requirement settings stay in Shopify checkout settings.",
      notAvailable: "Not available",
      addressSettingColumn: "Shopify setting",
      standardLabel: "Shopify standard text",
      addressAlreadyStandard: "Already standard",
      restoreAddress: "Restore manageable translations",
      restoreAddressConfirm:
        "CF Ready restores the translations shown here, then reads Shopify again.",
      keepAddress: "Keep this customization",
      openCheckout: "Open checkout settings",
      sourceManual:
        "Restore the primary language source text from Shopify’s checkout content editor.",
      noSnapshot: "Grant permissions to compare this store’s current texts.",
    },
  },
  checkout: {
    nothing: "No fields are configured: checkout stays unchanged.",
    taxCodeRequired: "The tax code is required and must be valid.",
    taxCodeOptional: "The tax code can be left empty; if entered, it must be valid.",
    pecRequired: "PEC is required and must be valid.",
    pecRequiredWhenCompany:
      "PEC is required when the Company field is filled in. Otherwise it’s optional and CF Ready checks it when entered.",
    pecOptional: "PEC can be left empty; if entered, it must be valid.",
    b2bOptional: "In B2B checkouts, required fields are optional.",
    summaryRequired: {
      taxCode: "Customers can’t complete the order without a valid tax code.",
      pec: "Customers can’t complete the order without a valid PEC address.",
      both: "Customers can’t complete the order without a valid tax code and PEC address.",
    },
    summaryCompanyPec: {
      alone: "If customers fill in Company, they must enter a valid PEC address.",
      also: "If they fill in Company, they must also enter a valid PEC address.",
    },
    summaryOptional: {
      taxCode: "The tax code is optional and, if entered, must be valid.",
      pec: "PEC is optional and, if entered, must be valid.",
      both: "The tax code and PEC are optional and, if entered, must be valid.",
    },
    disabled: "The check is turned off, so these rules don’t apply to customers.",
    lapsed: "Choose a plan to reactivate CF Ready’s checkout checks.",
  },
};
