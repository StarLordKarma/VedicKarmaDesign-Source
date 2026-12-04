import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const locales = ["en", "ru", "es", "de"] as const;
const guideId = "birth-chart-foundations";
for (const locale of locales) {
  test(`public shop and exact free PDF release (${locale})`, async ({ page }) => {
    await page.goto(`/shop?lang=${locale}&utm_source=qa`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://karmalifedesign.com/shop${locale === "en" ? "" : `?lang=${locale}`}`);
    await expect(page.locator('link[hreflang="ru"]')).toHaveAttribute("href", "https://karmalifedesign.com/shop?lang=ru");
    await expect(page.locator('a[href*="/shop/preview"],form,input,button,iframe')).toHaveCount(0);
    await expect(page.locator(`a[href="/free-reading?lang=${locale}"]`)).toBeVisible();
    const guide = page.locator(`a[href="/shop/download/${guideId}?lang=${locale}"]`);
    await expect(guide).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await guide.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(`${guideId}-${locale}.pdf`);
    expect(await download.failure()).toBeNull();
    const saved = await download.path();
    expect(saved).not.toBeNull();
    const bytes = await readFile(saved!);
    const expected = await readFile(resolve(`reading-core/public/shop/${guideId}-${locale}.pdf`));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(createHash("sha256").update(expected).digest("hex"));
    // Both reading links use existing reviewed journeys; the test creates no order.
    for (const tradition of ["western", "vedic"]) {
      await page.goto(`/shop?lang=${locale}`);
      await page.locator(`a[href="/?lang=${locale}#offers-${tradition}"]`).click();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator(`#${tradition}`)).toBeVisible();
      await expect(page.locator(`#offers-${tradition}`)).toBeVisible();
    }
  });
  test(`public shop mobile links and layout (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/shop?lang=${locale}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('.shop-header nav a[aria-current="page"]')).toHaveAttribute("lang", locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const language of locales) await expect(page.locator(`.shop-header nav a[lang="${language}"]`)).toBeVisible();
    await expect(page.locator(`a[href="/shop/download/${guideId}?lang=${locale}"]`)).toBeVisible();
    await page.locator('.shop-header nav a[lang="de"]').click();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator('.shop-header nav a[aria-current="page"]')).toHaveAttribute("lang", "de");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
test("public shop hides drafts, private files and nonexistent listing links", async ({ request }) => {
  for (const url of ["/shop/grahas?lang=en", "/shop/download/grahas?lang=en", "/shop/preview?lang=en", "/shop/assets/manifest.json", "/shop/download/%2e%2e%2f.env", "/shop/not-a-product"]) {
    expect((await request.get(url)).status()).toBe(404);
  }
  expect((await request.get("/shop?lang=fr")).status()).toBe(400);
  expect((await request.get(`/shop/download/${guideId}?lang=fr`)).status()).toBe(400);
});

for (const locale of locales) {
  test(`PayPal remains unavailable and audio drafts stay hidden (${locale})`, async ({ page, request }) => {
    await page.goto(`/?lang=${locale}`);
    await page.locator('[data-product]:visible').first().click();
    const pending = page.locator('#paypal-payment-unavailable input');
    await expect(pending).toBeDisabled();
    await expect(pending).not.toHaveAttribute('name', 'payment-method');
    await expect(page.locator('#paypal-setup-pending')).toBeVisible();
    expect((await request.get(`/shop/audiobooks?lang=${locale}`)).status()).toBe(404);
    await page.goto(`/shop?lang=${locale}`);
    await expect(page.locator('a[href*="/shop/audiobooks"]')).toHaveCount(0);
  });
}
