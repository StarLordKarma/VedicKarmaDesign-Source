# Independent audio / PayPal / RU review

Date: **2026-12-04**. Reviewer role: `editorial_localization`, independent of the implementation author and Russian-guide translator. Branch: `codex/audiobook-shop-2026-12-04`; base: `e95fbbfd49f01f44afa2e6339e4e4d1dc901daf1`.

## Decision

**PASS for the bounded extension:** an explicitly unavailable PayPal choice, closed audio catalog infrastructure, four-language public shop navigation/copy and the exact Russian educational guide identified below. No actionable defect found in the reviewed current closed behavior. This is not approval to sell an audiobook, use a PayPal recipient, execute a payment, apply a withdrawal exception or treat the operator as a legally identified seller. Existing live-reading terms and the whole historical corpus are outside this approval.

The legal research and proposed four-language consent strings are in [LEGAL-AND-CONSENT.md](LEGAL-AND-CONSENT.md). They are draft implementation requirements, not accepted customer terms or a completed consent/confirmation pipeline. Production privacy/refund pages were not rewritten by this change.

## PayPal clarity and payment boundary

Read `reading-core/payments/copy.mjs`, `markup.mjs`, the changed order-submit handler in `reading-core/app.mjs`, and the production registration in `server/reading-site.ts`.

- EN, RU, ES and DE consistently say setup is pending and payment with PayPal is unavailable. The stub names no recipient, account, commercial approval, country workaround or payment URL.
- The radio is disabled, unselected, outside the active named radio group, linked to its explanation and omitted from submitted form data. It has no provider script, iframe or action. Existing card/crypto choices are not relabeled as PayPal.
- A tampered unsupported method is rejected by the client before any checkout request, rather than silently becoming a crypto invoice. The existing server booking schema rejects injected PayPal before creating an order/invoice in the regression test.
- No blanket no-refund, third-party immunity, PayPal-liability release or agreement-by-browsing clause was added to these customer-facing changes. The new legal brief requires explicit, readable future declarations only after the actual contract/jurisdiction is reviewed. It does not claim two consent boxes already operate in production.

## Audio gates and four-language scope

Read `shared/audio-catalog.ts`, `server/digital-shop-audio.ts`, associated tests and shop registration/navigation.

- `AUDIO_PRODUCTS` is empty; `audioCheckoutAvailable()` unconditionally returns false. Therefore the production audio list, preview routes and shop audio navigation remain unavailable. Renderer fixtures are synthetic tests, not published recordings.
- Required metadata distinguishes work rights from the specific recording rights and requires narration, quality, consent, payments, fulfillment and publication decisions. Missing, rejected and pending gates fail closed. These state strings are a necessary planning check, not proof that contracts or rights have been reviewed.
- Actual preview/master checks require distinct files, expected size/hash and bounded reading. The full master is not sent by an HTTP download route. Guessed preview IDs and alleged payment-success query parameters do not expose audio.
- Interface language and recording language remain separate. Four-language labels and descriptions do not pretend that one recording has four narration languages. No recording, runtime, public price, exclusive licence or narrator has been invented in the actual catalog.
- `night` and `on-the-move` are proposed discovery categories. Before opening the catalog for real recordings, apply the legal/editorial brief's actual rights, credits, listening-warning and non-therapy requirements to each edition. The currently hidden renderer's generic astrology footer is not a suitable universal description for an unrelated historical work; adapt it to actual released content during that future review. This does not affect the present empty/closed route.

The reviewed public shop uses RU/EN/ES/DE locale handling, localized main links, canonical/alternate links and the same corresponding guide locale. It does not silently supply EN when RU is missing. The RU fallback explicitly offers other named languages instead of calling them Russian. Paid draft-book preview remains a separately disabled review surface; this extension does not certify or publish those manuscripts.

## Russian guide: independent content and PDF acceptance

Read the complete new `ru` object in `reading-core/content/birth-chart-foundations.json` and compared it with the previously reviewed EN meaning. Independently viewed **all four Russian pages** at 893 × 1263 pixels through the image viewer. Strict pypdf parsing confirmed four pages and catalog `/Lang = ru`; every source title, introduction, section heading/body, prompt, worksheet field, repeated disclaimer and rights line appeared in extracted text after whitespace normalization.

The Russian edition preserves:

- Calculation / convention / symbolic interpretation as distinct layers; no predictive-validity claim.
- Western tropical versus Vedic sidereal/Lahiri/whole-sign methods and a date-dependent ayanamsha.
- Rahu/Ketu as nodes, uncertainty about unknown birth time and the Vedic service's time requirement.
- A clearly fictional incomplete Mercury-in-Aries example, observation and counterexample exercises, and no diagnosis or claims about hidden intentions.
- A private eight-field comparison worksheet; the free personal Western result remains distinct from this reusable guide.
- Complete educational/professional-advice limits, Russian reference URLs and the existing edition date. No native-human translation certificate, expert endorsement, human-only authorship or public AI label is asserted.

The wording reads coherently in Russian and preserves the same level of caution and instruction as the existing editions. No clipped Cyrillic text, missing glyph, heading/body collision, worksheet-rule overlap or footer collision was found on the inspected pages. This is a bounded editorial/layout review, not formal PDF accessibility certification or a physical printer proof.

Independently compared the EN/ES/DE source objects and all three existing PDF byte streams directly against Git HEAD: unchanged. RU is an additional edition, not a rewrite or substitution of the earlier editions.

### Approved Russian artifact identity

File: `reading-core/public/shop/birth-chart-foundations-ru.pdf`.

- Edition: 1.0; four pages; 53,152 bytes.
- SHA-256: `d97b7e6072281d2ca665f8fdd9d48952ec3e290a678ed9c78c1adf6a6b02bb65`.
- Source JSON SHA-256, including unchanged prior locales and new RU: `f2f30a088248853f7418011e20b5305b5bdbc4edbfde12f5337073b4a330f54c`.

**RU content/localization/PDF review passes for these exact bytes.** The coordinator may record this evidence in the versioned public-guide release manifest after the independent engineering gates pass. This does not approve any paid audio file. Content or binary changes invalidate the affected approval until rechecked.

## Reproducible checks

Executed:

`node_modules/.bin/vitest run server/payments/paypal-placeholder.test.ts server/digital-shop-audio.test.ts server/digital-shop-public.test.ts`

Final result: **3 files passed, 28 tests passed**. The first restricted run could not bind a temporary localhost listener (`EPERM`), leaving HTTP cases unexecuted. Re-running the same test selection with approved local-listener permission passed; no assertion was weakened. This was an environment restriction, not a failing payment attempt.

Also performed strict RU extraction/source-parity checks, direct unchanged EN/ES/DE source and PDF comparisons, per-page Russian image inspection, and `git diff --check` (pass). The coordinator separately owns full tests, build, 13-case browser/sandbox testing, published PDF verification, source publication and production checks. No external checkout, actual order, money movement, account registration or customer email was initiated by this reviewer.

## Reviewed source identities

| File | SHA-256 |
| --- | --- |
| `shared/audio-catalog.ts` | `428ad6036804a4db5f5ea433922b165030644dd24a9c119201973b91677a995e` |
| `server/digital-shop-audio.ts` | `9dc37bbe915b904e5370c92e5ae1ab1edf6c48fc9cfb11c682e5a0db370625f5` |
| `server/digital-shop-public.ts` | `8595412ce762c7d1e75818f473f7691e7017bdfe8f8c86d7e32a0edbc22ab6a3` |
| `reading-core/payments/markup.mjs` | `6c8e06b55b56cb8711a6ecf295302bed8b9b01c0d18b5212c8a9e16367f72d72` |
| `reading-core/payments/copy.mjs` | `5979b995303e305ee5eb4a846913fc4380c0c2f41d8f85a22f052762ba1599c3` |
| `reading-core/app.mjs` | `37bb07d44fc5f2f4e5474347ce033f31a9a210e24aa78282001189333799ea01` |

## Remaining commercial gates

Actual seller/contact/role, applicable-law and effective-version assessment, rights in every work/translation/performance/recording, genuine narration evidence, completed audio mastering/listening review, approved PSP/recipient, readable contract terms, valid declaration/confirmation evidence, private entitlement/refund/revocation handling and publication approval remain required before audio sales. The disabled PayPal stub supplies none of those approvals. Passing these tests does not establish a right to use another person's PayPal, extinguish statutory rights or enforce a general no-refund policy.
