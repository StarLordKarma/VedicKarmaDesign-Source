import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
const provider = vi.hoisted(() => ({
  available: vi.fn(() => true),
  validateCheckout: vi.fn((v: any) => v),
  prepare: vi.fn(),
  createCheckout: vi.fn(),
  parseCallback: vi.fn(),
  verifyReceipt: vi.fn(),
}));
vi.mock("./shop-riskpay", async original => ({
  ...(await original<typeof import("./shop-riskpay")>()),
  createShopRiskPayAdapter: () => provider,
}));
import {
  createShopService,
  shopDigest,
  shopOrderIdentity,
  shopOrderToken,
} from "./shop-orders";
import {
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  type ReleasedShopProduct,
} from "../shared/shop-contract";
import {
  shopOrders,
  shopPayments,
  shopEntitlements,
  shopWalletBindings,
} from "../drizzle/schema";
const asset = {
  id: "fixture-pdf",
  sha256: "a".repeat(64),
  bytes: 512,
  mime: "application/pdf" as const,
  filename: "fixture.pdf",
  storageKey: `shop-assets/${"a".repeat(64)}/fixture.pdf`,
};
function product(): ReleasedShopProduct {
  return {
    sku: "offline-card-fixture",
    edition: "1",
    format: "pdf",
    contentLocale: "en",
    priceCents: 399,
    currency: "USD",
    assets: [asset],
    copy: Object.fromEntries(
      SHOP_LANGUAGES.map(l => [
        l,
        {
          title: "Offline fixture " + l,
          description: "Synthetic metadata, never a released product",
        },
      ])
    ) as any,
    termsVersion: "test-1",
    privacyVersion: "test-1",
    legal: {
      sellerName: "Offline fixture",
      sellerContact: "fixture@sandbox.invalid",
      termsUrl: "/test-terms",
      privacyUrl: "/test-privacy",
      conditions: Object.fromEntries(
        SHOP_LANGUAGES.map(l => [l, "Only an isolated test"])
      ) as any,
      downloadHours: 72,
      immediateDeliveryEligible: true,
      consentProfile: "standard",
    },
    gates: Object.fromEntries(
      SHOP_RELEASE_GATES.map(g => [g, "approved"])
    ) as any,
  };
}
const request = (method = "card") => ({
  requestKey: randomUUID(),
  sku: product().sku,
  edition: "1",
  locale: "en",
  buyerEmail: "fixture@sandbox.invalid",
  expectedPriceCents: 399,
  method,
  consents: {
    termsVersion: "test-1",
    privacyVersion: "test-1",
    termsAccepted: true,
    privacyAccepted: true,
    cardViaCryptoAccepted: method !== "crypto",
  },
});
beforeEach(() => {
  vi.clearAllMocks();
  provider.available.mockReturnValue(true);
  vi.stubEnv(
    "ORDER_SIGNING_SECRET",
    "offline-shop-card-gate-signing-secret-20261211"
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
});
function fixture(extra: any = {}) {
  const boundary = Error("Offline database boundary"),
    database = vi.fn().mockRejectedValue(boundary);
  const service = createShopService({
    enabled: () => true,
    paymentAvailable: () => true,
    catalog: () => [product()],
    database,
    ...extra,
  });
  return { service, database, boundary };
}
describe("new shop card capability and backend creation gate", () => {
  it.each([undefined, "false", "TRUE", "1", ""])(
    "defaults closed for flag %s and rejects every card method before database/provider",
    async flag => {
      vi.stubEnv("SHOP_CARD_ENABLED", flag);
      const x = fixture();
      expect(x.service.catalog("en").capabilities).toMatchObject({
        crypto: true,
        card: false,
        apple_pay: false,
        google_pay: false,
        paypal: false,
      });
      for (const method of ["card", "apple_pay", "google_pay"])
        await expect(x.service.create(request(method))).rejects.toMatchObject({
          code: "SHOP_UNAVAILABLE",
        });
      expect(x.database).not.toHaveBeenCalled();
      expect(provider.prepare).not.toHaveBeenCalled();
      expect(provider.createCheckout).not.toHaveBeenCalled();
    }
  );
  it("requires exact true plus provider availability; opening the flag alone proves no actual provider checkout", async () => {
    vi.stubEnv("SHOP_CARD_ENABLED", "true");
    const x = fixture();
    expect(x.service.catalog("en").capabilities).toMatchObject({
      card: true,
      apple_pay: true,
      google_pay: true,
    });
    for (const method of ["card", "apple_pay", "google_pay"])
      await expect(x.service.create(request(method))).rejects.toBe(x.boundary);
    provider.available.mockReturnValue(false);
    expect(x.service.catalog("en").capabilities.card).toBe(false);
    await expect(x.service.create(request())).rejects.toMatchObject({
      code: "SHOP_UNAVAILABLE",
    });
  });
  it("keeps direct crypto independent and removes card-only product offerings while the new flag is off", async () => {
    vi.stubEnv("SHOP_CARD_ENABLED", "false");
    const crypto = fixture();
    await expect(crypto.service.create(request("crypto"))).rejects.toBe(
      crypto.boundary
    );
    const cardOnly = fixture({ paymentAvailable: () => false });
    expect(cardOnly.service.catalog("en").products).toEqual([]);
    expect(crypto.service.catalog("en").products).toHaveLength(1);
  });
  it("allows only trusted constructor injection to retain isolated adapter fixtures; input cannot supply a bypass", async () => {
    vi.stubEnv("SHOP_CARD_ENABLED", "false");
    const x = fixture({ riskpay: provider });
    expect(x.service.catalog("en").capabilities.card).toBe(true);
    await expect(x.service.create(request())).rejects.toBe(x.boundary);
    const closed = fixture();
    await expect(
      closed.service.create({
        ...request(),
        SHOP_CARD_ENABLED: true,
        riskpay: { available: true },
      })
    ).rejects.toMatchObject({ code: "SHOP_INVALID_REQUEST" });
    expect(closed.database).not.toHaveBeenCalled();
  });
});
describe("existing card order status and file grants are outside the creation gate", () => {
  function stored(state: "waiting" | "paid") {
    const p = product(),
      id = randomUUID(),
      requestKey = randomUUID(),
      expiresAt = new Date(Date.now() + 3600000);
    const order: any = {
      id,
      requestKey,
      sku: p.sku,
      edition: p.edition,
      format: p.format,
      locale: "en",
      contentLocale: "en",
      buyerEmail: "fixture@sandbox.invalid",
      priceCents: 399,
      currency: "USD",
      assetManifestJson: JSON.stringify(p.assets),
      termsSnapshotJson: JSON.stringify({
        title: p.copy.en.title,
        legal: p.legal,
      }),
      orderTokenHash: "",
      state,
      expiresAt,
    };
    order.orderTokenHash = shopDigest(shopOrderToken(order));
    order.identityHash = shopOrderIdentity(order);
    const binding = {
      orderId: id,
      paymentId: randomUUID(),
      identityHash: order.identityHash,
      grossCents: 399,
      currency: "USD",
      buyerEmail: order.buyerEmail,
      method: "card",
      bindingHash: "b".repeat(64),
    };
    const payment: any = {
      id: binding.paymentId,
      orderId: id,
      provider: "riskpay",
      method: "card",
      identityHash: order.identityHash,
      state,
      expiresAt,
      intentJson: JSON.stringify({
        riskpay: {
          binding,
          checkout: {
            binding: { bindingHash: binding.bindingHash },
            gatewayUrl: "https://gateway.sandbox.invalid/offline-invoice",
          },
        },
      }),
    };
    const grant = {
      orderId: id,
      state: "active",
      expiresAt,
      assetManifestJson: order.assetManifestJson,
    };
    const rows = new Map<any, any[]>([
      [shopOrders, [order]],
      [shopPayments, [payment]],
      [shopWalletBindings, []],
      [shopEntitlements, state === "paid" ? [grant] : []],
    ]);
    const database = async () => ({
      select: () => ({
        from: (t: any) => ({
          where: () => ({ limit: async () => rows.get(t) || [] }),
        }),
      }),
    });
    return {
      order,
      payment,
      service: createShopService({
        database,
        enabled: () => true,
        paymentAvailable: () => false,
      }),
    };
  }
  it("preserves a prior waiting card checkout link after the creation flag is disabled", async () => {
    vi.stubEnv("SHOP_CARD_ENABLED", "false");
    const x = stored("waiting");
    provider.available.mockClear();
    const status = await x.service.status(shopOrderToken(x.order));
    expect(status.payment.gatewayUrl).toBe(
      "https://gateway.sandbox.invalid/offline-invoice"
    );
    expect(status.files).toEqual([]);
    expect(provider.validateCheckout).toHaveBeenCalled();
    expect(provider.available).not.toHaveBeenCalled();
  });
  it("preserves a prior paid card grant after disabling the creation flag", async () => {
    vi.stubEnv("SHOP_CARD_ENABLED", "false");
    const x = stored("paid");
    provider.available.mockClear();
    const status = await x.service.status(shopOrderToken(x.order));
    expect(status.files).toHaveLength(1);
    expect(status.files[0].filename).toBe(asset.filename);
    expect(status.files[0].downloadUrl).toMatch(/^\/api\/shop\/download\//);
    expect(provider.available).not.toHaveBeenCalled();
  });
});
