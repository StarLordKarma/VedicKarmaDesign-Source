import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { renderPage } from "../reading-core/site.mjs";
import { renderFreePreview } from "./free-preview-page";

const locales = ["en", "ru", "es", "de"] as const;
const releaseTag = "public-samples-20261203-8702b9b";
describe("public sample release URLs", () => {
  it.each(locales)("uses the same fixed release URL for each image, image link and PDF in %s", locale => {
    const document = new JSDOM(renderPage(locale)).window.document;
    for (const kind of ["vedic", "western", "tarot"]) {
      const gallery = document.querySelector(`#sample-${kind}`)!;
      const images = gallery.querySelectorAll("img");
      expect(images).toHaveLength(3);
      images.forEach((image, index) => {
        const expected = `/readings/samples/${locale}/${kind}-${index + 1}.webp?v=${releaseTag}`;
        expect(image.getAttribute("src")).toBe(expected);
        expect(image.closest("a")?.getAttribute("href")).toBe(expected);
      });
      expect(gallery.querySelector("a[download]")?.getAttribute("href")).toBe(`/readings/samples/${locale}/${kind}.pdf?v=${releaseTag}`);
    }
    const sampleUrls = [...document.querySelectorAll('[href^="/readings/samples/"], [src^="/readings/samples/"]')];
    expect(sampleUrls).toHaveLength(21);
    for (const node of sampleUrls) {
      const value = node.getAttribute("href") ?? node.getAttribute("src")!;
      expect(new URL(value, "https://example.test").searchParams.get("v")).toBe(releaseTag);
    }
  });
  it.each(locales)("uses that release for the free mini reading's Western PDF in %s", locale => {
    const document = new JSDOM(renderFreePreview(locale)).window.document;
    const sampleLink = document.querySelector("#preview-sample");
    expect(sampleLink?.getAttribute("href")).toBe(`/readings/samples/${locale}/western.pdf?v=${releaseTag}`);
    expect(sampleLink?.getAttribute("data-preview-funnel")).toBe("");
    expect(document.querySelector("#preview-paid")?.getAttribute("href")).toBe(`/?lang=${locale}#offers-western`);
  });
});
