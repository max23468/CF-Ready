import type { Locale } from "../../i18n";
import type { MessageKey } from "./message-fields";

import "./CustomerMessagesPreview.css";

type CustomerMessagesPreviewProps = {
  activeLocale: Locale;
  fieldLabel: string;
  fieldLabelHeading?: string;
  heading: string;
  message: string;
  messageKey?: MessageKey;
  selectedLabel: string;
};

export function CustomerMessagesPreview({
  activeLocale,
  fieldLabel,
  fieldLabelHeading,
  heading,
  message,
  messageKey,
  selectedLabel,
}: CustomerMessagesPreviewProps) {
  return (
    <div className="customer-messages-preview">
      <div className="cf-motion-swap" key={`${activeLocale}-${selectedLabel}`}>
        <s-box background="subdued" borderRadius="base" padding="base">
          <s-stack direction="block" gap="small-100">
            <s-grid gridTemplateColumns="auto minmax(0, 1fr)" gap="small-100" alignItems="start">
              <s-icon type="view" color="subdued" />
              <s-text type="strong">
                {heading}: {selectedLabel}
              </s-text>
            </s-grid>

            <s-stack direction="block" gap="small-100">
              {fieldLabelHeading ? <s-text color="subdued">{fieldLabelHeading}</s-text> : null}
              <CheckoutErrorPreview
                locale={activeLocale}
                label={fieldLabel}
                message={message}
                messageKey={messageKey}
              />
            </s-stack>
          </s-stack>
        </s-box>
      </div>
    </div>
  );
}

export function CheckoutErrorPreview({
  locale,
  label,
  message,
  messageKey,
}: {
  locale: Locale;
  label: string;
  message: string;
  messageKey?: MessageKey;
}) {
  const examples = { taxCodeInvalid: "RSSMRA85T10A562A", pecInvalid: "cliente@" } as const;
  const value =
    messageKey === "taxCodeInvalid" || messageKey === "pecInvalid" ? examples[messageKey] : "";
  return (
    <div lang={locale} className="customer-messages-preview__error">
      <s-text-field readOnly label={label} value={value} error={message} />
    </div>
  );
}
