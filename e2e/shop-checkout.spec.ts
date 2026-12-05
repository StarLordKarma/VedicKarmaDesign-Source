import { test, expect, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { shopCheckoutCopy, shopOwnerCopy } from "../shared/shop-copy";
import type { ShopBrowserFixture } from "./fixtures/shop-server";

const enabled = process.env.RUN_SHOP_BROWSER_FIXTURE === "true";
const locales = ["en", "ru", "es", "de"] as const;
let fixture: ShopBrowserFixture | undefined;
const blockedExternal: string[] = [];

test.describe("isolated browser + real disposable MySQL shop", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(
    !enabled,
    "Requires RUN_SHOP_BROWSER_FIXTURE=true and local disposable _test MySQL"
  );
  test.beforeEach(async ({ context }) => {
    const { startShopBrowserFixture } = await import("./fixtures/shop-server");
    fixture = await startShopBrowserFixture();
    blockedExternal.length = 0;
    await context.route("**/*", route => {
      if (new URL(route.request().url()).origin === fixture!.base)
        return route.continue();
      blockedExternal.push(route.request().url());
      return route.abort("blockedbyclient");
    });
  });
  test.afterEach(async () => {
    try {
      expect(
        blockedExternal,
        "No real provider, RPC or other external browser request is allowed"
      ).toEqual([]);
    } finally {
      await fixture?.stop();
      fixture = undefined;
    }
  });

  async function begin(
    page: Page,
    locale: (typeof locales)[number],
    method: "crypto" | "card" | "apple_pay" | "google_pay"
  ) {
    const c = shopCheckoutCopy[locale];
    await page.goto(`${fixture!.base}/shop/buy/${fixture!.sku}?lang=${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("#purchase")).toBeVisible();
    await expect(page.locator("#legal-details")).toContainText(
      "Isolated browser test seller"
    );
    for (const check of await page
      .locator('#purchase input[type="checkbox"]')
      .all())
      await expect(check).not.toBeChecked();
    if (locale === "de" && page.viewportSize()?.width === 390) {
      await page.screenshot({
        path: test.info().outputPath("de-mobile-buy.png"),
        fullPage: true,
      });
    }
    await page.locator('input[name="buyerEmail"]').fill(fixture!.email);
    await page
      .locator(`input[name="paymentMethod"][value="${method}"]`)
      .check();
    await page.locator('input[name="termsAccepted"]').check();
    await page.locator('input[name="privacyAccepted"]').check();
    await page.locator('input[name="immediateDelivery"]').check();
    await page.locator('input[name="withdrawalAcknowledged"]').check();
    if (method !== "crypto") {
      await expect(page.locator("#card-notice")).toContainText(c.cardNotice);
      await expect(page.locator("#place-order")).toBeDisabled();
      await page.locator('input[name="cardViaCryptoAccepted"]').check();
    }
    await page.locator("#place-order").click();
    await page.waitForURL(/\/shop\/pay\//);
    await expect(page.locator("#order")).toBeVisible();
    return new URL(page.url()).pathname.split("/").at(-1)!;
  }
  async function downloadFixture(page: Page) {
    const link = page.locator("#file-list a");
    await expect(link).toHaveCount(1);
    const pending = page.waitForEvent("download");
    await link.click();
    const download = await pending;
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe("fixture-guide.pdf");
    const path = await download.path();
    expect(path).not.toBeNull();
    const bytes = await readFile(path!);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      fixture!.pdfSha256
    );
  }

  for (const locale of locales)
    for (const mobile of [false, true]) {
      test(`real crypto create → signature → prepared transaction → entitlement → exact PDF (${locale}, ${mobile ? "mobile" : "desktop"})`, async ({
        page,
      }) => {
        await page.setViewportSize(
          mobile ? { width: 390, height: 844 } : { width: 1280, height: 1000 }
        );
        await page.exposeFunction(
          "shopFixtureWallet",
          (request: Parameters<ShopBrowserFixture["walletRequest"]>[0]) =>
            fixture!.walletRequest(request)
        );
        await page.addInitScript(() => {
          (window as any).fixtureWalletCalls = [];
          (window as any).ethereum = {
            request: async (request: any) => {
              (window as any).fixtureWalletCalls.push(request);
              return (window as any).shopFixtureWallet(request);
            },
          };
        });
        const token = await begin(page, locale, "crypto");
        await expect(page.locator("#file-list a")).toHaveCount(0);
        await expect(page.locator("#pay-wallet")).toBeDisabled();
        await page.locator("#connect").click();
        await expect(page.locator("#pay-wallet")).toBeEnabled();
        expect(
          await page.evaluate(() =>
            (window as any).fixtureWalletCalls.some(
              (request: any) => request.method === "eth_sendTransaction"
            )
          )
        ).toBe(false);
        await page.locator("#pay-wallet").click();
        await expect(page.locator("#state")).toHaveText(
          shopCheckoutCopy[locale].states.paid
        );
        await expect(page.locator("#invoice")).toBeHidden();
        const calls = await page.evaluate(() =>
          (window as any).fixtureWalletCalls.map(
            (request: any) => request.method
          )
        );
        expect(
          calls.filter((method: string) => method === "eth_sendTransaction")
        ).toHaveLength(1);
        expect(calls.indexOf("personal_sign")).toBeLessThan(
          calls.indexOf("eth_sendTransaction")
        );
        const status = await page.request.get(
          `${fixture!.base}/api/shop/orders/${token}`
        );
        expect(status.status()).toBe(200);
        expect((await status.json()).files).toHaveLength(1);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth
          )
        ).toBe(true);
        await downloadFixture(page);
      });
    }

  for (let index = 0; index < locales.length; index++) {
    const locale = locales[index];
    const method = (["card", "apple_pay", "google_pay", "card"] as const)[
      index
    ];
    test(`hosted ${method} → verified receipt holds files → protected owner acceptance (${locale})`, async ({
      page,
      browser,
    }) => {
      const token = await begin(page, locale, method);
      await expect(page.locator("#gateway")).toBeVisible();
      const gatewayUrl = await page
        .locator("#provider-link")
        .getAttribute("href");
      expect(new URL(gatewayUrl!).origin).toBe("https://pay.riskpay.biz");
      await expect(page.locator("#invoice")).toBeHidden();
      await expect(page.locator("#file-list a")).toHaveCount(0);
      // Offline server control feeds the real adapter callback verifier with synthetic receipts.
      const orderId = await fixture!.receiveCard(token);
      await page.locator("#refresh").click();
      await expect(page.locator("#settlement-review")).toBeVisible();
      await expect(page.locator("#gateway")).toBeHidden();
      await expect(page.locator("#file-list a")).toHaveCount(0);
      const owner = await browser.newContext();
      await owner.route("**/*", route => {
        if (new URL(route.request().url()).origin === fixture!.base)
          return route.continue();
        blockedExternal.push(route.request().url());
        return route.abort("blockedbyclient");
      });
      await owner.addCookies([
        {
          name: "shop-e2e-owner",
          value: fixture!.ownerCookie,
          url: fixture!.base,
          httpOnly: true,
          sameSite: "Strict",
        },
      ]);
      try {
        const ownerPage = await owner.newPage();
        await ownerPage.goto(
          `${fixture!.base}/shop/owner/review?lang=${locale}`
        );
        await expect(ownerPage.locator("html")).toHaveAttribute("lang", locale);
        await expect(ownerPage.locator("#owner-orders article")).toHaveCount(1);
        await expect(ownerPage.locator("#owner-orders")).toContainText(
          "0.800000 USDC"
        );
        if (locale === "de") {
          await ownerPage.screenshot({
            path: test.info().outputPath("de-owner-review.png"),
            fullPage: true,
          });
        }
        const decision = ownerPage.locator("#owner-orders form");
        await expect(
          decision.locator('input[type="checkbox"]')
        ).not.toBeChecked();
        await decision.locator('input:not([type="checkbox"])').fill(orderId);
        await decision
          .locator("textarea")
          .fill("Verified isolated browser receipt and exact fixture file");
        await decision.locator('input[type="checkbox"]').check();
        await decision.getByRole("button").click();
        await expect(ownerPage.locator("#notice")).toHaveText(
          shopOwnerCopy[locale].saved
        );
        await page.locator("#refresh").click();
        await expect(page.locator("#state")).toHaveText(
          shopCheckoutCopy[locale].states.paid
        );
        await downloadFixture(page);
      } finally {
        await owner.close();
      }
    });
  }

  test("anonymous owner UI and owner API remain forbidden", async ({
    page,
    request,
  }) => {
    const response = await page.goto(
      `${fixture!.base}/shop/owner/review?lang=en`
    );
    expect(response!.status()).toBe(403);
    expect(
      (await request.get(`${fixture!.base}/api/shop/owner/reviews`)).status()
    ).toBe(403);
    await expect(page.locator("#owner-orders")).toHaveCount(0);
  });
});
