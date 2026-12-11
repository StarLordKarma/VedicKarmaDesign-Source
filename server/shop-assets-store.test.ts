import { describe, expect, it, vi } from "vitest";
import { Readable } from "node:stream";
import {
  createShopAssetS3Store,
  createShopAssetUpload,
  shopAssetHash,
  validateShopPdf,
  SHOP_PDF_MAX_BYTES,
  type ShopAssetStore,
} from "./shop-assets-store";
const pdf = Buffer.from("%PDF-1.4\n% synthetic test only\n%%EOF\n");
function fixture(
  extra: {
    publicCanary?: boolean;
    publicMaster?: boolean;
    signedBad?: boolean;
    conditionalIgnored?: boolean;
    cleanupFails?: boolean;
  } = {}
) {
  const objects = new Map<string, { bytes: Buffer; mime: string }>(),
    calls: string[] = [];
  const store: ShopAssetStore = {
    async put(key, bytes) {
      calls.push("put:" + key);
      if (objects.has(key) && !extra.conditionalIgnored) return "exists";
      objects.set(key, { bytes: Buffer.from(bytes), mime: "application/pdf" });
      return "created";
    },
    async read(key) {
      calls.push("read:" + key);
      const r = objects.get(key);
      if (!r) throw Error("private-provider-secret");
      return { bytes: Buffer.from(r.bytes), mime: r.mime };
    },
    async signedGet(key) {
      return (
        "https://private.example.test/" +
        key +
        "?X-Amz-Signature=private-provider-secret"
      );
    },
    async removeCanary(key) {
      calls.push("delete:" + key);
      if (extra.cleanupFails) throw Error("private-provider-secret");
      objects.delete(key);
    },
  };
  const fetcher = vi.fn(async (url: any, options: any) => {
    expect(options).toMatchObject({
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
    });
    const u = new URL(String(url)),
      key = u.pathname.slice(1),
      canary = key.includes("/privacy-check-");
    calls.push((u.search ? "signed:" : "anonymous:") + key);
    if (u.search)
      return new Response(extra.signedBad ? "bad" : objects.get(key)!.bytes, {
        headers: { "Content-Type": "application/pdf" },
      });
    return new Response(null, {
      status: (canary ? extra.publicCanary : extra.publicMaster) ? 200 : 403,
    });
  }) as unknown as typeof fetch;
  const upload = createShopAssetUpload({
    store: () => store,
    fetcher,
    now: () => new Date("2026-12-07T10:00:00Z"),
  });
  return { objects, calls, store, fetcher, upload };
}
describe("private immutable PDF boundary", () => {
  it("rejects size, filename, magic, EOF and exact hash failures before any storage access", async () => {
    const x = fixture();
    for (const [bytes, name, hash] of [
      [pdf, "../master.pdf", shopAssetHash(pdf)],
      [pdf, "master.pdf?public", shopAssetHash(pdf)],
      [pdf, "a..pdf", shopAssetHash(pdf)],
      [pdf, "master.pdf", "0".repeat(64)],
      [Buffer.alloc(SHOP_PDF_MAX_BYTES + 1), "master.pdf", "0".repeat(64)],
      [Buffer.from("%PDF-1.4\nno end marker"), "master.pdf", "0".repeat(64)],
      [Buffer.from("bad header\n%%EOF\n"), "master.pdf", "0".repeat(64)],
    ])
      await expect(x.upload(bytes as Buffer, name, hash)).rejects.toThrow();
    expect(x.calls).toEqual([]);
    expect(
      validateShopPdf(pdf, "master.pdf", shopAssetHash(pdf))
    ).toMatchObject({ mime: "application/pdf", bytes: pdf.length });
  });
  it("accepts the exact 16 MiB boundary without relaxing PDF or digest checks", () => {
    const bytes = Buffer.alloc(SHOP_PDF_MAX_BYTES, 0x20);
    Buffer.from("%PDF-1.7\n").copy(bytes);
    Buffer.from("\n%%EOF\n").copy(bytes, bytes.length - 7);
    expect(validateShopPdf(bytes, "max.pdf", shopAssetHash(bytes)).bytes).toBe(
      SHOP_PDF_MAX_BYTES
    );
  });
  it("never cleans up a pre-existing canary or writes a master when ownership was not acquired", async () => {
    const x = fixture();
    x.store.put = async key => {
      x.calls.push("put:" + key);
      return "exists";
    };
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_PREFLIGHT_FAILED" });
    expect(x.calls).toHaveLength(1);
    expect(x.calls[0]).toContain("/privacy-check-");
    expect(x.calls.some(c => c.startsWith("delete:"))).toBe(false);
  });
  it("holds a process-local upload lock until an in-flight storage operation completes", async () => {
    const x = fixture(),
      original = x.store.put;
    let release!: () => void;
    const paused = new Promise<void>(resolve => {
      release = resolve;
    });
    let first = true;
    x.store.put = async (key, bytes) => {
      if (first) {
        first = false;
        await paused;
      }
      return original(key, bytes);
    };
    const running = x.upload(pdf, "master.pdf", shopAssetHash(pdf));
    await Promise.resolve();
    await expect(
      x.upload(pdf, "other.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_BUSY" });
    release();
    await expect(running).resolves.toHaveProperty(
      "asset.filename",
      "master.pdf"
    );
  });
  it("verifies a harmless canary and removes only it before writing a master", async () => {
    const x = fixture(),
      result = await x.upload(pdf, "master.pdf", shopAssetHash(pdf));
    const master = result.asset.storageKey,
      masterAt = x.calls.indexOf("put:" + master);
    expect(x.calls.slice(0, masterAt).some(c => c.startsWith("signed:"))).toBe(
      true
    );
    expect(
      x.calls.slice(0, masterAt).some(c => c.startsWith("anonymous:"))
    ).toBe(true);
    expect(
      x.calls
        .slice(0, masterAt)
        .some(c => c.startsWith("delete:") && c.includes("/privacy-check-"))
    ).toBe(true);
    expect([...x.objects.keys()]).toEqual([master]);
    expect(result.verification).toMatchObject({
      publicationApproved: false,
      objectAnonymousStatus: 403,
      preflightAnonymousStatus: 403,
      scope: "configured-s3-object-endpoint-only",
    });
    expect(JSON.stringify(result)).not.toMatch(
      /private-provider-secret|https:|Bucket|credential/i
    );
  });
  it.each([
    { publicCanary: true },
    { signedBad: true },
    { conditionalIgnored: true },
    { cleanupFails: true },
  ])("preflight failure never writes a paid master: %j", async flags => {
    const x = fixture(flags);
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toThrow();
    expect(
      x.calls.some(
        c => c === "put:" + `shop-assets/${shopAssetHash(pdf)}/master.pdf`
      )
    ).toBe(false);
    expect(
      x.calls
        .filter(c => c.startsWith("delete:"))
        .every(c => c.includes("/privacy-check-"))
    ).toBe(true);
  });
  it("is idempotent only after complete existing bytes, hash and MIME checks", async () => {
    const x = fixture();
    const first = await x.upload(pdf, "master.pdf", shopAssetHash(pdf)),
      second = await x.upload(pdf, "master.pdf", shopAssetHash(pdf));
    expect(first.verification.outcome).toBe("created");
    expect(second.verification.outcome).toBe("exists");
    x.objects.get(first.asset.storageKey)!.mime = "text/plain";
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_OBJECT_MISMATCH" });
    x.objects.set(first.asset.storageKey, {
      bytes: Buffer.from("wrong"),
      mime: "application/pdf",
    });
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_OBJECT_MISMATCH" });
    expect(
      x.calls
        .filter(c => c.startsWith("delete:"))
        .every(c => c.includes("/privacy-check-"))
    ).toBe(true);
  });
  it("does not approve or delete a master whose post-write anonymous check fails", async () => {
    const x = fixture({ publicMaster: true });
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_PRIVACY_UNVERIFIED" });
    expect(x.objects.has(`shop-assets/${shopAssetHash(pdf)}/master.pdf`)).toBe(
      true
    );
    expect(
      x.calls
        .filter(c => c.startsWith("delete:"))
        .every(c => c.includes("/privacy-check-"))
    ).toBe(true);
  });
  it("fails closed on network errors and provider errors without reflecting raw data", async () => {
    const x = fixture();
    x.store.read = async () => {
      throw Error("private-provider-secret");
    };
    await expect(
      x.upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_STORAGE_UNAVAILABLE" });
    const y = fixture(),
      upload = createShopAssetUpload({
        store: () => y.store,
        fetcher: async () => {
          throw Error("https://secret-host?key=private");
        },
      });
    await expect(
      upload(pdf, "master.pdf", shopAssetHash(pdf))
    ).rejects.toMatchObject({ code: "SHOP_ASSET_PRIVACY_UNVERIFIED" });
  });
});
describe("actual S3 command adapter, offline transport only", () => {
  const env = {
    STORAGE_PROVIDER: "s3",
    S3_BUCKET: "qa-private-bucket",
    S3_ENDPOINT: "https://s3.example.test",
  };
  it("always conditions PUT and maps only 412 to existing; 409 and unsupported fail closed", async () => {
    const send = vi.fn().mockResolvedValue({});
    const store = createShopAssetS3Store({ env, client: { send } as any });
    await expect(store.put("shop-assets/test/master.pdf", pdf)).resolves.toBe(
      "created"
    );
    expect(send.mock.calls[0][0].input).toMatchObject({
      IfNoneMatch: "*",
      ContentType: "application/pdf",
      CacheControl: "private, no-store",
      ContentLength: pdf.length,
    });
    send.mockRejectedValueOnce({ $metadata: { httpStatusCode: 412 } });
    await expect(store.put("x", pdf)).resolves.toBe("exists");
    for (const status of [409, 400, 501]) {
      send.mockRejectedValueOnce({
        $metadata: { httpStatusCode: status },
        message: "private-secret",
      });
      await expect(store.put("x", pdf)).rejects.toMatchObject({
        code: "SHOP_ASSET_WRITE_FAILED",
      });
    }
  });
  it("reads and bounds actual streamed bytes instead of trusting ETags or metadata", async () => {
    const send = vi.fn().mockImplementation(async () => ({
      Body: Readable.from([pdf]),
      ContentLength: pdf.length,
      ContentType: "application/pdf",
    }));
    const store = createShopAssetS3Store({ env, client: { send } as any });
    expect((await store.read("x", pdf.length)).bytes.equals(pdf)).toBe(true);
    await expect(store.read("x", pdf.length - 1)).rejects.toMatchObject({
      code: "SHOP_ASSET_READ_FAILED",
    });
    send.mockResolvedValueOnce({
      Body: Readable.from([pdf, pdf]),
      ContentType: "application/pdf",
    });
    await expect(store.read("x", pdf.length)).rejects.toThrow();
    send.mockResolvedValueOnce({
      Body: Readable.from([pdf]),
      ContentLength: pdf.length + 1,
      ContentType: "application/pdf",
    });
    await expect(store.read("x", pdf.length + 1)).rejects.toThrow();
  });
  it("rejects non-S3/unsafe configuration and any deletion outside synthetic canary names", async () => {
    expect(() =>
      createShopAssetS3Store({ env: { ...env, STORAGE_PROVIDER: "forge" } })
    ).toThrow();
    expect(() =>
      createShopAssetS3Store({
        env: { ...env, S3_ENDPOINT: "http://unsafe.test" },
      })
    ).toThrow();
    const send = vi.fn();
    const store = createShopAssetS3Store({ env, client: { send } as any });
    await expect(
      store.removeCanary("shop-assets/hash/master.pdf")
    ).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });
});
