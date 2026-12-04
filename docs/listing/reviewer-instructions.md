# Reviewer instructions

Written for the Shopify App Store reviewer, in English, to be pasted into the
submission form. The functional walkthrough is reproducible on a development
store whose checkout shows the Italian localized fields with Italian billing
and delivery. During App Store review, approve the paid plan in step 10:
Shopify may mark the reviewer transaction as a test, while ordinary Production
stores are still charged normally.

The Italian-facing copy lives in [`listing-it.md`](listing-it.md); this document
is not translated.

---

## 1. What the app does, in one paragraph

Merchants who invoice Italian B2C orders may need the customer's **Codice
Fiscale**, the Italian tax code. Shopify already shows the Italian localized tax
fields at checkout (`TAX_CREDENTIAL_IT` and `TAX_EMAIL_IT`) but cannot make them
required or check what was typed. CF Ready configures a single Cart and Checkout
Validation Function that does exactly that: it can mark each field as
`unmanaged`, `optional` or `required`, and it verifies formal correctness — for
the tax code, its length, alphabet, month, day and check character. PEC can also
be required only when the billing address Company field is filled in.

The check is **formal only**. The app does not query the Italian Revenue Agency
and does not certify that an address is a genuinely active certified mailbox.
This is stated in the listing and in the app itself.

## 2. Test environment

**No account and no store of ours.** CF Ready is embedded in the Shopify admin
and has no login of its own, so the submission form declares that the app
requires no account. Requirement 4.5.5 is conditional — *«If your app requires
login credentials»* — and the condition does not apply. Providing a pre-installed
test store is a requirement of Payment apps (5.2.1), not of a regular app.

| Item | Value |
| --- | --- |
| Store | any development store whose checkout shows `TAX_CREDENTIAL_IT` and `TAX_EMAIL_IT`; an Italian store with Italian billing and delivery is the known reproducible setup |
| Store country | unrestricted — it does not gate Home, trial, billing or the Validation |
| Plan | Basic — the app requires no Shopify Plus and no plan-specific feature |
| Product | any published product with stock; the app does not read the catalogue |
| Billing | Use the 14-day trial for steps 1–9. In step 10, choose and approve a paid plan; Shopify may mark the reviewer transaction as a test, while ordinary Production stores receive real manual-pricing charges |

The instruction pasted in the submission form leads with a checkout where both
fields are visible so every test is reproducible. A non-Italian store still has
full access to the app.

## 3. Setting the address

Use Italian billing and shipping addresses at checkout:

```
Via Roma 1
20121 Milano MI
Italy
```

The Function applies rules when billing is Italian or not yet available and at
least one delivery is Italian. If no delivery country is available, as can
happen with digital products or pickup, it checks only Italian tax fields that
are present, unless the merchant turns on the opt-in "Block even when Shopify
does not show the field" (off by default). Foreign billing or only foreign deliveries remain excluded and are
covered in step 8 below.

## 4. Test values

Synthetic strings for format testing only. The tax code is not identity
evidence; the valid email uses IANA's reserved `example.com` domain.

| Field | Valid | Invalid | Why the invalid one fails |
| --- | --- | --- | --- |
| Codice Fiscale | `RSSMRA85T10A562S` | `RSSMRA85T10A562X` | wrong check character — the last letter is computed from the first fifteen |
| PEC | `mario.rossi@example.com` | `mario.rossi@pec` | the domain has no top-level label |

These four values are checked against the shipped validator by
`extensions/cf-ready-validation/tests/validation.test.ts`, so they cannot drift
away from what the app actually accepts.

## 5. Walkthrough and expected results

Each step is independent; run them in order the first time.

| # | Action | Expected result |
| --- | --- | --- |
| 1 | Open the app in the Admin | The Home shows the setup guide. Click **Open the guided setup**; it opens in Italian or English following the Admin language |
| 2 | On **Regole / Rules**, set Codice Fiscale to **Obbligatorio / Required**, save | The rule is saved. The check is **not** active yet: saving rules and turning the check on are deliberately separate steps |
| 3 | Start the 14-day trial — from the setup card on the Home, or at the end of the guided setup | The trial starts here and nowhere else. It never starts on its own, so until this step the store has no entitlement and step 4 stays disabled |
| 4 | Turn the check on from the Home | One validation object is created for the store. Turning it on again later reuses the same one |
| 5 | Checkout with an Italian address, leaving the tax code empty | Checkout is blocked with the configured message |
| 6 | Enter `RSSMRA85T10A562X` | Blocked: the format is wrong |
| 7 | Enter `RSSMRA85T10A562S` | Checkout completes |
| 8 | Checkout with foreign billing or only foreign deliveries | CF Ready returns no errors and checkout completes; Shopify independently controls field visibility |
| 9 | Set PEC to **Required** as well, repeat with `mario.rossi@pec` then `mario.rossi@example.com` | Blocked, then allowed. The two rules are independent |
| 10 | On the Home, choose a paid mode and approve it on Shopify's approval screen | The amount and billing interval match the selected mode. After Shopify redirects back to the app, the Home shows the active plan and the **Turn on in checkout** action is available. Shopify may mark the transaction as a test during review; ordinary Production stores are still charged normally (D-129) |
| 11 | Turn the check off | The checkout stops being affected and the configuration is kept, so nothing has to be reconfigured |

## 6. Deliberate behaviours that may look like bugs

- **The trial never starts on its own.** Installing the app and opening it, any
  number of times, spends no trial day: the merchant decides when to begin. Until
  a trial or a payment is active, rules can be configured but the check cannot be
  turned on.
- **Saving rules does not turn the check on.** Two separate actions, by design: a
  merchant can prepare the configuration and choose when it starts affecting live
  checkouts.
- **The app never blocks on its own failure.** If the configuration cannot be
  read, if the entitlement has lapsed, or on any runtime error, checkout stays
  open. With Italian or not-yet-available billing and at least one Italian
  delivery, a required field that is absent blocks with a global error. If no
  delivery country is available, only fields that are present are checked and
  an absent field remains fail-open, unless the merchant has turned on the
  opt-in for orders without shipping and billing is Italian.
- **Store country is not an eligibility gate.** Non-Italian stores can use the
  Home, trial, billing and Validation. Only the checkout context determines
  whether the rules apply.
- **The trial runs once per store.** Uninstalling and reinstalling does not
  grant a second trial, and an existing one-time purchase is recognised again.

## 7. Declared limitations

- **Shopify POS is not supported.**
- **Later generations of recurring subscription orders are not covered.** The
  validation surface Shopify provides runs at checkout, not on the automatic
  renewals that follow. The initial subscription checkout is covered.
- **Accelerated checkouts** (Apple Pay, Google Pay, Shop Pay, PayPal) follow the
  compatibility Shopify declares for Validation Functions. Where a wallet is not
  available in the test environment, the server-side block is still verifiable
  through the standard checkout path.
- The app requires a single access scope, `write_validations`. It does not read
  customers, products or inventory. The app requests the optional scopes
  `read_orders` and `write_orders` together when the merchant turns on “In orders, save
  the tax code in uppercase and the PEC in lowercase” on the Checkout rules
  page: CF Ready then rewrites the two localized fields of new orders and of
  orders from the last 60 days, in memory, without logging or storing them.
- The home page shows how many orders from the last 30 days include a tax code
  and a PEC (Built for Shopify 4.2.3). Shopify does not expose how many checkout
  attempts a validation function blocked, so the app counts orders instead,
  reading only which localized fields are filled in, never their values. Without
  `read_orders` the card offers **Allow order access**, which requests that
  single scope from the home page.

## 8. Privacy

During checkout validation, tax codes and PEC addresses typed by customers are
**never sent to our systems**: the check runs inside Shopify's infrastructure
and its only output is an error message. If the merchant explicitly enables the
optional order-formatting feature (granting `read_orders` and `write_orders`),
the server reads and rewrites only those two fields in memory to standardize
casing, and never logs or stores them.

Full policy: `https://cfready.it/en/privacy`.

## 9. Contact

`info@cfready.it` — monitored during review; we answer within one business
day.
