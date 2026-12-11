# Owner-only private PDF assets

Implementation began 7 December 2026; verification resumed 11 December 2026. This is a preparation tool, not evidence that production storage is private or that any paid product is released. No real upload, storage probe, payment or email was performed while implementing/testing it.

## Access and request contract

`GET /shop/owner/assets?lang=en|ru|de|es` and its external script require the exact configured owner administrator through the existing `shopRequestOwner` check. Another administrator is insufficient. The page has no optional audience tracking, no cached response and a restrictive CSP. It can be used while checkout remains off: uploading an asset must precede, and never enables, a paid offer.

`POST /api/shop/owner/assets` uses the same authentication and a shared rate limit. A missing, null, foreign or mismatched Origin is rejected. `PUBLIC_BASE_URL` must be a configured HTTPS origin; a supplied Fetch Metadata site must be `same-origin`. Cross-origin permission is not enabled. The browser sends the PDF as the raw request body with exactly `Content-Type: application/pdf`, `X-Shop-Filename` (safe ASCII basename ending in `.pdf`) and `X-Shop-SHA256` (lowercase hexadecimal). Compression is refused. No storage path, endpoint, credentials, recipient or publication setting can be submitted. Owner authentication occurs before the raw body parser; the raw body is capped at 16 MiB. One upload service operation runs at a time per process.

The server checks actual bytes, size, SHA-256, the leading PDF version marker and a final `%%EOF` marker. These are bounded file-format checks, not a complete PDF parser, antivirus scan, active-content assessment, visual review or proof of rights. Existing content, license, localization and publication gates still apply.

## Exact key and immutable write

The key is generated exclusively by the server:

```
shop-assets/<actual-lowercase-sha256>/<validated-filename>.pdf
```

The descriptor uses the actual hash, size and fixed `application/pdf` MIME. It is suitable for subsequent reviewed product metadata; no catalog is changed automatically. This path does not use `storagePut`, whose random suffix is unsuitable for a frozen manifest.

The new adapter uses the existing `STORAGE_PROVIDER=s3`, `S3_BUCKET`, optional HTTPS `S3_ENDPOINT`, `S3_REGION` and `S3_FORCE_PATH_STYLE`, with the existing AWS SDK credential chain. It does not read a production env file, fall back to Forge, fetch credentials through a new connector or log secrets. Non-S3 configuration is refused. The MVP supports ordinary S3 bucket names, not bucket/access-point ARNs. The provider must implement conditional PUT correctly.

Every PUT sends `IfNoneMatch: "*"`, fixed PDF MIME and `private, no-store` cache metadata; no public ACL is requested. Only an HTTP 412 is treated as an existing object. A conflict (409), unsupported operation or ambiguous provider failure is not blindly retried or converted into success. An existing master is accepted only after authenticated GET returns identical complete bytes, hash and MIME. ETag or custom metadata alone is insufficient. Masters are never overwritten or deleted by this tool.

## Privacy preflight before master bytes

Each attempt generates a unique harmless PDF canary with its own content-addressed key and random filename in the same path structure and MIME. No paid master bytes are sent until all preflight steps succeed:

1. Conditionally create the canary. If it already exists, do not claim ownership or delete it.
2. Attempt a different harmless payload at the same canary key with the same conditional header. It must report an existing object, and an authenticated GET must still return the original canary exactly. This catches providers ignoring conditional writes before a master is involved.
3. Generate a short-lived signed GET internally, fetch it without browser credentials or redirects, and verify exact canary bytes and PDF MIME.
4. Remove all query parameters from that same signed object endpoint and make an anonymous GET, without redirects or ambient credentials. Only 401, 403 or 404 is accepted as denial. The signed GET has already demonstrated that the canary exists; 404 is recorded as endpoint concealment, not as a global privacy guarantee. A 2xx, redirect, 5xx or network failure is unverified and stops the master write.
5. Delete only the unique synthetic canary that this attempt successfully created. Cleanup failure also stops the master write. A timeout before creation is acknowledged may leave a harmless synthetic orphan; never guess ownership and delete another object.

After the conditional master PUT, the server authenticates GET again and verifies the entire actual object. It also checks anonymous denial at that object's unsigned endpoint. A failed post-write check does not approve the object or publication. The object may already exist and is intentionally retained for owner inspection. Repeating the operation cannot replace an existing object. A versioned bucket can retain synthetic canary versions after a delete marker; lifecycle/retention management remains an operator task.

The response contains only the descriptor and a limited verification record: check time, created/existing outcome, exact-byte/MIME/conditional-canary/signed-canary checks and the observed anonymous denial statuses. No signed URL, bucket/endpoint credential, authorization header or provider response body is returned. Error codes are sanitized. The record explicitly states `configured-s3-object-endpoint-only` and `publicationApproved: false`.

## Limits and activation handoff

These probes are time-bounded observations of one configured object endpoint. They cannot certify every per-key policy, future policy change, CDN, website endpoint, public alias or every other object. An object-specific rule might expose a master despite a private canary; the post-write check detects exposure only after the write. Do not equate this tool with a complete bucket-public-access audit. Review provider permissions/public-access settings and known aliases independently before using paid masters. The tool does not change those settings.

Network operations have finite SDK/fetch timeouts and bounded body reads. Unauthenticated response bodies are discarded. The only deletion code is restricted to synthetic privacy-check names; master deletion, overwriting, bucket policy mutation and financial operations are absent. Upload failure never claims that no bytes were stored.

The owner/release coordinator must inspect the real limited receipt, maintain private approved originals and metadata, finish independent storage-policy/alias and content/rights review, and decide whether to add the exact descriptor to a released product on a later reviewed change. File access is subsequently through the existing entitlement/download service, never through an upload response URL. Audio, EPUB, multipart uploads and public file serving are outside this PDF MVP. All paid SKU and checkout gates remain unchanged.

## Protocol references and verification

Official references checked 7 December 2026:

- [S3 PutObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_PutObject.html): conditional header and 412/409 semantics.
- [S3 conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html): preventing replacement of existing objects.

Tests use synthetic bytes, injected in-memory storage, mocked AWS command transport and a loopback HTTP server. No test points at a real bucket or uses real credentials. They exercise owner/other-admin rejection, Origin failures, media/size limits, filename traversal/hash/PDF checks, preflight-before-master ordering, providers ignoring conditional writes, signed/anonymous failures, duplicate exact-byte/MIME checks, bounded stream reads, sanitized failures, four-language UI, rate limiting and refusal to delete masters. These fixtures establish code behavior, not production-provider acceptance.

## R2 compatibility correction —11December2026

The actual configured endpoint returned HTTP400 with the exact XML error Code `InvalidArgument`, Message `Authorization` when queried without a signature. A harmless canary at the same path was read with a valid signature (200, exact bytes); conditional overwrite returned412; the canary was removed. The English master was independently absent (authenticated HEAD404). This was a false negative of the initial status-only401/403/404 rule, not evidence that a paid file had uploaded successfully.

The correction additionally recognizes ONLY this exact bounded UTF-8 XML document on an HTTPS hostname under `.r2.cloudflarestorage.com`, with no credentials or query. All other400responses, hosts, redirects, malformed/oversize/entity XML and signed-canary failures remain closed. The preflight ordering and post-write check remain mandatory. This does not certify public aliases/CDNs or enable a product. AWS documentation describes generic InvalidArgument as ambiguous; a bare400is never sufficient: [S3 errors](https://docs.aws.amazon.com/AmazonS3/latest/developerguide/ErrorResponses.html).
