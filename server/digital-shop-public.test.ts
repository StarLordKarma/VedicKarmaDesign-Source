import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";
import { registerDigitalShop } from "./digital-shop";
import { releasedShopGuide, GUIDE_ID, publicShopUrl, publicShopCopy, shopHomeNavigation, PUBLIC_SHOP_LOCALES } from "./digital-shop-public";
import { DIGITAL_PRODUCTS, SHOP_LOCALES } from "../shared/digital-shop";

let server: Server, base: string, directory: string;
const bytes = Buffer.from("%PDF-1.7\n" + "synthetic public guide fixture, no private or customer data.\n".repeat(3));
const digest = createHash("sha256").update(bytes).digest("hex");
const release = () => ({ id: GUIDE_ID, version: "1.0", releaseStatus: "approved", files: Object.fromEntries(SHOP_LOCALES.map(locale => [locale, { filename: `${GUIDE_ID}-${locale}.pdf`, sha256: digest }])) });
const writeManifest = (manifest: unknown) => writeFileSync(resolve(directory, "manifest.json"), JSON.stringify(manifest));
beforeAll(async () => {
  directory = mkdtempSync(resolve(tmpdir(), "karma-public-shop-test-"));
  const app = express();
  registerDigitalShop(app, { loadGuide: locale => releasedShopGuide(locale, directory) });
  app.use((_req, res) => res.status(200).send("legacy fallback"));
  server = await new Promise<Server>((resolve, reject) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); s.once("error", reject); });
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
beforeEach(() => {
  vi.stubEnv("DIGITAL_SHOP_ENABLED", undefined);
  vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", undefined);
  for (const locale of SHOP_LOCALES) writeFileSync(resolve(directory, `${GUIDE_ID}-${locale}.pdf`), bytes);
  writeManifest(release());
});
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (directory) rmSync(directory, { recursive: true, force: true });
});

describe("public shop", () => {
  it.each(SHOP_LOCALES)("shows only a validated educational guide and existing services in %s", async locale => {
    const response = await fetch(`${base}/shop?lang=${locale}&utm_source=test`);
    const html = await response.text();
    const document = new JSDOM(html).window.document;
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Language")).toBe(locale);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    expect(response.headers.get("X-Robots-Tag")).toBeNull();
    expect(document.documentElement.lang).toBe(locale);
    expect(document.querySelector("h1")?.textContent).toBe(publicShopCopy[locale].title);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(publicShopUrl(locale));
    expect(document.querySelector('link[hreflang="ru"]')).not.toBeNull();
    for (const language of PUBLIC_SHOP_LOCALES) expect(document.querySelector(`link[hreflang="${language}"]`)?.getAttribute("href")).toBe(publicShopUrl(language));
    for (const language of PUBLIC_SHOP_LOCALES) expect(document.querySelector(`.shop-header nav a[lang="${language}"]`)?.getAttribute("href")).toBe(`/shop?lang=${language}`);
    for (const link of document.querySelectorAll(".shop-header nav a")) expect(link.getAttribute("href")).not.toMatch(/^https?:\/\//);
    expect(document.querySelectorAll('a[href^="/shop/download/"]')).toHaveLength(1);
    expect(document.querySelector('a[href^="/shop/download/"]')?.getAttribute("href")).toBe(`/shop/download/${GUIDE_ID}?lang=${locale}`);
    for (const suffix of ["#offers-western", "#offers-vedic"]) expect(document.querySelector(`a[href="/?lang=${locale}${suffix}"]`)).not.toBeNull();
    expect(document.querySelector(`a[href="/free-reading?lang=${locale}"]`)).not.toBeNull();
    expect(document.querySelectorAll("form,input,button,script,iframe")).toHaveLength(0);
    expect(html).not.toContain("/shop/preview");
    expect(html).not.toMatch(/utm_source|shop\/grahas|\$\d|paypal|gumroad|riskpay/i);
    for (const product of DIGITAL_PRODUCTS) expect(html).not.toContain(`/shop/${product.id}`);
  });
  it.each(SHOP_LOCALES)("downloads only the approved %s file with the exact release bytes", async locale => {
    const response = await fetch(`${base}/shop/download/${GUIDE_ID}?lang=${locale}&filename=private.pdf`);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(`attachment; filename="${GUIDE_ID}-${locale}.pdf"`);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Content-Language")).toBe(locale);
    expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
  it("rejects unsupported and ambiguous language selections", async () => {
    for (const path of ["/shop", `/shop/download/${GUIDE_ID}`]) {
      for (const lang of ["fr", "en&lang=de", "%22%3E%3Cscript%3E"]) expect((await fetch(`${base}${path}?lang=${lang}`)).status).toBe(400);
    }
  });
  it("renders real Russian shop copy and never substitutes another language's PDF", async () => {
    // Model an untranslated release explicitly, independently of supported UI locales.
    const untranslated = release();
    delete untranslated.files.ru;
    writeManifest(untranslated);
    const response = await fetch(base + "/shop?lang=ru");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Language")).toBe("ru");
    const document = new JSDOM(await response.text()).window.document;
    expect(document.querySelector("h1")?.textContent).toBe(publicShopCopy.ru.title);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(publicShopUrl("ru"));
    expect(document.querySelector('a[href^="/shop/download/"]')).toBeNull();
    expect((await fetch(`${base}/shop/download/${GUIDE_ID}?lang=ru`)).status).toBe(404);
    writeFileSync(resolve(directory, `${GUIDE_ID}-ru.pdf`), bytes);
    const manifest = release();
    manifest.files.ru = { filename: `${GUIDE_ID}-ru.pdf`, sha256: digest };
    writeManifest(manifest);
    const ready = await fetch(`${base}/shop/download/${GUIDE_ID}?lang=ru`);
    expect(ready.status).toBe(200);
    expect(ready.headers.get("Content-Disposition")).toBe(`attachment; filename="${GUIDE_ID}-ru.pdf"`);
    expect(Buffer.from(await ready.arrayBuffer())).toEqual(bytes);
  });
  it("never exposes draft routes, files, raw manifest or checkout actions", async () => {
    for (const path of ["/shop/preview", "/shop/preview/grahas", "/shop/grahas", "/shop/download/grahas", "/shop/assets/manifest.json", "/shop/assets/private.pdf", `/shop/${GUIDE_ID}-en.pdf`]) expect((await fetch(base + path)).status).toBe(404);
    expect((await fetch(`${base}/shop/download/${GUIDE_ID}`, { method: "POST" })).status).toBe(404);
  });
  it("can disable the public surface and its home link without enabling preview", async () => {
    vi.stubEnv("DIGITAL_SHOP_ENABLED", "false");
    expect((await fetch(base + "/shop")).status).toBe(404);
    expect((await fetch(`${base}/shop/download/${GUIDE_ID}`)).status).toBe(404);
    expect((await fetch(base + "/shop/preview")).status).toBe(404);
    expect(shopHomeNavigation("en")).toBe("");
  });
  it("adds a localized home link for all four public shop locales", () => {
    for (const locale of SHOP_LOCALES) expect(shopHomeNavigation(locale)).toContain(`/shop?lang=${locale}`);
    expect(shopHomeNavigation("ru")).toContain("/shop?lang=ru");
    const source = readFileSync(resolve("server/reading-site.ts"), "utf8");
    expect(source).toContain("shopHomeNavigation(lang)");
  });
});

describe("free guide release boundary", () => {
  it("hides a missing, unapproved, misnamed or corrupt release rather than offering an unready download", async () => {
    const cases = [
      {}, { ...release(), releaseStatus: "pending" }, { ...release(), id: "grahas" },
      { ...release(), version: "../private" },
      { ...release(), files: { en: { filename: "../private.pdf", sha256: digest } } },
      { ...release(), files: { en: { filename: `${GUIDE_ID}-en.pdf`, sha256: "0".repeat(64) } } },
    ];
    for (const manifest of cases) {
      writeManifest(manifest);
      expect(releasedShopGuide("en", directory)).toBeNull();
      expect((await fetch(`${base}/shop/download/${GUIDE_ID}?lang=en`)).status).toBe(404);
      const html = await (await fetch(base + "/shop?lang=en")).text();
      expect(html).not.toContain(`/shop/download/${GUIDE_ID}`);
      expect(html).toContain("#offers-western");
    }
    writeManifest(release());
    writeFileSync(resolve(directory, `${GUIDE_ID}-en.pdf`), "This is not a PDF, even if a manifest author hashes it.".repeat(3));
    const bad = readFileSync(resolve(directory, `${GUIDE_ID}-en.pdf`));
    writeManifest({ ...release(), files: { en: { filename: `${GUIDE_ID}-en.pdf`, sha256: createHash("sha256").update(bad).digest("hex") } } });
    expect(releasedShopGuide("en", directory)).toBeNull();
  });
  it("never substitutes an English PDF for a missing translated edition", async () => {
    rmSync(resolve(directory, `${GUIDE_ID}-de.pdf`));
    expect(releasedShopGuide("de", directory)).toBeNull();
    expect((await fetch(`${base}/shop/download/${GUIDE_ID}?lang=de`)).status).toBe(404);
    const html = await (await fetch(base + "/shop?lang=de")).text();
    expect(html).not.toContain(`/shop/download/${GUIDE_ID}`);
    expect(html).toContain(publicShopCopy.de.title);
    expect(releasedShopGuide("en", directory)).not.toBeNull();
  });
});
