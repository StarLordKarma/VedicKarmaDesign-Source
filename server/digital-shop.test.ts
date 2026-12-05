import { beforeAll, afterAll, afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
import { registerDigitalShop, renderDigitalShop } from "./digital-shop";
import { DIGITAL_PRODUCTS, SHOP_GATES, SHOP_LOCALES, SHOP_TRADITIONS, passesEditorialGates, purchasableShopProducts, shopCheckoutAvailable, type DigitalProduct } from "../shared/digital-shop";

let server: Server, base: string;
beforeAll(async () => {
  const app = express();
  registerDigitalShop(app);
  // Simulate the legacy SPA fallback: unknown shop paths must never reach this.
  app.use((_req, res) => res.status(200).send("legacy fallback"));
  server = await new Promise<Server>((resolve, reject) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); s.once("error", reject); });
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(() => new Promise<void>(resolve => server ? server.close(() => resolve()) : resolve()));
afterEach(() => vi.unstubAllEnvs());

describe("digital shop boundary", () => {
  it.each([undefined, "false", "1", "TRUE", " true "])("is unavailable unless preview is explicitly enabled (%s)", async value => {
    vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", value);
    for (const path of ["/shop/preview", "/shop/preview/grahas"]) {
      const response = await fetch(base + path);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("Not found");
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    }
  });
  it.each(SHOP_LOCALES)("serves a noindex, no-store preview and localized existing free funnel (%s)", async locale => {
    vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", "true");
    const response = await fetch(`${base}/shop/preview?lang=${locale}`);
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Language")).toBe(locale);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("Content-Security-Policy")).toContain("form-action 'none'");
    expect(html).toContain(`<html lang="${locale}">`);
    expect(html).toContain('name="robots" content="noindex,nofollow"');
    expect(html).toContain(`/free-reading?lang=${locale}`);
    expect(html).toContain(({ en: "PDF bundle", es: "Colección PDF", de: "PDF-Sammlung", ru: "Комплект PDF" })[locale]);
    if (locale !== "en") expect(html).not.toContain("PDF bundle");
    expect(html).toContain(({ en: "tropical zodiac", es: "zodiaco tropical", de: "tropischen Tierkreis", ru: "тропический зодиак" })[locale]);
    for (const tradition of SHOP_TRADITIONS) expect(html).toContain(`id="${tradition}"`);
    expect(html).not.toMatch(/<form|<script|https?:|href="[^"]*(?:checkout|\.pdf|download)|\$\d|application\/ld\+json/);
  });
  it("rejects unsupported, ambiguous and hostile language inputs", async () => {
    vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", "true");
    for (const query of ["lang=fr", "lang=en&lang=es", "lang=%3Cscript%3E", "lang[0]=en"]) {
      expect((await fetch(`${base}/shop?${query}`)).status).toBe(400);
    }
    expect((await fetch(base + "/shop")).headers.get("Content-Language")).toBe("en");
  });
  it("serves every draft outline without exposing a checkout or file", async () => {
    vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", "true");
    for (const product of DIGITAL_PRODUCTS) for (const locale of SHOP_LOCALES) {
      const response = await fetch(`${base}/shop/preview/${product.id}?lang=${locale}`);
      const html = await response.text();
      expect(response.status).toBe(200);
      expect(html).toContain(product.copy[locale].title);
      if (locale === "es" && product.format === "PDF bundle") {
        expect(html).toContain("Colección PDF");
        expect(html).not.toContain("PDF bundle");
      }
      for (const language of SHOP_LOCALES) expect(html).toContain(`/shop/preview/${product.id}?lang=${language}`);
      expect(html).toContain(product.copy[locale].description);
      for (const content of product.copy[locale].contents) expect(html).toContain(content);
      if (locale === "ru") {
        expect(html).toContain("В разработке");
        expect(html).not.toContain(product.copy.en.title);
        expect(html).not.toContain(product.copy.es.title);
        expect(html).not.toContain(product.copy.de.title);
        expect(html).not.toContain("undefined");
        if (product.format === "PDF bundle") expect(html).toContain("Комплект PDF");
      }
      if (locale === "de") {
        expect(html).toContain("In Vorbereitung");
        expect(html).not.toContain(product.copy.en.title);
        expect(html).not.toContain(product.copy.es.title);
        expect(html).not.toContain("In preparation");
        expect(html).not.toContain("En preparación");
        if (product.format === "PDF bundle") expect(html).toContain("PDF-Sammlung");
      }
      expect(html).not.toMatch(/<form|<button|href="[^"]*(?:checkout|\.pdf|download)|https?:/);
    }
  });
  it("does not fall through to the SPA for unknown routes, files or writes", async () => {
    vi.stubEnv("DIGITAL_SHOP_PREVIEW_ENABLED", "true");
    for (const path of ["/shop/not-a-product", "/shop/grahas/file.pdf", "/shop/assets/private.pdf"]) {
      expect((await fetch(base + path)).status).toBe(404);
    }
    expect((await fetch(base + "/shop/grahas", { method: "POST" })).status).toBe(404);
    const css = await fetch(base + "/shop/assets/shop.css");
    expect(css.status).toBe(200);
    expect(css.headers.get("Content-Type")).toContain("text/css");
    expect((await css.text()).length).toBeGreaterThan(100);
  });
  it("escapes editorial text in headings, descriptions and lists", () => {
    const attack = '<img src=x onerror="alert(1)">&\'test';
    const product: DigitalProduct = { ...DIGITAL_PRODUCTS[0], copy: { ...DIGITAL_PRODUCTS[0].copy, en: { title: attack, description: attack, contents: [attack] } } };
    const html = renderDigitalShop("en", product);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;&#39;test");
  });
});

describe("digital shop release safety", () => {
  it("keeps distinct Western and Vedic lines and all proposed products unreleased", () => {
    expect(SHOP_LOCALES).toEqual(["en", "es", "de", "ru"]);
    expect(DIGITAL_PRODUCTS).toHaveLength(12);
    expect(new Set(DIGITAL_PRODUCTS.map(product => product.id)).size).toBe(12);
    for (const tradition of ["western-tropical", "vedic-lahiri"] as const) {
      expect(DIGITAL_PRODUCTS.filter(product => product.tradition === tradition).length).toBeGreaterThanOrEqual(5);
    }
    for (const product of DIGITAL_PRODUCTS) for (const locale of SHOP_LOCALES) {
      expect(product.status).toBe("draft");
      expect(product.copy[locale].contents.length).toBeGreaterThan(0);
      expect(passesEditorialGates(product, locale)).toBe(false);
      expect(SHOP_GATES.every(gate => product.gates[locale][gate] === "pending")).toBe(true);
    }
    expect(shopCheckoutAvailable()).toBe(false);
    expect(purchasableShopProducts()).toEqual([]);
  });
  it("fails closed for missing or unapproved gates independently per language", () => {
    const approved = Object.fromEntries(SHOP_GATES.map(gate => [gate, "approved"])) as DigitalProduct["gates"]["en"];
    const product: DigitalProduct = { ...DIGITAL_PRODUCTS[0], status: "published", gates: { ...DIGITAL_PRODUCTS[0].gates, en: approved } };
    expect(passesEditorialGates(product, "en")).toBe(true);
    expect(passesEditorialGates(product, "es")).toBe(false);
    expect(passesEditorialGates(product, "de")).toBe(false);
    expect(passesEditorialGates(product, "ru")).toBe(false);
    for (const gate of SHOP_GATES) for (const state of ["pending", "rejected", undefined]) {
      const candidate = { ...product, gates: { ...product.gates, en: { ...approved, [gate]: state } } } as DigitalProduct;
      expect(passesEditorialGates(candidate, "en")).toBe(false);
    }
    // Editorial approval cannot enable transaction behavior in this release.
    expect(shopCheckoutAvailable()).toBe(false);
  });
});
