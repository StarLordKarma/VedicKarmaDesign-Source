# Editorial, localization and organic acquisition contract

Status: planning and review only. Date: 2026-12-03. None of the planned products below is a completed or approved digital file. No price, delivery promise, listing, review, bestseller claim or launch date is approved by this document.

## Evidence and scope

The repository is `StarLordKarma/VedicKarmaDesign`; its public source mirror is `StarLordKarma/VedicKarmaDesign-Source`. The documented domain is `https://karmalifedesign.com`. This review uses the checkout based on `1fa065dcbcc4c8f0410affe7c999a7bf576d2f88`, not uncommitted changes in the older working directory.

The actual site uses server-rendered public reading pages (`server/reading-site.ts`, `reading-core/site.mjs`) as well as a React client. SEO routes and URLs are controlled by `shared/seo.ts` and `server/_core/seo.ts`. The shop must fit the serving architecture; a React page alone would not demonstrate that the public route works.

The existing free product is a **personal Western tropical mini reading**, calculated on the website without mandatory email or registration. Its scope is Sun, Moon and Ascendant where birth-time certainty allows it. Evidence: `reading-core/free-preview-copy.mjs`, `server/free-preview-page.ts`, `server/free-preview.ts`, `docs/FREE-FUNNEL-2026-11-15.md`. The downloadable fictional sample is a separate demonstration, not the visitor's personalized free PDF. Neither is a completed downloadable study guide. The planned guide must distinguish the Western and Vedic methods rather than treating them as interchangeable.

The new shop concerns reusable, non-personalized educational PDFs, ebooks and workbooks in **two equal editorial lines: Western astrology and Vedic astrology / Jyotish**. Starter guides, houses workbooks and planet/graha material require separate tradition-specific editions and product IDs; a silent language or method switch is prohibited. A print edition through Amazon KDP is a possible later external channel, not physical inventory or fulfillment on this site. No replacement of the current free funnel is authorized by this plan. The implementation currently proposes 12 draft SKUs: five Western, six Vedic and one undated reflection journal. Seven families are described below; family count is not SKU count.

## Shared workflow and review contract

The coordinator owns one catalog state and one release manifest. Each role submits evidence against the same immutable product ID, locale and revision. A chat message saying “looks good” is not a gate artifact. No individual can bypass a failed gate by changing a marketing label.

Each review handoff must contain: product ID; EN source revision/hash; ES and DE revision/hash; scope examined; sources or licensed asset records; findings by severity; corrected examples; reviewer role; review date; decision (`pass`, `fail`, or `blocked`); evidence path. Missing information is `blocked`, never implicitly `pass`. A source edit invalidates dependent translation, rendering and publication approvals. A translated edition is releasable only for its own approved revision.

| Gate | Owner | Required evidence | Fail/blocked examples |
| --- | --- | --- | --- |
| Content | Relevant Western/Jyotish editor and factchecker | Every substantive traditional/method claim mapped to source, school and section; examples independently checked; exact deliverable scope | Invented quotations, chart contradictions, unexplained school mixing, fatalistic certainty |
| Rights | Asset/license reviewer | Authorship and rights ledger for text, translations, images, fonts, charts and data; attribution and redistribution terms | Copied modern translation, unlicensed deity artwork, no commercial PDF embedding rights |
| Disclaimer | Editor | Visible product-page and opening-PDF limits, description of symbolic practice and actual product type | Medical, legal or financial claims; certainty about death, illness, pregnancy, wealth or another person's private state |
| Translation | EN/ES/DE reviewers | Segment parity, terminology glossary, final native-level copy review and rendered artifact check for every advertised language | Missing caution, altered numbers, Spanish or German text falling back to English, misleading “free” or “personalized” wording |
| Payment | Compliance/security reviewer | Merchant and payout eligibility for actual operator, permitted content, agreed provider terms, verified integration mode | Assumed approval from possessing a bank account; third-party PayPal receiving funds without written acceptance |
| Fulfillment | Engineer and QA | Exact file version/hash bound to order, authorized access, retries/replay/concurrency/refund/expiry tests | Public predictable file URL, unsigned webhook, delivery on browser return, duplicate email after retry |
| Publication | Coordinator and independent QA | All prior evidence current; approved metadata, price/currency/refunds if sold; verified live landing/listing; rollback and source offer | Draft PDF, placeholder marketplace URL, Product/Offer metadata claiming stock before sale readiness |

All paid release gates are currently blocked/unreviewed for the planned catalog. Preview visibility is not approval for sale. A free download still needs content, rights, disclaimer, translation, fulfillment/privacy and publication checks; a price of zero is not a bypass.

## Western and Jyotish methods and factual boundaries

Western material must declare its tropical zodiac and the house method used in worked examples; a generic claim that all Western astrologers use the same house system is unacceptable. Signs, houses, aspects and nodes require their own checked definitions. Do not import nakshatras or Vimshottari periods into a Western edition without an explicitly labeled comparison. An independently reviewed Western example needs the same reproducible inputs and boundary checks as a Vedic example.

Current preview metadata uses `houseMethod: whole-sign` for the six Vedic proposals as a **planned** convention, `declared-per-example` for the five Western proposals with the choice explicitly pending review, and `not-applicable` for the undated reflection journal. These fields describe future manuscript requirements; no calculation or chart example is executed by the shop. Whole-sign metadata agrees with the existing Vedic calculator's declared method, but matching a code declaration does not certify the future book. Every actual worked example still requires the source-backed review above.

Use a named method rather than “the one true Vedic system.” The existing calculator documents sidereal Lahiri, D1/D9, 27 nakshatras and four padas, Parashari full-sign graha drishti and Vimshottari periods. This is repository behavior, not independent scholarly validation or a promise to include all of it in these ebooks. The README explicitly leaves special Rahu/Ketu drishti unasserted because schools differ.

For educational examples, record zodiac, ayanamsha, house convention, node convention, reference timezone and source/version where relevant. Use fictional or appropriately consented data. Do not copy real customer charts. Distinguish an astronomical position from a traditional interpretation and from an original reflection prompt. Rahu/Ketu are lunar nodes, not physical planets. Sun and Moon are included in the traditional graha category; avoid claiming all nine grahas are physical planets. Do not mix Western tropical signs into a sidereal example without a labeled comparison.

Nakshatra symbolism, deity associations, rulership, pronunciation and school-specific interpretive claims need a source ledger before manuscript approval. A list generated by a model is not a source. Verify all 27 entries, boundaries, padas and transliteration consistently. Avoid presenting modern personality descriptions as translated ancient verses. Primary text editions/translations must be identified precisely; quotation and translation rights require separate checking.

For any calendar with actual lunar dates, add an ephemeris and independent calculation gate: year, timezone, UTC conversion, daylight-saving handling, event definition, rounding, edition date and correction procedure. An undated reflection journal avoids calendar claims but must still be reviewed as editorial material. No auspicious-trading, medical scheduling or guaranteed-result claims.

## Catalog briefs: seven product families with separate traditions

These are working titles and proposed outlines, not product listings. Family labels below are editorial references; the typed catalog is authoritative for implementation IDs. Western and Vedic variants must be separate SKUs, not a merged single PDF unless an approved comparison product explicitly says so. Page counts and prices remain unset until authored, designed and tested. File format, intended printing size and screen accessibility are to be confirmed per edition.

| ID / working EN title | Working ES title | Proposed contents | Product acceptance |
| --- | --- | --- | --- |
| Free Birth Chart Guides — Western / Vedic | Guías gratuitas de la carta natal — occidental / védica | Separate introductory editions: what a chart represents; a labeled method-specific diagram; reliable birth information; terminology; next study steps | Original standalone guides with separate SKUs; labeled fictional diagrams and methods; explicit non-personalized scope; no email requirement invented; clearly distinct from existing Western mini reading |
| Starter Guides — Western Astrology / Jyotish | Guías iniciales de astrología occidental / Jyotish | Separate editions: method and limits; chart legend; signs, houses, planets or grahas; tradition-specific basics; guided fictional example; glossary | Two separately reviewed manuscripts and SKUs; Western tropical with named house convention; Jyotish sidereal Lahiri with named house convention; explanations and exercises fit that method; no false certification claim |
| The 12 Houses — Western / Vedic workbooks | Las 12 casas — cuadernos occidental / védico | Separate editions: house versus sign; twelve study units; declared tradition-specific themes; fictional examples; observation versus interpretation worksheet | Separate SKUs and answer keys; all 12 houses covered evenly; no placement treated as diagnosis or destiny; no unexplained switch between house systems or zodiac conventions |
| `twenty-seven-nakshatras` — 27 Nakshatras: An Introduction | Introducción a los 27 nakshatras | Definition and segmentation; how to read an entry; 27 sourced entries; padas; symbols in context; comparison worksheet; glossary and references | All 27 distinct, correctly ordered entries; names and boundaries independently checked; no caste, gender, ethnicity or compatibility stereotypes; reflective prose labeled modern |
| Planets / Grahas — separate field guides | Planetas / Grahas — guías separadas | Western: declared selection of planets/luminaries, aspects and nodes where included; Vedic: meaning of graha, nine grahas including Rahu/Ketu as nodes, sourced traditional associations; chart-reading questions | Separate SKUs; Western selection and aspect conventions explicit; nine Vedic entries under declared tradition; astronomical and symbolic terms separated; no health, fertility, financial or character verdicts |
| `lunar-reflection-journal` — Lunar Reflection Journal | Diario de reflexión lunar | How to use an undated journal; noticing and recording; phase-themed optional prompts; weekly reflection; counterexamples; personal intentions | Undated first edition; observational lunar-phase reflection with no zodiac/house interpretation; if a later edition introduces Western or Vedic claims, declare and review that method; no unverified event times; prompts allow disagreement and ordinary variation; no claim that phases cause mood or bodily effects; writable/print-tested layouts |
| Study bundles — Western / Jyotish libraries | Bibliotecas de estudio occidental / de Jyotish | Clear list of approved component editions; suggested learning order; index; shared glossary; reuse instructions | Only approved existing component files; separate method-specific bundles unless explicitly labeled comparison; exact language/versions and overlap disclosed; each component's rights and corrections tracked; no invented savings or duplicate product disguised as bonus |

Production order: a free-guide prototype and one small Starter sample from each line first; then a focused workbook in each line. Equal support for Western and Vedic astrology does not imply unreviewed equal-length manuscripts or publication on the same day. This is an editorial dependency choice, not validated demand. Commission the full 27-entry volume only after a small sample establishes sustainable quality. A bundle cannot precede finished components. Any demand estimates must be supplied by real platform/search evidence and labeled by method; this document contains no traffic or sales forecasts.

## EN/ES/DE language contract

Maintain stable product IDs across EN, ES and DE. Shop support for German is mandatory alongside English and Spanish; a locale cannot be replaced by an untranslated English file. Use neutral international English, Spanish with consistent informal `tú`, and German with consistent formal `Sie`, matching the existing public experiences. RU is outside this new shop scope; the existing four-language website and funnel must remain unchanged. Avoid automatic literal translation of “reading” into `lectura` where the product is a study guide: describe `guía`, `cuaderno de estudio` or `diario`. Do not call a static PDF `tu carta natal personalizada`.

| Concept | EN | ES | DE | Rule |
| --- | --- | --- | --- | --- |
| Traditions | Western astrology; Vedic astrology / Jyotish | astrología occidental; astrología védica / Jyotish | westliche Astrologie; vedische Astrologie / Jyotish | Equal lines, distinct methods; introduce terms and do not conflate zodiacs |
| Chart | birth chart | carta natal | Geburtshoroskop | Distinguish diagram from personal interpretation |
| House | house | casa | Haus | Do not interchange with sign / signo / Zeichen |
| Sidereal / tropical | sidereal / tropical zodiac | zodiaco sideral / tropical | siderischer / tropischer Tierkreis | Method distinction stays visible |
| Lunar node | lunar node | nodo lunar | Mondknoten | Rahu/Ketu never translated as physical planets |
| Nakshatra / pada | nakshatra / pada | nakshatra / pada | Nakshatra / Pada | First use includes plain-language definition; one consistent transliteration style |
| Draft | In preparation | En preparación | In Vorbereitung | Does not imply available stock, a launch date or purchasability |
| Free guide | free educational guide | guía educativa gratuita | kostenloser Lernleitfaden | Only used as an active download claim once approved file exists |
| Workbook | study workbook | cuaderno de estudio | Arbeitsheft | Do not call a static workbook a personal consultation |
| Bundle | study bundle | colección de estudio | Lernpaket | List actual components, language and versions before sale |
| Whole-sign houses | whole-sign houses | casas de signo entero | Ganzzeichenhäuser | A named convention, not a universal rule of the tradition |


Recommended reusable disclaimer EN: “Astrology is a symbolic interpretive tradition, not a scientifically validated way to predict events. This educational material is for study and reflection. It is not personalized professional advice.” ES: “La astrología es una tradición interpretativa simbólica, no un método científicamente validado para predecir sucesos. Este material educativo sirve para el estudio y la reflexión. No constituye asesoramiento profesional personalizado.” DE: “Astrologie ist eine symbolische Deutungstradition, keine wissenschaftlich bestätigte Methode zur Vorhersage von Ereignissen. Dieses Lernmaterial dient dem Studium und der Reflexion. Es ersetzt keine individuelle fachliche Beratung.” Product pages and all deliverable formats must identify fictional examples accurately. The owner does not authorize public AI labels on this project. If a channel requires a customer-facing AI declaration for an artifact, mark that artifact/channel BLOCKED rather than omitting a mandatory declaration or publishing against the owner's preference. Required private declarations to a platform must be truthful; do not infer that a private declaration permits a missing public one. Do not claim human-only authorship or expert endorsement without evidence.

The translation checklist includes headings, bookmarks, alt text, diagram labels, exercise answers, disclaimers, file names, metadata and embedded links. Compare numerical values and terminology side by side. Review accents, punctuation, overflowing text, font embedding and text extraction in the final PDF. Use reviewers able to assess the relevant Spanish and German prose; automated parity checks and this agent review do not certify native-language publication quality. German checks include consistent Sie/Ihr forms, idiomatic compound nouns, umlauts/ß, quotation marks, case endings, plural forms and hyphenation in the actual artifact. The shop must expose EN/ES/DE descriptions and UI; RU is not required for this shop. Existing four-language pages and services are a separate unchanged scope.

## Anti-slop and originality acceptance

Each section must answer a specific reader question, teach a distinct concept, give a concrete worked example or supply a usable exercise. Delete interchangeable encouragement, repeated adjectives, grand promises, “unlock your cosmic destiny” framing, empty summaries and paragraphs that repeat a heading. Do not fabricate teachers, credentials, testimonials, historical anecdotes, sources, research or ancient quotations.

Keep an author/change ledger. A reviewer samples adjacent entries for repeated structure and claims; all 27 nakshatra entries receive full claim checking, not only a spot check. Worksheets must have a reason to exist and enough writing space. Examples must show what the reader can and cannot infer. Readers can disagree with an interpretation without being told they are resisting or unevolved. Avoid fear-based upsells and paid remedies presented as necessary to avoid harm.

Final manuscript gates include originality review, source traceability, useful exercise completion by a fresh reader, comparison against the outline, factual consistency, and one editorial pass performed without access to the generation prompt. Corrections are made in source before EN/ES/DE re-rendering, never only in a storefront description.

The user requires this quality standard across all products, advertising and materials. Apply it to every new PDF/ebook/workbook/calendar, cover, diagram, worksheet, metadata field, catalog card, sample, storefront description, Pin, board description, email and channel-specific listing in each of EN/ES/DE. No format or language is exempt. Record one inventory row per actual artifact/version/language and the specific checks performed. A general style statement is not proof that the legacy website, earlier reports, private files or all historical marketing were reviewed. Those remain outside this change unless separately inventoried and checked.

Remove low-quality repetition, generic filler and accidental drafting/tool scaffolding from customer copy; rewrite around useful original examples and verifiable facts. Keep honest authorship and provenance records. Do not promise invisibility to AI detectors, manufacture a human-only origin, or conceal a platform-required AI declaration. Where public AI labeling is required, the owner's no-public-label constraint blocks publication on that channel; do not add an unsolicited label or evade the requirement. Legal/platform disclosure and source-license notices stay intact. The channel-specific rules and quality/disclosure contract belong in `AI-QUALITY-AND-DISCLOSURE.md`; quality approval cannot replace those checks.

## Pinterest: verified evidence versus next actions

Repository search on 2026-12-03 found a historical note in `docs/promotion/PLAN-2026-10-23.md` saying a free business account existed. It contains no account URL, current access proof or claim confirmation. `client/index.html` contains Google verification, not Pinterest `p:domain_verify`. A tracked-source search found no Pinterest claim tag, token file or claim result. This **does not prove the domain is unclaimed**: DNS-based claiming or a removed verification file would not necessarily appear in code. Current Pinterest account ownership and claimed-domain state remain unverified.

The official [claim-your-website instructions](https://help.pinterest.com/en/business/article/claim-your-website), checked 2026-12-03, describe supported verification mechanisms including HTML tag/file and DNS TXT. Obtain the actual account-generated value through an authorized account session; never invent it. Confirm the result in that account after implementation. Claiming is distinct from adding a Pinterest conversion tag: do not introduce tracking scripts or change consent behavior merely to verify ownership.

Proposed boards, not created boards:

| EN board | ES board | DE board | Initial honest content |
| --- | --- | --- | --- |
| Jyotish for Beginners | Jyotish para principiantes | Jyotish für Einsteiger | Original chart vocabulary and method distinctions |
| Birth Chart Study Notes | Apuntes sobre la carta natal | Lernnotizen zum Geburtshoroskop | Labeled educational diagrams; no “this is your chart” claims |
| Astrology Journaling | Diario y reflexión astrológica | Astrologie und Reflexion | Original reflection prompts, explicitly symbolic |
| Western Birth Chart Basics | Claves de la carta natal occidental | Grundlagen des westlichen Geburtshoroskops | Existing real mini-reading funnel, labeled Western/tropical |


Do not post links to the shop preview or drafts. Start with a useful standalone Pin and a matching **already published and verified** destination. The official [rich Pins guidance](https://help.pinterest.com/en/business/article/rich-pins), checked 2026-12-03, conditions product rich-Pin display on merchant guidelines and in-stock products. This plan is organic editorial acquisition; it does not assert eligibility for catalogs, product Pins, paid ads or a verified merchant program for digital astrology material. Those require separate policy checks.

Known existing destination paths, to recheck live before posting:

- EN: `https://karmalifedesign.com/free-reading?lang=en&utm_source=pinterest&utm_medium=organic&utm_campaign=free_reading_en&utm_content=western_basics_01`
- ES: `https://karmalifedesign.com/free-reading?lang=es&utm_source=pinterest&utm_medium=organic&utm_campaign=free_reading_es&utm_content=western_basics_01`
- DE: `https://karmalifedesign.com/free-reading?lang=de&utm_source=pinterest&utm_medium=organic&utm_campaign=free_reading_de&utm_content=western_basics_01`

These are proposed tracking variants of a real application route, not a claim that Pins or campaigns exist. They lead to Western tropical mini readings. A Jyotish PDF-guide Pin must wait for its own approved destination. Do not send a “free Vedic PDF” promise to these URLs.

For each Pin, the publication handoff records language, artwork rights, exact overlay and description, destination, UTM, actual landing-language check and review decision. Use descriptive alt text and legible contrast. Do not keyword-stuff, mass-publish near duplicates, show fake PDF spreads, promise diagnostic accuracy or claim guaranteed income/relationship outcomes. A/B tests are proposed experiments until real account evidence exists.

## SEO and measurement acceptance

Preview pages remain outside sitemap and navigation and carry `noindex, nofollow`; no Product/Offer structured data, fake prices, stock, ratings or external purchase links. After editorial and commercial approval, add unique EN/ES/DE metadata, canonical/hreflang behavior and a publication-only sitemap entry. Confirm that language switches preserve the same product and do not take a Spanish or German visitor to an English file. Use only actual published screenshot assets.

Catalog cards must state the product format, intended level, language and non-personalized nature. Explain bundle overlap before purchase. File size, page count, printing requirements, accessibility and update/refund rules must describe the approved artifact, not estimates. No unauthorized new email form or birth-data collection is needed to preview static products.

Keep existing optional analytics consent and DNT/GPC behavior. Pin clicks, website views, downloads and paid orders are distinct events. `docs/FREE-FUNNEL-2026-11-15.md` explains that current funnel counts are consent-limited step counts, not ordered cohort conversion rates. Do not treat synthetic QA sessions as visitors or sales. Set future success criteria from real baseline data; no market-size or conversion figures are asserted here.

External marketplace URLs are added only after the actual listing is reviewed, publicly reachable in the right language and approved for the real operator/payment arrangement. A platform home page is not a product listing. Amazon KDP remains optional; AI disclosure, payout eligibility and exclusivity must be checked under current official rules before any upload. No account is registered or material published as part of this document.
