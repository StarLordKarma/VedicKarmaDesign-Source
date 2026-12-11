import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import express from "express";
import { createServer, type Server } from "node:http";
import { JSDOM } from "jsdom";
const auth = vi.hoisted(() => ({ user: null as any }));
vi.mock("./_core/sdk", () => ({
  sdk: { authenticateRequest: vi.fn(async () => auth.user) },
}));
vi.mock("./_core/env", () => ({ ENV: { ownerOpenId: "configured-owner" } }));
import { registerShopAssets, shopAssetsOrigin } from "./shop-assets";
import {
  renderShopAssets,
  shopAssetsClient,
  shopAssetsCsp,
} from "./shop-assets-page";
import {
  createShopAssetUpload,
  shopAssetHash,
  ShopAssetError,
  SHOP_PDF_MAX_BYTES,
} from "./shop-assets-store";
const pdf = Buffer.from("%PDF-1.4\n% offline route fixture\n%%EOF\n");
let server: Server, origin: string;
const upload = vi.fn();
let testClock = Date.now();
beforeAll(async () => {
  const app = express();
  registerShopAssets(app, { upload, baseUrl: "https://shop.example.test" });
  server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + (server.address() as any).port;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close(e => (e ? reject(e) : resolve()))
  );
});
beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue((testClock += 61000));
  auth.user = { role: "admin", openId: "configured-owner" };
  upload.mockReset();
  upload.mockResolvedValue({
    asset: {
      sha256: shopAssetHash(pdf),
      filename: "master.pdf",
      bytes: pdf.length,
    },
    verification: { publicationApproved: false },
  });
});
function post(headers: Record<string, string> = {}, body: Buffer = pdf) {
  return fetch(origin + "/api/shop/owner/assets", {
    method: "POST",
    headers: {
      Origin: "https://shop.example.test",
      "Content-Type": "application/pdf",
      "X-Shop-Filename": "master.pdf",
      "X-Shop-SHA256": shopAssetHash(body),
      ...headers,
    },
    body,
  });
}
describe("owner-only raw upload HTTP boundary", () => {
  it("rejects anonymous, normal users and another administrator before upload parsing/service", async () => {
    for (const user of [
      null,
      { role: "user", openId: "configured-owner" },
      { role: "admin", openId: "other-admin" },
    ]) {
      auth.user = user;
      expect((await post()).status).toBe(403);
      expect((await fetch(origin + "/shop/owner/assets?lang=en")).status).toBe(
        403
      );
    }
    expect(upload).not.toHaveBeenCalled();
  });
  it("requires an exact configured HTTPS Origin, including no missing/null/subdomain origin", async () => {
    for (const value of [
      "",
      "null",
      "https://shop.example.test.evil.test",
      "http://shop.example.test",
      "https://another.test",
    ])
      expect((await post({ Origin: value })).status).toBe(403);
    expect((await post({ "Sec-Fetch-Site": "cross-site" })).status).toBe(403);
    expect(upload).not.toHaveBeenCalled();
    expect(
      shopAssetsOrigin(
        { headers: { origin: "https://shop.example.test" } },
        undefined
      )
    ).toBe(false);
  });
  it("accepts raw PDF bytes and rejects unsupported media, compression and oversized bodies", async () => {
    expect((await post()).status).toBe(200);
    expect(upload).toHaveBeenCalledWith(pdf, "master.pdf", shopAssetHash(pdf));
    upload.mockClear();
    expect((await post({ "Content-Type": "application/json" })).status).toBe(
      415
    );
    expect((await post({ "Content-Encoding": "gzip" })).status).toBe(415);
    expect((await post({}, Buffer.alloc(SHOP_PDF_MAX_BYTES + 1))).status).toBe(
      413
    );
    expect(upload).not.toHaveBeenCalled();
  });
  it("does not expose arbitrary provider error text and preserves limited static errors", async () => {
    upload.mockRejectedValueOnce(
      Error("secret-key https://private.test?token=hidden")
    );
    const response = await post();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "SHOP_ASSET_UNAVAILABLE" });
    upload.mockRejectedValueOnce(
      new ShopAssetError("SHOP_ASSET_OBJECT_MISMATCH", 409)
    );
    expect(await (await post()).json()).toEqual({
      error: "SHOP_ASSET_OBJECT_MISMATCH",
    });
  });
  it("enforces a shared rate limit before expensive protected operations", async () => {
    auth.user = null;
    let last;
    for (let i = 0; i < 13; i++)
      last = await fetch(origin + "/shop/owner/assets?lang=en");
    expect(last!.status).toBe(429);
    expect(upload).not.toHaveBeenCalled();
  });
  it("sets strict private headers and supports all four owner interface languages", async () => {
    for (const lang of ["ru", "en", "de", "es"]) {
      const res = await fetch(origin + "/shop/owner/assets?lang=" + lang);
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
      expect(res.headers.get("content-security-policy")).toBe(shopAssetsCsp);
      expect(await res.text()).toContain(`<html lang="${lang}">`);
    }
    expect((await fetch(origin + "/shop/owner/assets?lang=fr")).status).toBe(
      400
    );
  });
});
describe("localized upload form", () => {
  it("has no payment, catalogue mutation, optional tracking or embedded executable script", () => {
    for (const lang of ["ru", "en", "de", "es"] as const) {
      const html = renderShopAssets(lang);
      expect(html).toContain('type="file"');
      expect(html).not.toMatch(
        /audience|sendBeacon|analytics|presigned|<script>/
      );
      expect(html).not.toMatch(/undefined|TODO/);
      expect(html).toContain("/shop/owner/assets/client.js");
    }
  });
  it("explains invalid local filenames before transport in every interface language", async () => {
    for (const locale of ["en", "ru", "de", "es"] as const) {
      const dom = new JSDOM(renderShopAssets(locale), {
        url: "https://shop.example.test/shop/owner/assets",
        runScripts: "outside-only",
      });
      const w = dom.window as any,
        network = vi.fn();
      w.fetch = network;
      w.eval(shopAssetsClient);
      const input = w.document.querySelector('input[type="file"]');
      for (const name of [
        "é.pdf",
        "../master.pdf",
        "two words.pdf",
        "a..pdf",
        "master.epub",
      ]) {
        Object.defineProperty(input, "files", {
          configurable: true,
          value: [{ name, size: 100 }],
        });
        w.document
          .getElementById("upload")
          .dispatchEvent(new w.Event("submit", { cancelable: true }));
        await Promise.resolve();
        const status = w.document.getElementById("status");
        expect(status.textContent).toBe(status.dataset.invalid);
        expect(status.textContent).not.toBe(status.dataset.error);
      }
      expect(network).not.toHaveBeenCalled();
      expect(w.document.body.textContent).toContain("ASCII");
      expect(w.document.body.textContent).not.toMatch(
        /PDF signatures|firma PDF/
      );
      dom.window.close();
    }
  });
  it("keeps a failed local file out of transport and uses safe text for receipts", async () => {
    const dom = new JSDOM(renderShopAssets("en"), {
        url: "https://shop.example.test/shop/owner/assets",
        runScripts: "outside-only",
      }),
      w = dom.window as any;
    const network = vi.fn();
    w.fetch = network;
    w.eval(shopAssetsClient);
    w.document
      .getElementById("upload")
      .dispatchEvent(new w.Event("submit", { cancelable: true }));
    await Promise.resolve();
    expect(network).not.toHaveBeenCalled();
    expect(w.document.getElementById("status").textContent).toContain(
      "not sent"
    );
    dom.window.close();
    expect(shopAssetsClient).not.toContain("innerHTML");
    expect(shopAssetsClient).toContain("crypto.subtle.digest('SHA-256'");
  });
});
