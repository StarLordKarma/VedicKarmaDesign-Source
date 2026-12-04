# Public sample cache correction — 4 December 2026

The reviewed public report samples changed in release `8702b9b`, merged in PR #9. Their image and PDF URLs remained unchanged while `/readings/samples` responses allowed one hour of caching. Returning visitors could therefore receive fresh page HTML and still see an older cached sample during that hour.

This follow-up adds the fixed query tag `v=public-samples-20261203-8702b9b` to the homepage sample image links, image sources and PDF links, and to the Western sample PDF offered after the free mini reading. Every supported locale uses the same content-release tag. The new URLs allow browsers to request the reviewed assets immediately after loading the updated page.

The PDF and image bytes, their filenames, the one-hour cache policy, reading calculations, payment flows and shop guide downloads are unchanged. This is a fixed release tag, not a per-request timestamp. No `immutable` cache directive is introduced: the historical query URL is not a permanent content-addressed asset endpoint. Existing open tabs and direct bookmarks to an older URL can retain that URL until refreshed or until its cache entry expires.

Review scope: `reading-core/site.mjs`, `server/free-preview-page.ts` and `server/public-sample-cache.test.ts`. The legacy `/samples/` assets did not change in PR #9 and are outside this correction.

Validation: the focused DOM regression checks all three sample galleries and the free-reading Western PDF in EN, RU, ES and DE, including equality of each image source and its opening link. All 48 focused tests passed across the new cache regression suite, free-preview logic, free-preview client and public content quality suites (including eight new cache cases). TypeScript completed successfully. CI and deployment checks remain the release coordinator’s merge gates.
