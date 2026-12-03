# Existing public material: read-only quality audit

Date: 2026-12-03. Base: `1fa065dcbcc4c8f0410affe7c999a7bf576d2f88`. Reviewer: `editorial_localization`. This review extends beyond the new shop to the existing public repository materials listed in [CONTENT-INVENTORY.md](CONTENT-INVENTORY.md), with file hashes and bounded status in [CONTENT-INVENTORY.json](CONTENT-INVENTORY.json). No production source, published PDF, customer file or payment setting was changed.

## Decision and evidence limits

**Existing materials are not granted a blanket content approval.** Actual public copy and sample PDFs contain the issues below. Fix and revalidate them in a separate change before reusing them in new products or advertising. Their existence does not establish AI origin: generic phrasing, repeated ideas and metadata are quality/provenance evidence to investigate, not an authorship detector.

The audit read all 13 tracked public PDFs in full after extraction (39 pages), all homepage copy in four locales and all three public guide texts in four locales. It inspected the narrative/rendering paths and ran a structural string scan over six exported content modules. The 12 localized PDF contact sheets were inspected for overall layout. Full-resolution typography, independent numerical chart verification, all possible narrative combinations, actual customer outputs, complete legacy React copy and past marketing documents were not certified. Samples are fictional; no real birth data was used.

## Findings requiring correction or evidence

### EC-01 — Unsupported specialist-responsibility claims (P1)

`reading-core/locales/site-copy.mjs:125`, `:187`, `:200` claim that specialists guide or are responsible for each area. The equivalent claims appear at `:329`, `:391`, `:404` (RU), `:533`, `:595`, `:608` (ES), `:737`, `:799`, `:812` (DE). These are not merely internal labels: `reading-core/site.mjs:9` renders `t.launch.expert` under the hero, and the FAQ contains the same assertion.

No named reviewer, qualification, scope or dated approval record supporting this claim was found in the inspected release evidence. This means **unsubstantiated in this audit**, not proof that no specialist exists. The claim can imply an actual expert-review service beyond automated preparation described by the public guides.

Required resolution: provide a genuine reviewer/responsibility record for the exact material, or replace the assertion with a factual description of the actual preparation/review process in all four locales. Do not invent a person or equate an agent role named “editor” with a human specialist credential. Owner publication approval follows the corrected preview.

### EC-02 — Guide payment notice no longer matches advertised methods (P2)

`shared/reading-guides.ts:5` says payment is cryptocurrency-only, with equivalent notices at `:6`, `:7`, `:8`. The separate current [payment audit](PAYMENT-AUDIT.md) observed public card/Apple Pay/Google Pay method markup. Markup does not prove a successful payment, but it does make the unconditional “crypto-only” description inconsistent with the presented options.

Required resolution: confirm the runtime-approved methods and describe them conditionally and consistently in all four guide notices. Do not infer universal card availability from buttons, or assert card readiness without settlement/refund evidence. This is a content mismatch, not authorization to activate a provider.

### EC-03 — Downloadable Western and Tarot samples omit the full limitation notice (P2)

All eight Western/Tarot localized sample PDFs correctly identify themselves as fictional. Their extracted three-page contents do not include the full not-scientific/professional-advice limitation used elsewhere. The source explains why: `reading-core/engine/pdf.mjs:22` uses `t.sampleNote` on a sample cover and `:25` substitutes `t.fictional` for `t.disclaimer` in every sample footer. `reading-core/locales/knowledge.mjs:187` and its RU/ES/DE counterparts define the full notice, but these sample branches do not print it.

This is not a claim that the samples promise guaranteed events. Their reflection language is cautious. The issue is that a standalone downloaded/circulated sample loses the clear boundary, while Vedic samples retain it on every page.

Required resolution: include a concise localized limitation notice alongside the fictional-example label in the selected sample pages, then regenerate PDFs and WebP previews together and inspect them at reading size. Check that the added notice fits without clipping or reducing essential text to illegible size.

### EC-04 — Tarot cover incorrectly suggests birth details are part of the example (P2)

Each localized Tarot PDF cover prints the equivalent of “Alex Morgan · invented birth details.” `reading-core/engine/pdf.mjs:22` applies `t.samplePerson` across non-daily Western and Tarot reports; `reading-core/locales/knowledge.mjs:196`, `:399`, `:602`, `:805` supply birth-data wording. Yet the actual Tarot product description in `reading-core/locales/site-copy.mjs:98` and the tradition introduction say Tarot does not require birth details.

Required resolution: use product-specific fictional-example identity wording for Tarot, such as a fictional question/example, without implying birth-data collection or adding an actual person's story. Preserve the existing clear no-birth-data requirement in the form and guide.

### EC-05 — Actual Tarot sample restates the same idea in adjacent sentences (P2)

The English Sun passage says “Recognise progress and put it into clear words,” then “A good result deserves recognition. Name what worked...” The corresponding ES passage starts `Reconoce el progreso` and immediately `Reconoce un buen resultado`; DE and RU repeat the same recognition/unfinished-work ideas. This occurs in the third selected page of all four Tarot sample PDFs.

Evidence: `reading-core/locales/tarot-bank.mjs:2`, `:6`, `:10` supply the first meanings; `reading-core/locales/editorial.mjs:68`, `:154`, `:240`, `:326` supply the second layer. `reading-core/engine/interpretation-v3.mjs:42` appends both layers. The exact-string deduplicator at `:16` cannot remove semantic restatement from different strings.

Required resolution: let the second layer add a distinct worked example, limitation or practical question instead of paraphrasing the first. Review each combined card passage, not only isolated bank entries or a detector score. Preserve the cautious symbolic framing and do not lengthen the report simply to replace removed filler.

### EC-06 — Curated Vedic fallback provides mostly the same prose despite changing chart facts (P2)

`server/report-narrative-curated.ts:64` builds six fixed prose sections from locale-specific paragraphs; `:73` attaches calculated prefixes to those paragraphs. The values in those prefixes vary by chart, but the prose after them is selected by section/locale, rather than by the specific sign, nakshatra or period. This is a finite educational fallback, not evidence of a uniquely authored interpretation for every chart.

The `reading-core/engine/vedic-adapter.ts:17` path replaces these sections with additional local sign/planet/nakshatra blocks, so the finding is **path-specific**, not a claim that every deployed Vedic output is identical. The production path and fallback use must be confirmed before judging any customer report.

Required resolution: document which products use which narrative mode; compare synthetic outputs with materially different chart facts; make sure the deliverable's claimed degree of personalization matches the actual result. Add substantive method-specific explanation where needed and avoid presenting generic reflection exercises as unique expert interpretation.

### EC-07 — Monthly “important periods” wording needs a clearer basis (P2)

`reading-core/locales/site-copy.mjs:64` describes a monthly overview with important periods and `:66` promises four periods with clear themes. `reading-core/engine/interpretation-v3.mjs:27` divides the month into four equal-duration windows, then appends events and some fixed area text. Equal planning windows are a legitimate editorial structure, but their construction alone does not establish astrological importance.

Required resolution: either describe them plainly as four planning/reflection windows, or explain and demonstrate why the selected events make a period significant under the declared method. Inspect a complete synthetic month, including empty/event-dense windows, before retaining importance claims. Do not silently add event guarantees.

### EC-08 — Public-sample PDF metadata remains English in localized editions (P3)

All 12 localized sample PDFs have English `fictional sample` titles and an English subject. `reading-core/render-public-samples.py:25` assigns this metadata uniformly. The visible ES/DE/RU body text is localized; this finding is about the document title/subject shown by PDF viewers and accessibility tooling, not missing translated pages.

Required resolution: localize metadata by language during sample regeneration, preserve fictional status, and verify extracted title/subject and visible cover remain consistent. Do not remove provenance or invent human-authorship metadata.

## Checks that did not become defects

- The Western and Vedic examples identify different methods; the Vedic sample explicitly prints sidereal/Lahiri/whole-sign. Positions printed in the four localized variants were consistent in the extracted text. This is a consistency comparison, not independent recalculation.
- The Vedic timeline says “as of” 2026-10-23 in all four localized examples. A fixed historical example date is not itself a false current-date claim; preserve it clearly if keeping that sample.
- Original full-report pagination survives selection: for example Tarot page 4/6 appears as the third public PDF page and Vedic page 16/22 as its third. This is intentional selected-page numbering, not proof of missing downloadable pages. A future usability improvement may also label the sample's three-page count explicitly.
- All 12 localized PDF samples contain readable extracted body text and fictional labels. The contact sheets showed no gross page overflow at thumbnail scale. This does not certify fine typography, contrast, accessibility, chart geometry or WebP equivalence.
- Whole-module exact-duplicate scanning found only the repeated SITE FAQ/payment copy within locales; those duplicated keys serve different UI contexts and are not automatically filler. No exact long-string duplicates were found inside the other scanned module/locale banks. Semantic repetition such as EC-05 still exists.
- Broad scaffolding matches in Spanish were ordinary `todo`/`método` words, not leftover TODO instructions. No genuine “as an AI,” “lorem ipsum,” JSON fact-reference or insert-here scaffolding was identified by that bounded scan. This cannot establish a text's origin or absence of all problems.

## Next correction pass

Prioritize truthful responsibility and payment wording, then sample self-contained limits, Tarot-specific cover wording and semantic repetition. Regenerate linked assets from source rather than editing only a landing page. Re-review EN/RU/ES/DE for changes affecting the existing site; new shop products additionally follow their EN/ES/DE manuscript gates. New copy must retain required source/license notices and must not hide a mandatory disclosure or make false human-origin claims. If a public disclosure requirement conflicts with the owner's no-public-label constraint, keep that artifact/channel blocked until an actual compliant exception or authoring/channel decision is verified.

Asset rights and authorship remain separate unresolved evidence. `THIRD_PARTY_LICENSES.md` documents code/dependency licensing, not a complete per-illustration commercial redistribution ledger. Images were inventoried without certifying their origin. Private customer output review requires a separately agreed privacy-safe sample process; nothing in this audit authorizes opening customer reports.
