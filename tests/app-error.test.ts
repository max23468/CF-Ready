import { describe, expect, test } from "vitest";

import { localizedError, parseAppErrorCode, parseStoredAppErrorCode } from "../app/app-error";
import { texts } from "../app/i18n";

describe("contratto errori applicativi", () => {
  test("accetta soltanto i codici canonici", () => {
    for (const code of ["generic", "validation_locked", "order_webhook_failed"]) {
      expect(parseAppErrorCode(code)).toBe(code);
    }
    expect(parseAppErrorCode("future_error")).toBeNull();
    expect(parseAppErrorCode(null)).toBeNull();
  });

  test("usa i messaggi specifici per gli errori noti e il fallback per quelli futuri", () => {
    for (const locale of ["it", "en"] as const) {
      const errors = texts(locale).errors;
      for (const code of [
        "validation_locked",
        "entitlement_write_failed",
        "entitlement_readback_failed",
        "subscription_cancel_failed",
      ] as const) {
        expect(localizedError(errors, code)).toBe(errors[code]);
        expect(errors[code]).not.toBe(errors.generic);
      }
      expect(localizedError(errors, "future_error")).toBe(errors.generic);
    }
  });

  test("non trasforma un errore persistito sconosciuto in assenza di errore", () => {
    expect(parseStoredAppErrorCode("validation_locked")).toBe("validation_locked");
    expect(parseStoredAppErrorCode("future_error")).toBe("generic");
    expect(parseStoredAppErrorCode(null)).toBeNull();
    expect(parseStoredAppErrorCode("")).toBeNull();
  });
});
