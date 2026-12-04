import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import express from "express";
import type { Server } from "node:http";
import { JSDOM } from "jsdom";
import { AUDIO_GATES, AUDIO_LOCALES, AUDIO_PRODUCTS, audioCheckoutAvailable, passesAudioReleaseGates, type AudioProduct } from "../shared/audio-catalog";
import { releasedAudioProducts, renderAudioShop, audioShopNavigation, audioPreviewBytes, audioMasterVerified, registerAudioShop } from "./digital-shop-audio";

const sample = Buffer.from("ID3" + "synthetic test fixture, never a public catalogue recording".repeat(3));
const hash = createHash("sha256").update(sample).digest("hex");
const fixture = (): AudioProduct => ({
  id: "test-recording", status: "released", language: "en", categories: ["night"], title: "Internal test recording", author: "Test author", narrator: "Test narrator",
  description: { en: "Test description", ru: "Тестовое описание", es: "Descripción de prueba", de: "Testbeschreibung" }, durationSeconds: 100, priceCents: 250, currency: "USD",
  rights: { workEvidenceUrl: "https://example.test/work", recordingEvidenceUrl: "https://example.test/recording", license: "Test-only evidence, no public license claim", attribution: "Internal fixture attribution", approvedSalesTerritories: ["TEST"] },
  sample: { filename: "test-sample.mp3", sha256: hash, bytes: sample.length }, master: { filename: "test-master.mp3", sha256: "1".repeat(64), bytes: 1000 },
  gates: Object.fromEntries(AUDIO_GATES.map(gate => [gate, "approved"])) as AudioProduct["gates"],
});

describe("audio release contracts", () => {
  it("ships no invented audio products and cannot enable payments", () => {
    expect(AUDIO_PRODUCTS).toEqual([]);
    expect(audioCheckoutAvailable()).toBe(false);
    expect(releasedAudioProducts()).toEqual([]);
    for (const locale of AUDIO_LOCALES) expect(audioShopNavigation(locale)).toBe("");
  });
  it("requires rights for the work and recording, human narration, quality, consent, delivery and payment approval", () => {
    expect(passesAudioReleaseGates(fixture())).toBe(true);
    for (const gate of AUDIO_GATES) for (const status of ["pending", "rejected", undefined]) expect(passesAudioReleaseGates({ ...fixture(), gates: { ...fixture().gates, [gate]: status } } as AudioProduct)).toBe(false);
    expect(passesAudioReleaseGates({ ...fixture(), status: "draft" })).toBe(false);
    expect(passesAudioReleaseGates({ ...fixture(), rights: undefined } as unknown as AudioProduct)).toBe(false);
    expect(passesAudioReleaseGates({ ...fixture(), rights: { ...fixture().rights, recordingEvidenceUrl: "http://example.test" } })).toBe(false);
    expect(passesAudioReleaseGates({ ...fixture(), sample: { ...fixture().sample, filename: "../private.mp3" } })).toBe(false);
    for (const priceCents of [undefined, 199, 501, 299.9]) expect(passesAudioReleaseGates({ ...fixture(), priceCents })).toBe(false);
  });
  it.each(AUDIO_LOCALES)("provides native controls and truthful language/category filters in %s without draft leakage", locale => {
    const document = new JSDOM(renderAudioShop(locale, [fixture(), { ...fixture(), id: "draft-recording", title: "Hidden draft", status: "draft" }])).window.document;
    expect(document.documentElement.lang).toBe(locale);
    expect(document.querySelectorAll("audio[controls]")).toHaveLength(1);
    expect(document.querySelector("audio")?.getAttribute("preload")).toBe("none");
    expect(document.querySelector("source")?.getAttribute("src")).toBe("/shop/audiobooks/preview/test-recording");
    expect(document.body.textContent).toContain(fixture().description[locale]);
    expect(document.body.textContent).not.toContain("Hidden draft");
    expect(document.querySelectorAll('select[name="audioLang"] option')).toHaveLength(5);
    expect(document.querySelectorAll('select[name="category"] option')).toHaveLength(3);
    expect(document.querySelector('form')?.getAttribute("method")).toBe("get");
    expect(document.querySelectorAll('a[href*="checkout"],a[href*="master"],a[href*="paypal"],script,iframe')).toHaveLength(0);
    expect(document.querySelector(`footer a[href="/privacy?lang=${locale}"]`)).not.toBeNull();
    expect(document.querySelector(`footer a[href="/refunds?lang=${locale}"]`)).not.toBeNull();
    expect(document.querySelector("footer p")?.textContent!.length).toBeGreaterThan(150);
    expect(new JSDOM(renderAudioShop(locale, [fixture()], "on-the-move")).window.document.querySelector("audio")).toBeNull();
    expect(new JSDOM(renderAudioShop(locale, [fixture()], undefined, "ru")).window.document.querySelector("audio")).toBeNull();
  });
  it("escapes book, narrator and attribution text rather than inserting unreviewed markup", () => {
    const product = { ...fixture(), title: '<script>alert("test")</script>', narrator: "<img src=x>", rights: { ...fixture().rights, attribution: "<iframe src=x>" } };
    const document = new JSDOM(renderAudioShop("en", [product])).window.document;
    expect(document.querySelector("script,img,iframe")).toBeNull();
    expect(document.body.textContent).toContain(product.title);
  });
  it("verifies clip bytes independently and never reads the master via a preview filename", () => {
    const directory = mkdtempSync(resolve(tmpdir(), "karma-audio-test-"));
    try {
      writeFileSync(resolve(directory, "test-sample.mp3"), sample);
      expect(audioPreviewBytes(fixture(), directory)).toEqual(sample);
      expect(audioPreviewBytes({ ...fixture(), sample: { ...fixture().sample, sha256: "0".repeat(64) } }, directory)).toBeNull();
      expect(audioPreviewBytes({ ...fixture(), status: "draft" }, directory)).toBeNull();
      expect(audioPreviewBytes({ ...fixture(), sample: { ...fixture().sample, filename: fixture().master.filename } }, directory)).toBeNull();
      expect(audioMasterVerified(fixture(), directory)).toBe(false);
      const master = Buffer.from("ID3" + "private full recording fixture".repeat(100));
      const released = { ...fixture(), master: { filename: "test-master.mp3", bytes: master.length, sha256: createHash("sha256").update(master).digest("hex") } };
      writeFileSync(resolve(directory, "test-master.mp3"), master);
      expect(audioMasterVerified(released, directory)).toBe(true);
      expect(audioMasterVerified({ ...released, master: { ...released.master, sha256: "f".repeat(64) } }, directory)).toBe(false);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
});

describe("closed public audio routes", () => {
  let server: Server, base: string;
  beforeAll(async () => { const app = express(); registerAudioShop(app); server = await new Promise<Server>((resolve, reject) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); s.once("error", reject); }); base = `http://127.0.0.1:${(server.address() as { port: number }).port}`; });
  afterAll(() => new Promise<void>(resolve => server ? server.close(() => resolve()) : resolve()));
  it("keeps the page, clip and any alleged payment redirect unavailable until a genuine release", async () => {
    for (const path of ["/shop/audiobooks", "/shop/audiobooks?lang=ru&category=night", "/shop/audiobooks/preview/test-recording?paid=true", "/shop/audiobooks/preview/test-recording?payment_status=paid"]) {
      const response = await fetch(base + path);
      expect(response.status).toBe(404);
      expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
      expect(response.headers.get("Set-Cookie")).toBeNull();
    }
  });
});
