# Versioned non-European sales restriction

Checkpoint: 11 December 2026. This is a conservative business restriction for the four new PDF editions, not a finding that consumer, seller, tax, privacy or payment obligations cease to apply. It neither conceals anyone's identity nor proves a buyer's real location. No IP geofence, nationality check, payment-card-country check or external location API is implemented.

## Product contract and boundaries

A new offer may declare `legal.marketPolicy: { id: "europe-excluded-2026-12-11-v1" }`. Unknown policy IDs, null policies and policy objects containing override fields fail release validation. A customer cannot submit a replacement policy or exclusion list. The runtime catalog is not changed by this patch; the release coordinator adds this policy only to the four reviewed new PDF SKUs after the other release gates are satisfied.

The policy is optional for backward compatibility. Existing offers/fixtures without it keep their prior country-free contract. Existing stored order snapshots are not rewritten. Private order status, prior pending payment handling, grants, file downloads, owner review and personalized-reading rails are not subjected to a new country test.

For a policy-bearing new purchase the buyer must select an actual country/area of residence and affirm, using an initially unchecked declaration, that the selected residence is correct and their current location is outside all excluded markets. Selection starts empty; interface language is not used to infer residence. The four-language notice is visible before payment. Excluded choices are marked unavailable and prevent submission. These remain self-declarations: a dishonest buyer can misrepresent their residence/location, and the feature must not be presented as verified geolocation or complete prevention of cross-border sales.

## Country universe and exclusions

`shared/shop-market-policy.ts` contains a frozen 249-code ISO 3166-1 alpha-2 universe and a frozen, versioned list of **86 excluded country/area codes**. Exact uppercase codes are required. Unknown, user-assigned or alternate codes such as `ZZ`, `XX`, `EU`, `UK` and `XK` cannot be used to bypass a restriction; `GB` is the accepted code for the UK and is excluded. No political recognition or sovereign-status claim is made by the UI's country/area labels.

The restriction includes:

- All **51** UN M49 Europe country/area codes, covering EU members in that region, EEA states, the UK, Switzerland, microstates and European dependent areas. The entire Russian Federation is excluded, not only its European portion.
- Conservative additional Europe/Asia boundary or associated cases: `AM AZ CY GE KZ TR`. This explicitly includes EU Cyprus, Armenia, Azerbaijan, Georgia, the whole of Kazakhstan and Türkiye; it is broader than the UN geographic Europe category.
- Conservative European-associated overseas areas: `AI AW BL BM BQ BV CW FK GF GL GP GS IO KY MF MQ MS NC PF PM PN RE SH SX TC TF VG WF YT`. This includes relevant French outermost areas, EU-associated overseas areas, UK-associated territories and Norway's Bouvet Island. Their inclusion is a business choice and does not assert that every area is part of Europe or subject to identical EU law.

Reserved/exceptional aliases for subareas do not create an alternate allowed market: they are rejected unless present in the assigned-code universe, and their relevant parent country/area above is restricted. An allowed value only passes this geographic business filter; it does not certify local trading legality, provider coverage or payment eligibility. All other release and payment checks continue to apply. Any future list change requires a new policy version and review, not silently replacing the policy attached to historical orders.

Primary references checked 11 December 2026:

- [UN Statistics Division M49 overview](https://unstats.un.org/unsd/methodology/m49/overview/): country/area alpha-2 codes and the statistical Europe grouping; its Asia grouping shows why the conservative additions are separate.
- [ISO 3166 country codes](https://www.iso.org/iso-3166-country-codes.html): assigned alpha-2 codes, maintenance and the distinction from reserved/user-assigned codes.
- [European Commission overseas countries and territories](https://international-partnerships.ec.europa.eu/countries/overseas-countries-and-territories_en): associated overseas areas are not uniformly EU territory; the policy deliberately restricts rather than making an EU-law equivalence claim.

## Backend and frozen evidence

`buyerCountry` and `consents.marketDeclaration` are optional schema fields so old requests parse without new default fields. For a policy-bearing offer, omission, an excluded/unknown/non-ISO value or any declaration other than true is rejected before database, invoice, wallet provisioning or payment work. The server applies the offer's policy, not a customer-supplied policy. No buyer name, phone or full address is added.

An accepted new order freezes `buyerCountry` plus the policy ID, complete exclusion list, exact localized declaration, UTC acceptance time, self-declaration assessment and current-location declaration in `termsSnapshotJson`. The declaration is also included among the frozen transaction declarations for the durable confirmation. The existing `shopOrderIdentity` already hashes the exact `termsSnapshotJson` bytes, so changing the recorded country or policy invalidates that identity. No new column or migration is required. Old snapshots and old identity calculations remain unchanged.

Protected order status may display the recorded country. It does not re-evaluate an existing purchase against a new country or current policy. The new data is not added to optional audience events or customer-data logs. Existing record-access/retention duties remain applicable.

## Verification and release limits

Tests cover the 249 distinct recognized codes, all 86 exclusions, the EU/EEA/UK/CH and conservative territory/boundary cases, invalid aliases and forged policies, rejection before DB/provider work, eligible declarations, unchanged no-policy requests, the actual create path's captured frozen snapshot, identity-hash tampering, four-language empty/default choices, blocked-country submission and initially unchecked declarations. Existing UI tests verify the extra hidden/disabled field does not add a consent requirement to legacy offers.

The snapshot unit test uses a bounded in-memory DB protocol fixture around the real create method and stops before provider work; it is not claimed as an additional MySQL concurrency test. The earlier real-PDF/MySQL acceptance remains separately recorded. Root must review and independently verify this patch and the four actual offer definitions before controlled release. New shop cards remain default-off while the USD 3.99 card-provider route is unverified. No production edit, deployment, migration, transaction or catalog publication is performed by this preparation work.

Author verification receipt, 12 December 2026: the completed five-suite run passed 108 tests (market policy, checkout UI, new-card creation gate, independent security and existing shop routes); the full TypeScript check passed. The prior final six-suite run on 11 December passed 110 tests including merchandising. These are overlapping scoped runs, not additive unique totals. The market-specific cases include all four payment methods rejecting missing/excluded country or an unchecked declaration before DB/provider work. Later coordinator/independent and actual-MySQL release acceptance remain separately recorded.
