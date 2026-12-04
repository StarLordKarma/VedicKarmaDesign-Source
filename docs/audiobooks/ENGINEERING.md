# Audiobook and PayPal engineering handoff — 4 December 2026

## Release boundaries

PayPal is a disabled setup placeholder, not a payment provider. Its radio has no form name and is outside the active payment-method group. It has no recipient, merchant identifier, checkout URL, SDK, invoice action, callback or paid-state transition. It appears in the existing personalized-reading dialog in RU, EN, ES and DE, including when card rails are unavailable. Existing supported crypto and card methods retain their selection and consent behavior. The frontend rejects unknown active payment selections before making a booking request, and the unchanged server booking schema rejects `paymentMethod: "paypal"` before any booking or invoice creation.

The audiobook release catalog is deliberately empty. No literary work or recording is invented to fill a card. `audioCheckoutAvailable()` is hard-coded false, so no environment variable, return URL or claimed payment status can activate audio sales. `/shop/audiobooks` and preview URLs return 404, and public shop navigation omits audio until a real release is possible. There is no audiobook order endpoint or master-download endpoint.

## Catalog contract

`shared/audio-catalog.ts` defines one recording language per SKU, translated descriptions in all four languages, the original title, author, human narrator, duration, categories, fixed sample/master MP3 filenames and SHA-256 digests. Both the literary work and the exact recording need separate HTTPS evidence, a license, attribution and explicitly approved sales territories. A public-domain statement for a text does not automatically clear its translation or a narrator's recording.

Every content, human-narration, audio-quality, metadata, consent, payment, private-delivery and publication gate must be approved. A release must have an actual stored USD price of 200–500 cents, not a guessed display price or a query parameter. No production SKU or price has been created. Recording-language filters never imply that a recording has been translated or dubbed.

Production release selection also requires a verified sample and private master. Samples are capped at 12 MiB, must be MP3, must match their declared size and SHA-256, and must be smaller than the full master. Private masters are hashed in bounded chunks (512 MiB maximum); successful verification is cached against file identity, size, modification time and the expected digest. Before activating any future checkout, assess startup verification and cache performance with the real library. The current closed catalog reads no recording files.

Store short reviewable excerpts under `reading-core/audio/samples/` and full recordings under `reading-core/audio/masters/` only after rights and audio review. Neither directory is mounted as static storage. The only prospective public audio route is `/shop/audiobooks/preview/:id`, which uses a released catalog entry and serves only its verified sample; valid single byte ranges support native playback. Full masters need a separately reviewed, authenticated delivery design after verified payment.

## Interface and localization

The HTML5 renderer has native controls, no autoplay, `preload="none"`, an accessible excerpt label, GET filters for “Night listening” and “On the move,” and recording languages RU/EN/ES/DE. Titles and descriptions are escaped. A visible localized footer states interpretive limits, preserves mandatory consumer rights and links privacy and existing-reading refund terms. No inactive checkout includes a prechecked waiver or pretends to sell an audiobook. The renderer is tested with isolated fixtures; those fixtures are not a public catalog or licensed product inventory.

The public shop now has genuine RU/EN/ES/DE interface copy, reciprocal canonical alternatives and localized navigation. The older editorial draft catalog remains EN/ES/DE and is still disabled by default; it does not claim released products. A Russian guide file becomes downloadable only when its actual file and manifest digest pass the same release checks as the other editions. If an edition is missing, it is never silently replaced with another language.

All future public UI, legal notices, product descriptions and customer materials must be prepared and reviewed in RU, EN, ES and DE. Keep recording language and interface language separate; a translated description does not create an audio edition. The release coordinator owns the project language-policy and state documents.

## Verification

Tests cover disabled PayPal selection and form submission, injected PayPal RPC rejection before database/provider calls, unknown client-method rejection before fetch, all release gates, price boundaries, hidden drafts, escaped audio metadata, all four interface languages, rights and file checks, no unapproved public audio routes, localized shop alternatives and truthful missing-PDF behavior. Local focused verification passed: 80 tests across seven shop, audio, PayPal, payment-policy, SEO and deep-link suites; full TypeScript check passed. The release coordinator records full-suite, browser and deployment results after merging parallel rights, legal and Russian-PDF work.

## Work still required before audio sales

Complete the independent rights and human-recording research, acquire actual eligible files, inspect audio quality, approve jurisdiction and attribution evidence, finalize truthful RU/EN/ES/DE offer and consumer terms, implement and review a supported seller-owned payment channel, validate authenticated callbacks and duplicate handling, and implement private master delivery and refund handling. Only then may a reviewed code change enable audio checkout and add a real released SKU. A PayPal setup label is not evidence that these requirements have been met.
