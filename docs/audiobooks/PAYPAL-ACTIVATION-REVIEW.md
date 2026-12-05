# PayPal activation review

Checked: **4 December 2026**. Read-only official-source review. No account login, registration, payment or support message was attempted. Recipient addresses and private commercial arrangements are intentionally excluded from this public-source document.

## Decision

**An email address alone is insufficient to activate the proposed automated checkout.** It does not establish account control, current merchant eligibility, approved seller identity, API credentials or fulfillment verification. Keep the existing unavailable placeholder until the concrete account and integration checks below pass. This is a readiness decision, not a blanket prohibition on legitimate delegated merchant arrangements.

## Published rules

1. The Polish agreement, updated 4 November 2026, covers Polish-resident accounts and requires a Business account when primarily selling. It permits expressly granted third-party permissions while retaining holder responsibility. It prohibits sharing account passwords, commercial payments disguised as personal transactions, false information, and using another account to circumvent restrictions. The applicable agreement may differ for a Personal account opened before 30 April 2026 without later assent; establish that version. Commercial Entity Agreements apply when specified thresholds/activity trigger them. [Polish user agreement](https://www.paypal.com/pl/legalhub/paypal/useragreement-full?locale.x=en).
2. Business-account user management supports separate logins and privileges for authorized users; this is a documented alternative to sharing the primary login. Availability and verification of a particular delegated user still require account-specific confirmation. The Polish help URL could not be retrieved; the official international help page and PayPal's own walkthrough support the feature generally. [Manage users](https://www.paypal.com/an/cshelp/article/how-do-i-manage-users-on-my-business-account-help274), [PayPal walkthrough](https://www.youtube.com/watch?v=mLSjxeLmd-g).
3. PayPal's REST guide, updated 17 June 2026, explicitly requires a Business account for going live. An app client ID identifies the integration; its secret obtains OAuth tokens. Secrets must remain secure. Sandbox buyer/seller credentials and live credentials are distinct. [REST setup](https://developer.paypal.com/api/get-started/), [Standard Checkout setup](https://developer.paypal.com/studio/checkout/standard/getstarted).
4. PayPal's currently accessible Russian policy-update page still describes suspension of certain services. Its publication date is 16 September 2024; it does not resolve every present cross-border delegation scenario. Do not infer restored availability or an automatic right to serve a suspended market from another country's account. [Official Russian policy notice](https://www.paypal.com/ru/legalhub/paypal/upcoming-policies-full?locale.x=en_RU). The original suspension announcement is dated 5 March 2022. [PayPal announcement](https://newsroom.paypal-corp.com/2022-03-05-paypal-ceo-dan-schulman-message-ukraine).
5. Server-side webhook signatures must be validated over HTTPS. Checkout documentation instructs fulfillment after `PAYMENT.CAPTURE.COMPLETED`; a browser return, payer approval or customer-supplied “paid” value is insufficient. [Security requirements](https://developer.paypal.com/security-guidelines), [Checkout webhooks](https://developer.paypal.com/payment-methods/webhooks/).

## Account and commercial readiness evidence

These are project release checks, not a claim that every point requires a separate PayPal contract:

- Establish the actual merchant/seller, account holder, account country/type, current receiving capability and applicable agreement. A linked card/bank or past verification alone does not establish these facts. Confirm the recipient identity privately through the legitimate account holder; never infer it from an address.
- If primarily selling through a Personal account, establish a compliant Business-account path before the live REST integration. Conversion must be performed by the legitimate account holder using accurate information, with PayPal eligibility/KYC completed.
- Where seller, site operator and recipient differ, document genuine roles, authority, settlement/refund/chargeback responsibilities and accurate customer-facing seller information. Obtain an account-specific written PayPal assessment for any unresolved cross-border/delegated arrangement, including markets served and the actual goods. A private agreement alone does not override PayPal restrictions; authorized delegation itself is not automatically prohibited.
- Grant only necessary official user/API permissions. No shared primary password, false account identity or account-country workaround. Identify who handles disputes, refunds and regulator/customer requests.
- Confirm which checkout product, currencies, funding methods and fees are enabled for that actual merchant. Check the applicable merchant fee schedule at activation rather than applying a generic rate. [Polish merchant fees](https://www.paypal.com/pl/business/paypal-business-fees?locale.x=en_PL).

## Engineering release checks

Use authorized sandbox credentials first, stored outside Git and public assets. Implement server-created orders and server capture; freeze SKU, amount, currency and merchant identity. Verify provider signatures and reconcile capture/order/payee identifiers before idempotent fulfillment. Test pending/denied/duplicate events, amount or merchant mismatch, abandoned checkout, refunds and disputes. Keep file entitlements private and revocable under the reviewed terms. Configure live credentials only after sandbox and merchant checks pass, using private deployment configuration; never ask for passwords or secrets in a public document.

A manually generated commercial payment link or invoice is a different product flow and still needs verified merchant eligibility, honest seller information and reliable reconciliation before delivery. Replacing the disabled control with an email-based link would not satisfy the automated checkout requirements.

## Unknowns remaining

No evidence was inspected that proves the proposed recipient's identity, Business conversion, permitted merchant relationship, exact account agreement, country-specific permission or live API capability. No particular commercial arrangement was rejected by PayPal during this review; equally, no account-specific approval was established. The current storefront implementation contains neither a PayPal provider nor authenticated PayPal fulfillment, so activation also requires implementation and regression testing, not only configuration.
