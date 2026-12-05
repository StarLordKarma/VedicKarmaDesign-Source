# Audiobook activation: actual inventory and first production handoff

Checked **4 December 2026**, worktree HEAD `400c85f`. This is a bounded repository and official-source audit, followed by acquisition of **one** explicitly published source chapter for technical inspection. No purchase, registration, support message, voice generation, public audio upload, payment activation or release-gate approval occurred.

## Minimum inventory now

**Sale-ready audiobook inventory: 0.** Source candidates: six. Acquired production-research audio: one German chapter, not a complete audiobook, approved preview or purchased-product master.

| Actual item | Evidence | What it establishes |
|---|---|---|
| Catalog | `shared/audio-catalog.ts:28`: `AUDIO_PRODUCTS = []` | No entered or released audiobook SKU. |
| Audio checkout | `shared/audio-catalog.ts:29`: always false; `server/digital-shop-audio.ts:24` returns no products | No live audio sale or automated entitlement path. Passing metadata checks alone cannot enable sales. |
| Private masters | `reading-core/audio` directory absent at inspection | No configured complete paid master. |
| Local audio assets | Repository/work inventory excluding dependencies and Git found only the newly acquired chapter below | No other MP3/M4A/M4B/WAV/FLAC/OGG product recording found in this worktree. This is not a search of unrelated user drives. |
| Existing free guides | Four `reading-core/public/shop/birth-chart-foundations-{en,es,de,ru}.pdf` files | Actual localized PDF deliverables; none is an audiobook or narration. |
| Interface localization | Catalog/UI supports EN/RU/ES/DE | Four interface languages do not establish four recording editions. |
| Rights records | `RESEARCH-RIGHTS-PRICES.md` contains linked candidate evidence | Research provenance, not signed permissions, a territory clearance, asset matching or completed human listening QA. No private agreements inspected. |

The immutable audiobook release contract in the research report remains mandatory. Do not populate `approved` values to make the filter pass: a metadata flag is a record of prior evidence, not the evidence itself.

## Six candidate paths

The register below summarizes the prior [source research](RESEARCH-RIGHTS-PRICES.md); only the DE title received the additional official-source and single-file verification in this audit. No readiness is inferred for the other five.

| Candidate | Can proceed toward rights/listening review? | Remaining decisive limits |
|---|---|---|
| EN Arnold/Jothi Gita | Yes, candidate with solo human-reader provenance | PDM/PD-USA evidence is not worldwide clearance. Exact edition, all files and territory decision; no audio acquired or auditioned here. |
| **DE Schroeder/Al-Kadi Gita** | **First production candidate: explicit IA CC0 and official LV provenance; one chapter acquired/probed** | Linked text edition1922; territory/edition match, introduction context, complete track set, real listening QA, packaging and commercial release remain pending. |
| EN Dutt/om123 Mahabharata | Yes, accurately described condensed English verse | Not complete Sanskrit epic; source date discrepancy and exact edition/territories unresolved; no acquisition/audition. |
| EN Müller/Jothi Katha | Yes, short philosophical-work candidate | Exact translation volume/edition, territory and actual audio QA pending; death themes require truthful content notes. |
| EN Müller/Jothi Brihadaranyaka | Yes, specific Upanishad candidate | Not “all Vedas”; exact printed edition/territory and long-track listening QA pending. |
| EN Arnold/volunteer-group Gita | Reserve version of same work | Older Public Domain marker is not assumed CC0. Multi-reader consistency, territories and source-file audit pending; no invented extra-book value. |

None supplies a verified Spanish or Russian recording. EN descriptions, Spanish/Russian interface strings or translated book titles must never be sold as ES/RU narration. A German candidate also does not fill the Western-astrology audio gap.

## Verified DE provenance and edition

The [official LibriVox record](https://librivox.org/bhagavadgita-des-erhabenen-sang-by-schroeder-leopold-von/) identifies **Christian Al-Kadi** as reader/coordinator, a proof listener, German language, catalog date2011-11-28, 19 sections and total3:17:02. It links the exact Internet Archive item and Gutenberg text. This supports a credited human recording's provenance; it does not prove that our downloaded file has been listened to or professionally mastered. LV also retains its PD-USA/local-status notice.

The [linked Archive item `bhagavadgita_ak_librivox`](https://archive.org/details/bhagavadgita_ak_librivox) identifies LibriVox recording, reader and translator, and explicitly links **CC0 1.0 Universal**. Its uploader is `librivoxbooks`. The [CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/) permits commercial reuse of covered rights without a permission request, but cannot clear rights the dedicating party did not own or every other applicable right. Retain the source relationship and exact-file manifest; do not turn a CC0 marker into a worldwide legal guarantee or narrator endorsement.

**Edition resolved beyond the earlier research:** the actual [Gutenberg #33186 HTML linked by LV](https://www.gutenberg.org/files/33186/33186-h/33186-h.htm) has a title page **Eugen Diederichs, Jena1922**, with translation **and introduction** by Leopold von Schroeder. Its 2010 ebook release date is not the printed edition date. A1912 first-publication reference elsewhere is not a substitute for this1922 source. The historical copyright notice is present; do not silently remove or treat it as proof of continuing copyright in2026. Preserve necessary Project Gutenberg license/trademark conditions if distributing its ebook/package; an independent source-text citation is not permission to claim its brand.

The [University of Vienna archive](https://geschichte.univie.ac.at/en/persons/leopold-von-schroeder) records Schroeder's death on8February1920. German [UrhG §64](https://www.gesetze-im-internet.de/urhg/__64.html) provides a70-year post-mortem term; [§69](https://www.gesetze-im-internet.de/urhg/__69.html) calculates from year end. These support the **narrow inference** that his own ordinary-term text copyright has expired in Germany. They do not alone clear every edition contribution, performance right or every sales country. Do not include an unrelated later editor, modern translation, new music or cover without its own clearance.

Content finding: the historical introduction includes dated racial/ethnic hierarchies and period scholarly assertions. It must not be presented as this shop's contemporary factual guidance. Review all47:29 separately, label historical commentary and distinguish it from the18 Gita cantos. Decide explicitly whether an accurately labeled edition includes the introduction or excludes it; any exclusion means it cannot be described as the entire source recording. No modern astrology course, sleep treatment or “complete Vedas” claim is justified by this recording.

## Actual acquired asset

Source discovered through the Archive item's published **01 – Erster Gesang** link:

[Original64kb chapter MP3](https://archive.org/download/bhagavadgita_ak_librivox/bhagavadgita_01_schroeder_64kb.mp3)

Saved only to ignored `work/audio-source-audit/bhagavadgita_01_schroeder_64kb.mp3`; a local `.gitignore` excludes this audit folder. No public asset path or catalog entry was added. The first restricted-network attempt failed DNS resolution; an approved network-enabled request to the same published URL completed. No403, login or security restriction was bypassed; no guessed mirror was tried.

| Check | Actual result |
|---|---|
| Bytes | `4370643` |
| SHA-256 | `c56bc3436111c51b741cf448716c04d6dc1ea5fff9d08e88e3ade5e2343118c3` |
| Probe | ffprobe success; MP3, one audio stream, mono,22050Hz,64000bit/s |
| Duration | `546.194286` seconds; consistent with LV's rounded09:06 |
| Probe evidence | Ignored `work/audio-source-audit/chapter01-ffprobe.json` |
| Changes | Original bytes retained; no synthesis, clipping, normalization or metadata rewrite |
| Not established | Human end-to-end listening, pronunciation, subjective sound quality, absence of audible noise/artifacts, complete work, approved sales territory, usable preview/master package |

No audition was performed in this audit. Codec/provenance checks are useful acquisition progress, **not listening approval**. This chapter is not mislabeled as a complete3h17 audiobook and is not placed into the production sample directory.

### Additional full-file integrity and signal analysis

FFmpeg decoded the complete chapter to a null sink with `-xerror`: **exit0**, warning/error log **0 bytes**. This found no decode failure in the acquired file; together with the catalog-matching duration, it gives bounded evidence against gross corruption/truncation, not proof of correct spoken content. Separate full-file analysis passes also completed with exit0. No derived audio was saved, and the original SHA-256 remained unchanged.

| Measured input property | Result |
|---|---|
| Integrated loudness / true peak | **−25.72 LUFS / −3.71 dBTP** (`loudnorm` input statistics only) |
| Loudness range | **4.40 LU** |
| Silence detector settings | Below **−40 dB** for at least **2 seconds** |
| Detected low-level intervals | **5**, totaling **17.276553 seconds**; longest **5.468435 seconds**, at the end |

These are descriptive measurements, not an accepted mastering target or proof that the material sounds good. The silence threshold may include quiet speech; do not trim automatically. The `loudnorm` analysis pass discarded its processing output to null: reported output-normalization figures are not a delivered master and are deliberately excluded here. Sample-peak/mean-volume details, full logs and a machine-readable input summary are retained in ignored `work/audio-source-audit/chapter01-{decode,loudness,silence,volume}.log` and `chapter01-integrity-summary.json`. Human listening and review of all other tracks remain pending.

## Concrete production handoff for one DE edition

1. **Rights/editorial owner:** freeze the above LV/IA/Gutenberg links, access date, actual1922 text and CC0 relation in an asset manifest. Review translation/introduction authorship and actual proposed sales territories; record reviewer and reasoning. Keep any personal permission contracts outside the public source mirror. Resolve introduction inclusion and historical-context copy before packaging.
2. **Audio producer:** use the verified chapter as the initial audition asset. A person listens to the entire9:06 and records dated notes on audibility, pronunciation, speech continuity, clipping/noise/silence and suitability. If it passes, acquire the remaining officially listed tracks without bypassing restrictions; preserve originals and record each URL/hash/bytes/codec/duration/order. Current chapter does not approve the other18 tracks or a higher-bitrate variant.
3. **Independent listening QA:** review every complete track and transitions, not only codec or opening seconds. Agree a sonic baseline and document any processing while preserving original masters. Retain accurate reader/translator/source credit; do not call the volunteer a commissioned shop narrator or assert exclusivity. Create and QA a genuinely shorter separate preview only after source rights/content review.
4. **Packaging/localization:** build an accurately named German recorded edition with chapter list, inclusion/exclusion notes, original/derived-file distinction and source origin. Translate its metadata/description/disclosures into EN/ES/DE/RU and review semantic parity. The audio-language field remains **de** throughout. Existing four-language free guides remain separate educational PDFs. No ES/RU voice edition is implied.
5. **Cover/metadata:** select a specifically licensed cover asset, record original image/hash/crop/credit and cultural subject accurately. Price proposals from research (DE$2.99) remain internal hypotheses; no price, bestseller, discount, professional-quality or exclusivity claim is approved. Disclose the freely available source and the actual added preparation honestly.
6. **Merchant/legal owner:** identify actual contracting seller and contact/registration information, permitted merchant/payee relationship, territories, tax/price presentation and mandatory rights. Follow [legal/consent](LEGAL-AND-CONSENT.md) and [PayPal activation](PAYPAL-ACTIVATION-REVIEW.md) checks. An email, verified card or catalog license does not establish a seller or activate a PSP.
7. **Engineer and independent QA:** implement reviewed payment capture/webhook verification, price/version snapshots, idempotent entitlements, private delivery/access expiry and refund/dispute handling. Confirm durable contract/consent records where applicable and unauthorized-access failures. Test with authorized test accounts before live capability; retain all current fail-closed behavior until evidence exists.
8. **Coordinator:** only then accept independent rights, human narration, sound, metadata, consent, payments, fulfillment and publication decisions, tied to the exact package hashes. Publish only verified real listings. User authorization to sell is not itself a rights/quality/payment approval.

**Current recommendation:** continue this one DE title to a real human audition and a complete edition/territory manifest. Commercial activation remains blocked by missing complete approved audio, unresolved seller/merchant facts, actual payment implementation and entitlement delivery. This is concrete production progress, not an instruction to fabricate a ready catalog.
