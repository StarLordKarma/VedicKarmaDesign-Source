import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { JSDOM } from "jsdom";
import {
  SHOP_COUNTRY_CODES,
  EUROPE_MARKET_EXCLUSIONS,
  EUROPE_MARKET_POLICY_ID,
  shopMarketCountryAllowed,
} from "../shared/shop-market-policy";
import {
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  isReleasedShopProduct,
  shopCreateSchema,
  type ReleasedShopProduct,
} from "../shared/shop-contract";
import { createShopService, shopOrderIdentity } from "./shop-orders";
import { shopOrders, shopPayments } from "../drizzle/schema";
import { renderShopCheckoutPage, shopCheckoutScript } from "./shop-page";
import { shopCheckoutCopy } from "../shared/shop-copy";
const policy = { id: EUROPE_MARKET_POLICY_ID };
function product(withPolicy = true): ReleasedShopProduct {
  return {
    sku: "private-market-fixture",
    edition: "1",
    format: "pdf",
    contentLocale: "en",
    priceCents: 399,
    currency: "USD",
    assets: [
      {
        id: "pdf",
        sha256: "a".repeat(64),
        bytes: 100,
        mime: "application/pdf",
        filename: "fixture.pdf",
        storageKey: `shop-assets/${"a".repeat(64)}/fixture.pdf`,
      },
    ],
    copy: Object.fromEntries(
      SHOP_LANGUAGES.map(l => [
        l,
        { title: "Offline " + l, description: "Synthetic fixture" },
      ])
    ) as any,
    termsVersion: "test-1",
    privacyVersion: "test-1",
    legal: {
      sellerName: "Fixture",
      sellerContact: "fixture@sandbox.invalid",
      termsUrl: "/test-terms",
      privacyUrl: "/test-privacy",
      conditions: Object.fromEntries(
        SHOP_LANGUAGES.map(l => [l, "Fixture terms"])
      ) as any,
      downloadHours: 72,
      immediateDeliveryEligible: true,
      consentProfile: "standard",
      ...(withPolicy ? { marketPolicy: policy } : {}),
    },
    gates: Object.fromEntries(
      SHOP_RELEASE_GATES.map(g => [g, "approved"])
    ) as any,
  };
}
function request(country?: string, attest?: boolean) {
  return {
    requestKey: randomUUID(),
    sku: product().sku,
    edition: "1",
    locale: "en",
    buyerEmail: "fixture@sandbox.invalid",
    expectedPriceCents: 399,
    method: "crypto",
    ...(country !== undefined ? { buyerCountry: country } : {}),
    consents: {
      termsVersion: "test-1",
      privacyVersion: "test-1",
      termsAccepted: true,
      privacyAccepted: true,
      ...(attest !== undefined ? { marketDeclaration: attest } : {}),
    },
  };
}
afterEach(() => vi.unstubAllEnvs());
describe("versioned conservative Europe exclusion and server-side enforcement", () => {
  it("uses 249 distinct assigned codes and blocks Europe, boundary countries, territories and invalid aliases", () => {
    expect(SHOP_COUNTRY_CODES).toHaveLength(249);
    expect(new Set(SHOP_COUNTRY_CODES).size).toBe(249);
    expect(new Set(EUROPE_MARKET_EXCLUSIONS).size).toBe(
      EUROPE_MARKET_EXCLUSIONS.length
    );
    for (const country of EUROPE_MARKET_EXCLUSIONS) {
      expect(SHOP_COUNTRY_CODES).toContain(country);
      expect(shopMarketCountryAllowed(policy, country)).toBe(false);
    }
    for (const country of [
      "AT",
      "BE",
      "BG",
      "HR",
      "CY",
      "CZ",
      "DK",
      "EE",
      "FI",
      "FR",
      "DE",
      "GR",
      "HU",
      "IE",
      "IT",
      "LV",
      "LT",
      "LU",
      "MT",
      "NL",
      "PL",
      "PT",
      "RO",
      "SK",
      "SI",
      "ES",
      "SE",
      "IS",
      "LI",
      "NO",
      "GB",
      "CH",
      "RU",
      "KZ",
      "TR",
      "AM",
      "AZ",
      "GE",
      "GG",
      "JE",
      "IM",
      "AX",
      "FO",
      "SJ",
      "GF",
      "GP",
      "MQ",
      "RE",
      "YT",
      "MF",
      "BL",
      "AW",
      "BQ",
      "CW",
      "SX",
      "GL",
      "NC",
      "PF",
      "PM",
      "WF",
      "TF",
      "AI",
      "BM",
      "KY",
      "FK",
      "GI",
      "MS",
      "PN",
      "SH",
      "GS",
      "TC",
      "VG",
      "IO",
      "BV",
      "UK",
      "XK",
      "ZZ",
      "XX",
      "EU",
      "us",
      "",
    ])
      expect(shopMarketCountryAllowed(policy, country)).toBe(false);
    for (const country of [
      "US",
      "CA",
      "AU",
      "NZ",
      "JP",
      "BR",
      "IN",
      "AE",
      "SG",
      "ZA",
    ])
      expect(shopMarketCountryAllowed(policy, country)).toBe(true);
  });
  it("rejects missing country, missing attestation and every excluded/invalid country before DB/provider creation", async () => {
    const database = vi.fn(),
      prepareIntent = vi.fn(),
      s = createShopService({
        enabled: () => true,
        paymentAvailable: () => true,
        catalog: () => [product()],
        database,
        prepareIntent,
      });
    for (const value of [
      request(),
      request("US"),
      request("US", false),
      ...EUROPE_MARKET_EXCLUSIONS.map(c => request(c, true)),
      request("UK", true),
      request("XK", true),
      request("ZZ", true),
      request("us", true),
    ])
      await expect(s.create(value)).rejects.toThrow();
    expect(database).not.toHaveBeenCalled();
    expect(prepareIntent).not.toHaveBeenCalled();
  });
  it("denies missing/excluded country for crypto and every card method before DB or provider work", async () => {
    const database = vi.fn(),
      prepareIntent = vi.fn(),
      prepare = vi.fn(),
      createCheckout = vi.fn();
    const riskpay = { available: () => true, prepare, createCheckout } as any;
    const s = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [product()],
      database,
      prepareIntent,
      riskpay,
    });
    for (const method of ["crypto", "card", "apple_pay", "google_pay"]) {
      for (const value of [
        request(undefined, true),
        request("GB", true),
        request("US", false),
      ]) {
        await expect(
          s.create({
            ...value,
            method,
            consents: { ...value.consents, cardViaCryptoAccepted: true },
          })
        ).rejects.toMatchObject({
          code: "SHOP_MARKET_NOT_AVAILABLE",
          status: 403,
        });
      }
    }
    expect(database).not.toHaveBeenCalled();
    expect(prepareIntent).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
    expect(createCheckout).not.toHaveBeenCalled();
  });
  it("does not permit a supplied policy override and fails closed on unknown product policy", async () => {
    expect(
      shopCreateSchema.safeParse({
        ...request("GB", true),
        marketPolicy: { id: "allow-all" },
      }).success
    ).toBe(false);
    for (const marketPolicy of [
      null,
      { id: "allow-all" },
      { id: EUROPE_MARKET_POLICY_ID, excludedCountryCodes: [] },
    ])
      expect(
        isReleasedShopProduct({
          ...product(),
          legal: { ...product().legal, marketPolicy },
        } as any)
      ).toBe(false);
  });
  it("allows an eligible declaration to reach DB while legacy no-policy definitions need no country", async () => {
    const boundary = Error("Offline DB boundary"),
      database = vi.fn().mockRejectedValue(boundary);
    const s = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [product()],
      database,
    });
    await expect(s.create(request("US", true))).rejects.toBe(boundary);
    const legacy = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [product(false)],
      database,
    });
    await expect(legacy.create(request())).rejects.toBe(boundary);
    const parsed = shopCreateSchema.parse(request());
    expect(parsed).not.toHaveProperty("buyerCountry");
    expect(parsed.consents).not.toHaveProperty("marketDeclaration");
  });
  it("captures real create snapshot fields and covers them with the existing identity hash without a new column", async () => {
    vi.stubEnv(
      "ORDER_SIGNING_SECRET",
      "offline-market-snapshot-signing-secret-20261211"
    );
    const rows = new Map<any, any>();
    const tx: any = {
      insert: (table: any) => ({
        values: (row: any) => ({
          onDuplicateKeyUpdate: async () => rows.set(table, row),
        }),
      }),
      select: () => ({
        from: (table: any) => ({
          where: () => ({
            limit: async () => [rows.get(table)],
            for: async () => [rows.get(table)],
          }),
        }),
      }),
    };
    const db: any = { ...tx, transaction: async (fn: any) => fn(tx) },
      s = createShopService({
        enabled: () => true,
        paymentAvailable: () => true,
        catalog: () => [product()],
        database: async () => db,
        prepareIntent: async () => {
          throw Error("Stop before provider");
        },
      });
    await expect(s.create(request("US", true))).rejects.toMatchObject({
      code: "SHOP_PAYMENT_UNAVAILABLE",
    });
    const row = rows.get(shopOrders),
      snapshot = JSON.parse(row.termsSnapshotJson);
    expect(rows.has(shopPayments)).toBe(true);
    expect(snapshot.buyerCountry).toBe("US");
    expect(snapshot.marketPolicy).toMatchObject({
      id: EUROPE_MARKET_POLICY_ID,
      buyerCountry: "US",
      assessment: "buyer-self-declaration-only",
      currentLocationOutsideExcludedMarketsDeclared: true,
    });
    expect(snapshot.marketPolicy.excludedCountryCodes).toEqual(
      EUROPE_MARKET_EXCLUSIONS
    );
    expect(snapshot.declarations.marketDeclaration).toBe(
      shopCheckoutCopy.en.marketDeclaration
    );
    expect(shopOrderIdentity(row)).toBe(row.identityHash);
    snapshot.buyerCountry = "GB";
    expect(
      shopOrderIdentity({ ...row, termsSnapshotJson: JSON.stringify(snapshot) })
    ).not.toBe(row.identityHash);
  });
});
describe("four-language market choice before payment", () => {
  it.each(SHOP_LANGUAGES)(
    "requires an actual eligible country and unchecked declaration in %s without preselection",
    async locale => {
      const p = product(),
        wire = {
          ...p,
          ...p.copy[locale],
          legal: { ...p.legal, conditions: p.legal.conditions[locale] },
        };
      const dom = new JSDOM(renderShopCheckoutPage(locale, "buy", p.sku), {
          url: "https://shop.sandbox.invalid/shop/buy/" + p.sku,
          runScripts: "outside-only",
        }),
        w = dom.window as any;
      const network = vi.fn(async () => ({
        ok: true,
        json: async () => ({
          products: [wire],
          capabilities: {
            crypto: true,
            card: false,
            apple_pay: false,
            google_pay: false,
          },
        }),
      }));
      w.fetch = network;
      w.eval(shopCheckoutScript);
      await new Promise(r => setTimeout(r, 0));
      const form = w.document.getElementById("purchase"),
        select = form.elements.buyerCountry,
        check = form.elements.marketDeclaration;
      expect(w.document.getElementById("market").hidden).toBe(false);
      expect(select.value).toBe("");
      expect(check.checked).toBe(false);
      expect(select.options).toHaveLength(250);
      expect(w.document.getElementById("market").textContent).toContain(
        shopCheckoutCopy[locale].marketNotice
      );
      form.elements.buyerEmail.value = "fixture@sandbox.invalid";
      for (const name of ["termsAccepted", "privacyAccepted"])
        form.elements[name].checked = true;
      form.querySelector("[name=paymentMethod]").checked = true;
      select.value = "GB";
      select.dispatchEvent(new w.Event("change", { bubbles: true }));
      check.checked = true;
      form.dispatchEvent(new w.Event("input", { bubbles: true }));
      expect(w.document.getElementById("market-blocked").hidden).toBe(false);
      expect(w.document.getElementById("place-order").disabled).toBe(true);
      form.dispatchEvent(new w.Event("submit", { cancelable: true }));
      await Promise.resolve();
      expect(network).toHaveBeenCalledTimes(1);
      select.value = "US";
      select.dispatchEvent(new w.Event("change", { bubbles: true }));
      expect(check.checked).toBe(false);
      check.checked = true;
      form.dispatchEvent(new w.Event("input", { bubbles: true }));
      expect(w.document.getElementById("place-order").disabled).toBe(false);
      dom.window.close();
    }
  );
});
