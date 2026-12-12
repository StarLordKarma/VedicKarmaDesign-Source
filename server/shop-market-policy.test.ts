import { afterEach, describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import {
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  shopCreateSchema,
  type ReleasedShopProduct,
} from "../shared/shop-contract";
import { EUROPE_MARKET_POLICY_ID } from "../shared/shop-market-policy";
import {
  createShopService,
  shopOrderIdentity,
  shopOrderToken,
  shopDigest,
} from "./shop-orders";
import { shopOrders, shopPayments, shopEntitlements } from "../drizzle/schema";

// Synthetic old-policy metadata tests backward compatibility; never a live SKU.
function product(): ReleasedShopProduct {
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
      marketPolicy: { id: EUROPE_MARKET_POLICY_ID },
    },
    gates: Object.fromEntries(
      SHOP_RELEASE_GATES.map(g => [g, "approved"])
    ) as any,
  };
}
function request(method = "crypto", country?: string, attest?: boolean) {
  return {
    requestKey: randomUUID(),
    sku: product().sku,
    edition: "1",
    locale: "en",
    buyerEmail: "fixture@sandbox.invalid",
    expectedPriceCents: 399,
    method,
    ...(country !== undefined ? { buyerCountry: country } : {}),
    consents: {
      termsVersion: "test-1",
      privacyVersion: "test-1",
      termsAccepted: true,
      privacyAccepted: true,
      cardViaCryptoAccepted: true,
      ...(attest !== undefined ? { marketDeclaration: attest } : {}),
    },
  };
}
function memoryDb() {
  const rows = new Map<any, any>();
  const tx: any = {
    insert: (table: any) => ({
      values: (row: any) => ({
        onDuplicateKeyUpdate: async () => {
          if (!rows.has(table)) rows.set(table, row);
        },
      }),
    }),
    select: () => ({
      from: (table: any) => ({
        where: () => ({
          limit: async () => (rows.has(table) ? [rows.get(table)] : []),
          for: async () => (rows.has(table) ? [rows.get(table)] : []),
        }),
      }),
    }),
  };
  return { rows, db: { ...tx, transaction: async (fn: any) => fn(tx) } };
}
afterEach(() => vi.unstubAllEnvs());
describe("new purchases no longer select, gate or store a country", () => {
  it.each(["crypto", "card", "apple_pay", "google_pay"])(
    "%s reaches the DB without country or declaration, including old European input",
    async method => {
      const boundary = Error("Offline DB boundary"),
        database = vi.fn().mockRejectedValue(boundary),
        prepareIntent = vi.fn(),
        prepare = vi.fn(),
        createCheckout = vi.fn();
      const s = createShopService({
        enabled: () => true,
        paymentAvailable: () => true,
        catalog: () => [product()],
        database,
        prepareIntent,
        riskpay: { available: () => true, prepare, createCheckout } as any,
      });
      for (const value of [
        request(method),
        request(method, "DE", false),
        request(method, "GB", true),
        request(method, "US"),
      ])
        await expect(s.create(value)).rejects.toBe(boundary);
      expect(database).toHaveBeenCalledTimes(4);
      expect(prepareIntent).not.toHaveBeenCalled();
      expect(prepare).not.toHaveBeenCalled();
      expect(createCheckout).not.toHaveBeenCalled();
    }
  );
  it.each(
    ["crypto", "card", "apple_pay", "google_pay"].flatMap(method => [
      { method, country: undefined },
      { method, country: "DE" },
    ])
  )(
    "$method creates a country-free snapshot with country=$country and reaches only the injected provider boundary",
    async ({ method, country }) => {
      vi.stubEnv(
        "ORDER_SIGNING_SECRET",
        "offline-no-country-snapshot-signing-secret-20261212"
      );
      const { rows, db } = memoryDb(),
        stop = Error("Stop at offline provider boundary");
      const prepareIntent = vi.fn(async () => {
          throw stop;
        }),
        prepare = vi.fn(() => {
          throw stop;
        }),
        createCheckout = vi.fn();
      const s = createShopService({
        enabled: () => true,
        paymentAvailable: () => true,
        catalog: () => [product()],
        database: async () => db,
        prepareIntent,
        riskpay: { available: () => true, prepare, createCheckout } as any,
      });
      const value =
        country === undefined
          ? request(method)
          : request(method, country, true);
      if (method === "crypto")
        await expect(s.create(value)).rejects.toMatchObject({
          code: "SHOP_PAYMENT_UNAVAILABLE",
        });
      else await expect(s.create(value)).rejects.toBe(stop);
      const row = rows.get(shopOrders),
        snapshot = JSON.parse(row.termsSnapshotJson);
      expect(rows.get(shopPayments).method).toBe(method);
      expect(snapshot).not.toHaveProperty("buyerCountry");
      expect(snapshot).not.toHaveProperty("marketPolicy");
      expect(snapshot.legal).not.toHaveProperty("marketPolicy");
      expect(snapshot.consents).not.toHaveProperty("marketDeclaration");
      expect(snapshot.declarations).not.toHaveProperty("marketDeclaration");
      expect(snapshot.declarations).toHaveProperty("terms");
      expect(snapshot.declarations).toHaveProperty("privacy");
      expect(snapshot.legal.conditions.en).toBe("Fixture terms");
      expect(shopOrderIdentity(row)).toBe(row.identityHash);
      // Ignored stale country values do not even affect the new request fingerprint.
      const {
        buyerCountry: _country,
        consents: oldConsents,
        ...fields
      } = shopCreateSchema.parse(value);
      const { marketDeclaration: _declaration, ...consents } = oldConsents;
      expect(snapshot.requestHash).toBe(
        shopDigest(JSON.stringify({ ...fields, consents }))
      );
      if (method === "crypto") {
        expect(prepareIntent).toHaveBeenCalledTimes(1);
        expect(prepare).not.toHaveBeenCalled();
      } else {
        expect(prepare).toHaveBeenCalledTimes(1);
        expect(prepareIntent).not.toHaveBeenCalled();
      }
      expect(createCheckout).not.toHaveBeenCalled();
    }
  );
  it("keeps independent payment and consent gates intact", async () => {
    const database = vi.fn(),
      s = createShopService({
        enabled: () => true,
        paymentAvailable: () => true,
        catalog: () => [product()],
        database,
        riskpay: { available: () => true } as any,
      });
    const value = request("card");
    await expect(
      s.create({
        ...value,
        consents: { ...value.consents, cardViaCryptoAccepted: false },
      })
    ).rejects.toMatchObject({ code: "SHOP_CONSENT_REQUIRED" });
    await expect(
      s.create({ ...request(), expectedPriceCents: 1 })
    ).rejects.toMatchObject({ code: "SHOP_PRICE_CHANGED" });
    expect(database).not.toHaveBeenCalled();
  });
  it("leaves stored country snapshots, legacy identity hashes and paid status/access unchanged", async () => {
    vi.stubEnv(
      "ORDER_SIGNING_SECRET",
      "offline-no-country-snapshot-signing-secret-20261212"
    );
    const { rows, db } = memoryDb(),
      p = product(),
      created = new Date("2026-12-01T00:00:00Z"),
      expiry = new Date("2027-12-01T00:00:00Z");
    const row: any = {
      id: randomUUID(),
      requestKey: randomUUID(),
      sku: p.sku,
      edition: p.edition,
      format: p.format,
      locale: "en",
      contentLocale: "en",
      buyerEmail: "legacy@sandbox.invalid",
      priceCents: 399,
      currency: "USD",
      assetManifestJson: JSON.stringify(p.assets),
      termsSnapshotJson: JSON.stringify({
        legal: p.legal,
        title: "Legacy purchase",
        buyerCountry: "DE",
        marketPolicy: { id: EUROPE_MARKET_POLICY_ID, buyerCountry: "DE" },
        consents: { marketDeclaration: true },
        declarations: { marketDeclaration: "Original declaration" },
      }),
      state: "paid",
      createdAt: created,
      expiresAt: expiry,
    };
    const token = shopOrderToken(row);
    row.orderTokenHash = shopDigest(token);
    // This is the pre-removal hash format, independent from the current helper.
    row.identityHash = createHash("sha256")
      .update(
        JSON.stringify([
          row.id,
          row.requestKey,
          row.sku,
          row.edition,
          row.format,
          row.locale,
          row.contentLocale,
          row.buyerEmail,
          row.priceCents,
          row.currency,
          row.assetManifestJson,
          row.termsSnapshotJson,
          row.orderTokenHash,
        ])
      )
      .digest("hex");
    rows.set(shopOrders, row);
    rows.set(shopPayments, {
      id: randomUUID(),
      orderId: row.id,
      identityHash: row.identityHash,
      provider: "direct",
      method: "crypto",
      state: "paid",
      expiresAt: expiry,
    });
    rows.set(shopEntitlements, {
      state: "active",
      assetManifestJson: row.assetManifestJson,
      expiresAt: expiry,
    });
    const before = JSON.stringify(row);
    const s = createShopService({
      enabled: () => true,
      database: async () => db,
      now: () => new Date("2026-12-12T00:00:00Z"),
      catalog: () => [],
    });
    const status = await s.status(token);
    expect(status.state).toBe("paid");
    expect(status.buyerCountry).toBe("DE");
    expect(status.legal.marketPolicy).toEqual(p.legal.marketPolicy);
    expect(status.files).toHaveLength(1);
    expect(JSON.stringify(row)).toBe(before);
    expect(shopOrderIdentity(row)).toBe(row.identityHash);
    const changed = JSON.parse(row.termsSnapshotJson);
    changed.buyerCountry = "US";
    expect(
      shopOrderIdentity({ ...row, termsSnapshotJson: JSON.stringify(changed) })
    ).not.toBe(row.identityHash);
  });
});
