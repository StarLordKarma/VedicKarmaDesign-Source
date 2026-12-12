# Removal of residence selection and European sales restriction

Owner instruction: remove residence country selection and current-location attestation; retain interface and purchased-edition language. This is a technical change, not a statement that mandatory law ceases to apply or a certification of compliance in every market.

New checkout has no country/location controls or country-derived defaults. It does not infer a buyer's country from language. The server no longer applies the European creation gate to any payment method. Valid stale country/declaration fields from older open clients are accepted for compatibility and discarded before the new request hash, condition snapshot and payment preparation. New product definitions do not carry the obsolete market policy; current terms/privacy/storefront do not state a geographic prohibition or require residence data. The agreed purpose/mandatory-rights notice remains.

Old order snapshots, identity hashes, existing entitlements and historical receipts are not rewritten. Private historical APIs/receipts may still contain previously recorded country data; they are not a new country requirement. The four PDF editions, USD3.99 price, masters/hashes,365-day download access and payment-provider behavior are unchanged. No unfinished withdrawal modules, new migration, new provider or financial transaction is introduced by this branch.

Version: digital-2026-12-12-no-country. Before binding submission the checkout also summarizes the actual edition, PDF language, format, quoted price and access period. Unit transport fixtures submit all16 interface/edition combinations without country/location data, with an explicit payment method and required ordinary consents. No real order/provider request is made by those fixtures.

Verification: focused frontend/legal/disclaimer/security93tests passed; backend60tests passed; independent82tests passed (overlapping, not additive); TypeScript passed. Final full suite, GitHub CI, controlled deploy and actual public checks must be recorded at release. The previous country-exclusion design documents are historical, not the current release policy.

Final local checkpoint: full suite1057passed/45conditional skipped; TypeScript passed. No source was changed after this final run except this factual documentation. No production order, payment or email was created.
