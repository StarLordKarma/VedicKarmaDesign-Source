import { createHash, randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
export const SHOP_PDF_MAX_BYTES = 16 * 1024 * 1024;
export class ShopAssetError extends Error {
  constructor(
    readonly code: string,
    readonly status = 400
  ) {
    super(code);
    this.name = "ShopAssetError";
  }
}
const fail = (code: string, status = 400): never => {
  throw new ShopAssetError(code, status);
};
export const shopAssetHash = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
export function validateShopPdf(
  bytes: Buffer,
  filename: unknown,
  expectedHash: unknown
) {
  if (
    typeof filename !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,106}\.pdf$/i.test(filename) ||
    filename.includes("..")
  )
    fail("SHOP_ASSET_FILENAME");
  if (typeof expectedHash !== "string" || !/^[a-f0-9]{64}$/.test(expectedHash))
    fail("SHOP_ASSET_HASH");
  if (
    !Buffer.isBuffer(bytes) ||
    bytes.length < 16 ||
    bytes.length > SHOP_PDF_MAX_BYTES
  )
    fail("SHOP_ASSET_SIZE", 413);
  if (
    !/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(
      bytes.subarray(0, 12).toString("latin1")
    ) ||
    !/%%EOF[\x09\x0a\x0c\x0d\x20]*$/.test(
      bytes.subarray(-1024).toString("latin1")
    )
  )
    fail("SHOP_ASSET_PDF");
  const sha256 = shopAssetHash(bytes);
  if (sha256 !== expectedHash) fail("SHOP_ASSET_HASH");
  return {
    id: sha256.slice(0, 24),
    storageKey: `shop-assets/${sha256}/${filename}`,
    sha256,
    bytes: bytes.length,
    mime: "application/pdf" as const,
    filename,
  };
}
export type ShopAssetStore = {
  put: (key: string, bytes: Buffer) => Promise<"created" | "exists">;
  read: (
    key: string,
    limit: number
  ) => Promise<{ bytes: Buffer; mime: string }>;
  signedGet: (key: string) => Promise<string>;
  removeCanary: (key: string) => Promise<void>;
};
async function boundedBody(body: any, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    if (!body || !body[Symbol.asyncIterator])
      fail("SHOP_ASSET_READ_FAILED", 503);
    for await (const chunk of body) {
      const buffer = Buffer.from(chunk);
      size += buffer.length;
      if (size > limit) fail("SHOP_ASSET_READ_FAILED", 503);
      chunks.push(buffer);
    }
    return Buffer.concat(chunks, size);
  } finally {
    body?.destroy?.();
  }
}
/** Uses the existing storage configuration/credential chain. No Forge fallback and no logging. */
export function createShopAssetS3Store(
  options: {
    env?: NodeJS.ProcessEnv;
    client?: Pick<S3Client, "send">;
    presign?: typeof getSignedUrl;
  } = {}
): ShopAssetStore {
  const env = options.env ?? process.env,
    bucket = env.S3_BUCKET;
  if (
    env.STORAGE_PROVIDER !== "s3" ||
    !bucket ||
    !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)
  )
    fail("SHOP_ASSET_STORAGE_UNAVAILABLE", 503);
  if (env.S3_ENDPOINT) {
    let url: URL;
    try {
      url = new URL(env.S3_ENDPOINT);
    } catch {
      return fail("SHOP_ASSET_STORAGE_UNAVAILABLE", 503);
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      fail("SHOP_ASSET_STORAGE_UNAVAILABLE", 503);
  }
  const client =
    options.client ??
    new S3Client({
      region: env.S3_REGION || "us-east-1",
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
      maxAttempts: 1,
    });
  const send = (command: any) =>
    client.send(command, { abortSignal: AbortSignal.timeout(15000) });
  return {
    async put(key, bytes) {
      try {
        await send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: bytes,
            ContentLength: bytes.length,
            ContentType: "application/pdf",
            CacheControl: "private, no-store",
            IfNoneMatch: "*",
          })
        );
        return "created";
      } catch (error: any) {
        if (error?.$metadata?.httpStatusCode === 412) return "exists";
        return fail("SHOP_ASSET_WRITE_FAILED", 503);
      }
    },
    async read(key, limit) {
      try {
        const result = (await send(
          new GetObjectCommand({ Bucket: bucket, Key: key })
        )) as GetObjectCommandOutput;
        if (
          result.ContentLength !== undefined &&
          result.ContentLength > limit
        ) {
          (result.Body as any)?.destroy?.();
          fail("SHOP_ASSET_READ_FAILED", 503);
        }
        const bytes = await boundedBody(result.Body, limit);
        if (
          result.ContentLength !== undefined &&
          result.ContentLength !== bytes.length
        )
          fail("SHOP_ASSET_READ_FAILED", 503);
        return { bytes, mime: result.ContentType || "" };
      } catch {
        return fail("SHOP_ASSET_READ_FAILED", 503);
      }
    },
    async signedGet(key) {
      try {
        return await (options.presign ?? getSignedUrl)(
          client as S3Client,
          new GetObjectCommand({
            Bucket: bucket,
            Key: key,
            ResponseCacheControl: "private, no-store",
          }),
          { expiresIn: 60 }
        );
      } catch {
        return fail("SHOP_ASSET_PREFLIGHT_FAILED", 503);
      }
    },
    async removeCanary(key) {
      if (
        !/^shop-assets\/[a-f0-9]{64}\/privacy-check-[a-f0-9-]{36}\.pdf$/.test(
          key
        )
      )
        fail("SHOP_ASSET_CLEANUP_FAILED", 503);
      try {
        await send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch {
        fail("SHOP_ASSET_CLEANUP_FAILED", 503);
      }
    },
  };
}
/** Recognizes only the observed R2 missing-authorization XML, never a generic400. */
export async function r2MissingAuthorization(
  response: Response,
  address: string
): Promise<boolean> {
  const url = new URL(address);
  if (
    response.status !== 400 ||
    url.protocol !== "https:" ||
    url.search ||
    url.username ||
    url.password ||
    !/^[a-z0-9.-]+\.r2\.cloudflarestorage\.com$/.test(url.hostname)
  )
    return false;
  const reader = response.body?.getReader();
  if (!reader) return false;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      size += r.value.length;
      if (size > 4096) return false;
      chunks.push(r.value);
    }
    const bytes = Buffer.concat(chunks);
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return /^(?:<\?xml version="1\.0"(?: encoding="UTF-8")?\?>\s*)?<Error>\s*<Code>InvalidArgument<\/Code>\s*<Message>Authorization<\/Message>\s*<\/Error>\s*$/.test(
      xml
    );
  } catch {
    return false;
  } finally {
    await reader.cancel().catch(() => {});
  }
}
export function createShopAssetUpload(
  options: {
    store?: () => ShopAssetStore;
    fetcher?: typeof fetch;
    now?: () => Date;
  } = {}
) {
  let busy = false;
  const fetcher = options.fetcher ?? fetch;
  async function http(url: string) {
    try {
      return await fetcher(url, {
        method: "GET",
        redirect: "error",
        credentials: "omit",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      return fail("SHOP_ASSET_PRIVACY_UNVERIFIED", 503);
    }
  }
  function urls(signed: string) {
    let url: URL;
    try {
      url = new URL(signed);
    } catch {
      return fail("SHOP_ASSET_PRIVACY_UNVERIFIED", 503);
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.hash ||
      !url.searchParams.has("X-Amz-Signature")
    )
      fail("SHOP_ASSET_PRIVACY_UNVERIFIED", 503);
    const anonymous = new URL(url);
    anonymous.search = "";
    return { signed: url.href, anonymous: anonymous.href };
  }
  async function denied(url: string) {
    const result = await http(url);
    try {
      if (
        ![401, 403, 404].includes(result.status) &&
        !(await r2MissingAuthorization(result, url))
      )
        fail("SHOP_ASSET_PRIVACY_UNVERIFIED", 503);
    } finally {
      await result.body?.cancel().catch(() => {});
    }
    return result.status;
  }
  async function equalStored(
    store: ShopAssetStore,
    key: string,
    bytes: Buffer
  ) {
    const result = await store.read(key, bytes.length);
    if (
      result.mime !== "application/pdf" ||
      !result.bytes.equals(bytes) ||
      shopAssetHash(result.bytes) !== shopAssetHash(bytes)
    )
      fail("SHOP_ASSET_OBJECT_MISMATCH", 409);
  }
  return async (bytes: Buffer, filename: unknown, expectedHash: unknown) => {
    const asset = validateShopPdf(bytes, filename, expectedHash);
    if (busy) fail("SHOP_ASSET_BUSY", 429);
    busy = true;
    try {
      const store = (options.store ?? createShopAssetS3Store)();
      const nonce = randomUUID(),
        canary = Buffer.from(
          `%PDF-1.4\n% harmless privacy canary ${nonce}\n%%EOF\n`
        );
      const canaryKey = `shop-assets/${shopAssetHash(canary)}/privacy-check-${nonce}.pdf`;
      let owned = false,
        preflightAnonymousStatus: number;
      try {
        if ((await store.put(canaryKey, canary)) !== "created")
          fail("SHOP_ASSET_PREFLIGHT_FAILED", 503);
        owned = true;
        // A provider that ignores IfNoneMatch must be detected using harmless bytes, not a master.
        if (
          (await store.put(
            canaryKey,
            Buffer.from("conditional-overwrite-probe")
          )) !== "exists"
        )
          fail("SHOP_ASSET_PREFLIGHT_FAILED", 503);
        await equalStored(store, canaryKey, canary);
        const canaryUrls = urls(await store.signedGet(canaryKey));
        const response = await http(canaryUrls.signed);
        if (
          response.status !== 200 ||
          response.headers.get("content-type") !== "application/pdf"
        ) {
          await response.body?.cancel().catch(() => {});
          fail("SHOP_ASSET_PREFLIGHT_FAILED", 503);
        }
        const signedBytes = await boundedBody(
          response.body
            ? {
                [Symbol.asyncIterator]: async function* () {
                  const reader = response.body!.getReader();
                  try {
                    for (;;) {
                      const r = await reader.read();
                      if (r.done) break;
                      yield r.value;
                    }
                  } finally {
                    await reader.cancel().catch(() => {});
                  }
                },
              }
            : null,
          canary.length
        );
        if (!signedBytes.equals(canary))
          fail("SHOP_ASSET_PREFLIGHT_FAILED", 503);
        preflightAnonymousStatus = await denied(canaryUrls.anonymous);
      } finally {
        if (owned) await store.removeCanary(canaryKey);
      }
      const outcome = await store.put(asset.storageKey, bytes);
      await equalStored(store, asset.storageKey, bytes);
      const masterUrl = urls(await store.signedGet(asset.storageKey)).anonymous;
      const objectAnonymousStatus = await denied(masterUrl);
      return {
        asset,
        verification: {
          version: "shop-private-pdf-v1",
          checkedAt: (options.now ?? (() => new Date()))().toISOString(),
          outcome,
          exactBytesVerified: true,
          mimeVerified: true,
          conditionalWriteCanaryVerified: true,
          signedCanaryGetVerified: true,
          preflightAnonymousStatus,
          objectAnonymousStatus,
          scope: "configured-s3-object-endpoint-only",
          publicationApproved: false,
        },
      };
    } catch (error) {
      if (error instanceof ShopAssetError) throw error;
      return fail("SHOP_ASSET_STORAGE_UNAVAILABLE", 503);
    } finally {
      busy = false;
    }
  };
}
