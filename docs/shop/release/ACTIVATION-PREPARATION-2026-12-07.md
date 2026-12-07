# Paid activation preparation — 7 December 2026

This branch adds an owner sales review, eligible paid-product storefront cards, consented product-view/click measurement and shop-specific legal pages in EN/RU/DE/ES. It records the seller contact supplied by the owner. It does **not** release any paid SKU or enable checkout. User authorization to sell is recorded separately from product/provider/storage verification.

## Validation

- Full local suite with the CI's bounded concurrency:989 passed,44 conditional skipped. An earlier unbounded run produced16 timeouts across unrelated suites while the host was paused; every failure cleared in the bounded rerun. No assertion was weakened and no timeout setting was increased.
- TypeScript check passed. The added aggregation assertion is in the existing disposable-MySQL service suite and needs the actual database CI job before release.
- Isolated Chromium:61 checks passed over four languages and390/1440px widths. Checked product language/price/actions, no audience ID or events before consent, opt-in measurement, revocation removing IDs, GPC, readable seller contacts, absence of horizontal page overflow and no page exceptions. All traffic and products were synthetic, without real payments or customer emails.
- The first visual run exposed a long mobile legal heading; responsive font sizing and wrapping fixed it. The corrected four-language/eight-viewport run passed. Root visually inspected the full German390px shop and Russian390px privacy screenshots. Screenshot generation alone is not claimed as visual inspection of every screenshot.
- HTML sales authorization rejects anonymous and non-owner callers before querying. JSON errors do not expose database details. SQL uses aggregate values and the existing schema, without a new migration.

Independent engineering review found that operational counters covered only the current period. The correction covers both comparison periods by latest status update, including late failures of older orders; actual-MySQL regression assertions were added. Verification of that correction is required at the final branch head.

Independent editorial and engineering reviews also required explicit90-day traffic coverage, matching the actual purchasable catalog, shop-specific legal links at product entry, clear fixed-edition language names, analytics wording scoped to events, and the durable-contract-confirmation condition for applicable withdrawal loss. These corrections are implemented; final head verification supersedes the earlier check counts.

## Remaining activation work

Four private16-page Moon Phases Planning Journal2027 editions exist; proposed price399cents each, not a live price. Their masters remain outside Git and the public source mirror. After agents resumed, platform_research independently read all4 manuscripts, inspected all64 pages individually and compared the current renders with a fresh in-memory render. Content, astronomy, translation and layout received a bounded PASS at the four hashes recorded in the private manifest. No native-speaker/professional or legal certification is claimed. Private upload, exact stored-byte/hash and private-access tests, final release review and actual existing provider eligibility/minimum/fee acceptance remain pending. Full audiobooks remain unready and hidden.

The extension connection to Northflank reported Debugger unattached. Native fallback showed the current main3e3a4b9 shell, but user activity changed the active tab before command entry; keyboard interaction stopped. No storage secrets, credentials or customer rows were read. After the owner reconnected Chrome, root attempts still timed out; a separate read-only agent attempt could not obtain a working tab binding. No configuration probe was executed. No verified upload or configuration change is claimed. Current observed app remains Running1/1 at the previous release, with CDoff. New code needs CI, controlled promotion and live URL/source checks before it is called deployed.

The existing fortnightly automation was updated in place. It compares real full-period evidence, distinguishes failed checkout/delivery from demand and prepares replacement candidates without deleting existing buyers' files or changing their purchase-time conditions.

Final review correction also counts payment-row-only provider failures and receipts awaiting owner acceptance, without double-counting an order. New MySQL regression checks include a prior-period failure, an old order updated recently, an order stuck preparing with a failed payment, and both records failed.
