import { afterEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { Wallet } from "ethers";
import {
  SHOP_PAID_PRODUCTS,
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  isReleasedShopProduct,
  validShopAsset,
  shopCreateSchema,
  type ReleasedShopProduct,
} from "../shared/shop-contract";
import {
  signShopIntent,
  readShopIntent,
  shopChainClaim,
  shopNetwork,
  shopTransferViews,
  shopWalletChallenge,
  verifyShopWalletProof,
  verifyShopTransfer,
  type ShopTransferIntent,
} from "./shop-direct";
import { readIntent, transferData, TRANSFER_TOPIC } from "./payments/direct";
import { orderSigningKey } from "./payments/order-signing";
import { PAYMENT_NETWORKS } from "../shared/payment-networks";

// Synthetic metadata only: no production product, wallet funds or external request.
const id = "11111111-1111-4111-8111-111111111111",
  paymentId = "22222222-2222-4222-8222-222222222222";
const digest = "a".repeat(64),
  txHash = "0x" + "b".repeat(64);
const asset = () => ({
  id: "test-guide",
  storageKey: `shop-assets/${digest}/test-guide.pdf`,
  sha256: digest,
  bytes: 1024,
  mime: "application/pdf" as const,
  filename: "test-guide.pdf",
});
const product = (): ReleasedShopProduct => ({
  sku: "test-guide",
  edition: "1.0",
  format: "pdf",
  contentLocale: "ru",
  priceCents: 299,
  currency: "USD",
  assets: [asset()],
  copy: Object.fromEntries(
    SHOP_LANGUAGES.map(l => [
      l,
      { title: `Fixture ${l}`, description: `Internal fixture ${l}` },
    ])
  ) as ReleasedShopProduct["copy"],
  termsVersion: "terms-test-v1",
  privacyVersion: "privacy-test-v1",
  legal: {
    sellerName: "Internal test seller",
    sellerContact: "support@example.test",
    termsUrl: "/terms",
    privacyUrl: "/privacy",
    downloadHours: 72,
    immediateDeliveryEligible: true,
    consentProfile: "standard",
    conditions: {
      en: "Test terms",
      ru: "Тестовые условия",
      es: "Condiciones de prueba",
      de: "Testbedingungen",
    },
  },
  gates: Object.fromEntries(
    SHOP_RELEASE_GATES.map(g => [g, "approved"])
  ) as ReleasedShopProduct["gates"],
});
const intent = (): ShopTransferIntent => ({
  purpose: "shop-payment-v1",
  orderId: id,
  paymentId,
  identityHash: "c".repeat(64),
  id: "d".repeat(64),
  recipient: "0x" + "e".repeat(40),
  units: "2990000",
  amount: "2.99",
  startBlock: "0x10",
  deadline: Math.floor(Date.now() / 1000) + 1800,
  bindingRequired: true,
  options: [{ network: "avalanche", startBlock: "0x10" }],
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("independent shop release and request security", () => {
  it("ships only reviewed market-restricted PDF editions and every unapproved gate blocks a fixture", () => {
    expect(SHOP_PAID_PRODUCTS).toHaveLength(4);
    for (const released of SHOP_PAID_PRODUCTS) {
      expect(isReleasedShopProduct(released)).toBe(true);
      expect(released.legal.marketPolicy?.id).toBe("europe-excluded-2026-12-11-v1");
    }
    expect(isReleasedShopProduct(product())).toBe(true);
    for (const gate of SHOP_RELEASE_GATES)
      for (const status of ["pending", "rejected", undefined])
        expect(
          isReleasedShopProduct({
            ...product(),
            gates: { ...product().gates, [gate]: status },
          } as ReleasedShopProduct)
        ).toBe(false);
  });
  it("requires exact immutable asset paths, unique content and a matching format", () => {
    for (const filename of [
      "../private.pdf",
      "private/guide.pdf",
      "guide.pdf?token=private",
      "guide.html",
    ])
      expect(validShopAsset({ ...asset(), filename })).toBe(false);
    expect(
      validShopAsset({ ...asset(), storageKey: "price-breakdowns/private.pdf" })
    ).toBe(false);
    expect(validShopAsset({ ...asset(), sha256: "f".repeat(64) })).toBe(false);
    expect(isReleasedShopProduct({ ...product(), format: "audio" })).toBe(
      false
    );
    expect(
      isReleasedShopProduct({
        ...product(),
        format: "bundle",
        assets: [asset(), { ...asset(), id: "second-id" }],
      })
    ).toBe(false);
    for (const priceCents of [0, -1, 299.1, NaN, 100000001])
      expect(isReleasedShopProduct({ ...product(), priceCents })).toBe(false);
    expect(
      isReleasedShopProduct({
        ...product(),
        currency: "EUR",
      } as unknown as ReleasedShopProduct)
    ).toBe(false);
  });
  it("rejects missing/malformed translations, external legal URLs and fake seller readiness", () => {
    expect(
      isReleasedShopProduct({
        ...product(),
        copy: { ...product().copy, ru: { title: 17, description: "Fixture" } },
      } as unknown as ReleasedShopProduct)
    ).toBe(false);
    expect(
      isReleasedShopProduct({
        ...product(),
        legal: {
          ...product().legal,
          termsUrl: "//attacker.example.test/terms",
        },
      })
    ).toBe(false);
    expect(
      isReleasedShopProduct({
        ...product(),
        legal: { ...product().legal, immediateDeliveryEligible: false },
      })
    ).toBe(false);
    expect(
      isReleasedShopProduct({
        ...product(),
        legal: {
          ...product().legal,
          conditions: { ...product().legal.conditions, de: "" },
        },
      })
    ).toBe(false);
  });
  it("accepts only generic shop requests, with no supplied paid state, asset or recipient authority", () => {
    const request = {
      requestKey: id,
      sku: "test-guide",
      edition: "1.0",
      locale: "ru",
      buyerEmail: "buyer@example.test",
      expectedPriceCents: 299,
      method: "crypto",
      consents: {
        termsVersion: "terms-test-v1",
        privacyVersion: "privacy-test-v1",
        termsAccepted: true,
        privacyAccepted: true,
      },
    };
    const parsed = shopCreateSchema.parse(request);
    expect(parsed.consents.immediateDelivery).toBe(false);
    expect(parsed.consents.withdrawalAcknowledged).toBe(false);
    for (const patch of [
      { bookingId: 17 },
      { product: "tarot" },
      { state: "paid" },
      { currency: "EUR" },
      { storageKey: asset().storageKey },
      { recipient: intent().recipient },
      { method: "paypal" },
      { expectedPriceCents: 0 },
      { expectedPriceCents: 299.1 },
      { locale: "fr" },
    ])
      expect(shopCreateSchema.safeParse({ ...request, ...patch }).success).toBe(
        false
      );
    expect(
      shopCreateSchema.safeParse({
        ...request,
        consents: { ...request.consents, termsAccepted: false },
      }).success
    ).toBe(false);
  });
});

describe("independent signed shop subject and wallet binding", () => {
  it("keeps reading and shop JWT purposes mutually exclusive despite a shared signing key", async () => {
    const current = intent();
    const signed = await signShopIntent(current);
    expect(await readShopIntent(signed)).toEqual(current);
    await expect(readIntent(signed)).rejects.toThrow();
    const reading = await new SignJWT({ intent: { ...current, bookingId: 17 } })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("vedic-karma")
      .setAudience("direct-payment")
      .setExpirationTime("5m")
      .sign(orderSigningKey());
    await expect(readShopIntent(reading)).rejects.toThrow();
    const wrongPurpose = await new SignJWT({
      intent: { ...current, purpose: "reading" },
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("karma-shop")
      .setAudience("shop-direct-payment-v1")
      .setExpirationTime("5m")
      .sign(orderSigningKey());
    await expect(readShopIntent(wrongPurpose)).rejects.toThrow();
  });
  it("rejects amount/unit tampering, duplicate networks and booking-shaped subjects before signing", async () => {
    for (const patch of [
      { amount: "0.01" },
      { units: "2980000" },
      { orderId: "17" },
      { purpose: "booking" },
      { bindingRequired: false },
      { options: [] },
      { options: [intent().options[0], intent().options[0]] },
      { bookingId: 17 },
    ])
      await expect(
        signShopIntent({ ...intent(), ...patch } as ShopTransferIntent)
      ).rejects.toThrow();
    expect(() => shopNetwork(intent(), "polygon")).toThrow(
      "SHOP_NETWORK_NOT_OFFERED"
    );
    expect(() =>
      shopNetwork(intent(), "https://attacker.example.test")
    ).toThrow("SHOP_NETWORK_NOT_OFFERED");
  });
  it("uses the existing canonical chain proof namespace, not a per-shop namespace", () => {
    expect(
      shopChainClaim("avalanche", txHash.toUpperCase().replace("0X", "0x"))
    ).toBe(`0xa86a:${txHash}`);
    expect(shopChainClaim("tron", "B".repeat(64))).toBe(
      `0x2b6653dc:${"b".repeat(64)}`
    );
    for (const hash of ["../private", "0x1234", txHash + ":0x1"])
      expect(() => shopChainClaim("avalanche", hash)).toThrow(
        "SHOP_INVALID_TRANSACTION"
      );
    const view = shopTransferViews(intent())[0] as {
      data: string;
      units: string;
    };
    expect(view.units).toBe("2990000");
    expect(view.data).toBe(transferData(intent()));
  });
  it("requires the real wallet signature and rejects replay across orders, payments and invoices", async () => {
    const wallet = Wallet.createRandom(),
      current = intent();
    const challenge = await shopWalletChallenge(
      current,
      "avalanche",
      wallet.address,
      "https://example.test"
    );
    const signature = await wallet.signMessage(challenge.message);
    expect(
      await verifyShopWalletProof(current, challenge.challengeToken, signature)
    ).toEqual({ network: "avalanche", payer: wallet.address.toLowerCase() });
    for (const changed of [
      { orderId: paymentId },
      { paymentId: id },
      { id: "f".repeat(64) },
    ])
      await expect(
        verifyShopWalletProof(
          { ...current, ...changed },
          challenge.challengeToken,
          signature
        )
      ).rejects.toThrow("SHOP_INVALID_PROOF");
    await expect(
      verifyShopWalletProof(
        current,
        challenge.challengeToken,
        await Wallet.createRandom().signMessage(challenge.message)
      )
    ).rejects.toThrow("SHOP_INVALID_PROOF");
    await expect(
      verifyShopWalletProof(
        { ...current, deadline: 1 },
        challenge.challengeToken,
        signature
      )
    ).rejects.toThrow("SHOP_INVALID_PROOF");
  });
});

// Actual shared verifier, with a fully offline RPC transport. Tests do not stub
// the boolean result of verification and cannot make an external request.
function chainFixture(
  current: ShopTransferIntent,
  mode:
    | "paid"
    | "pending"
    | "underpaid"
    | "late"
    | "wrong-payer"
    | "removed"
    | "reorg"
) {
  const payer = "0x" + "1".repeat(40),
    blockHash = "0x" + "2".repeat(64),
    config = PAYMENT_NETWORKS.avalanche;
  const fetcher = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const { method, params } = JSON.parse(String(init?.body));
    let result: unknown;
    if (method === "eth_chainId") result = config.chainId;
    else if (method === "eth_getTransactionReceipt")
      result =
        mode === "pending"
          ? null
          : {
              status: "0x1",
              blockNumber: "0x11",
              blockHash,
              logs: [
                {
                  address: config.token,
                  topics: [
                    TRANSFER_TOPIC,
                    "0x" + payer.slice(2).padStart(64, "0"),
                    "0x" + current.recipient.slice(2).padStart(64, "0"),
                  ],
                  data:
                    "0x" +
                    (
                      BigInt(current.units) - (mode === "underpaid" ? 1n : 0n)
                    ).toString(16),
                  removed: mode === "removed",
                },
              ],
            };
    else if (method === "eth_getTransactionByHash")
      result = {
        from: mode === "wrong-payer" ? "0x" + "3".repeat(40) : payer,
        to: config.token,
        input: transferData(current),
        value: "0x0",
      };
    else if (method === "eth_getBlockByNumber")
      result =
        params[0] === "finalized"
          ? { number: "0x12" }
          : {
              hash: mode === "reorg" ? "0x" + "4".repeat(64) : blockHash,
              timestamp:
                "0x" +
                (current.deadline + (mode === "late" ? 1 : -1)).toString(16),
            };
    else throw Error("Unexpected offline RPC method");
    return new Response(JSON.stringify({ result }), {
      headers: { "content-type": "application/json" },
    });
  });
  vi.stubEnv("DIRECT_RPC_URL", "https://offline-rpc.example.test");
  vi.stubGlobal("fetch", fetcher);
  return { payer, fetcher };
}
describe("independent exact payment verification for a genuine shop subject", () => {
  it.each([
    "paid",
    "pending",
    "underpaid",
    "late",
    "wrong-payer",
    "removed",
    "reorg",
  ] as const)(
    "handles %s chain evidence without a dummy booking",
    async mode => {
      const current = intent(),
        { payer } = chainFixture(current, mode);
      const verify = verifyShopTransfer(
        current,
        { network: "avalanche", payer },
        "avalanche",
        txHash
      );
      if (mode === "paid") expect(await verify).toBe(true);
      else if (mode === "pending") expect(await verify).toBe(false);
      else await expect(verify).rejects.toThrow();
    }
  );
  it("rejects unbound network and malformed proof without even an RPC request", async () => {
    const current = intent(),
      { payer, fetcher } = chainFixture(current, "paid");
    await expect(
      verifyShopTransfer(
        current,
        { network: "polygon", payer },
        "avalanche",
        txHash
      )
    ).rejects.toThrow("SHOP_WALLET_NOT_BOUND");
    await expect(
      verifyShopTransfer(
        current,
        { network: "avalanche", payer },
        "avalanche",
        "not-a-transaction"
      )
    ).rejects.toThrow("SHOP_INVALID_TRANSACTION");
    expect(fetcher).not.toHaveBeenCalled();
  });
});

import {
  createShopService,
  shopOrderToken,
  shopGrantToken,
  shopOrderIdentity,
  shopDigest,
} from "./shop-orders";

describe("independent service pre-payment boundaries", () => {
  const request = () => ({
    requestKey: id,
    sku: "test-guide",
    edition: "1.0",
    locale: "ru",
    buyerEmail: "buyer@example.test",
    expectedPriceCents: 299,
    method: "crypto",
    consents: {
      termsVersion: "terms-test-v1",
      privacyVersion: "privacy-test-v1",
      termsAccepted: true,
      privacyAccepted: true,
      immediateDelivery: false,
      withdrawalAcknowledged: false,
    },
  });
  it("exposes only reviewed production products and rejects an unknown fixture SKU", async () => {
    const database = vi.fn(async () => {
      throw Error("No database access permitted in this fixture");
    });
    const prepareIntent = vi.fn(async () => {
      throw Error("No provider request permitted in this fixture");
    });
    const service = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      database,
      prepareIntent,
    });
    expect(service.catalog("ru").products).toHaveLength(SHOP_PAID_PRODUCTS.length);
    expect(service.catalog("ru").capabilities).toMatchObject({
      card: false,
      apple_pay: false,
      google_pay: false,
      paypal: false,
    });
    await expect(service.create(request())).rejects.toMatchObject({
      code: "SHOP_PRODUCT_UNAVAILABLE",
      status: 404,
    });
    expect(database).not.toHaveBeenCalled();
    expect(prepareIntent).not.toHaveBeenCalled();
  });
  it("honors the inherited global checkout shutdown before creating any shop order", async () => {
    vi.stubEnv("CHECKOUT_ENABLED", "false");
    vi.stubEnv("PAYMENT_PROVIDER", "direct");
    vi.stubEnv("DIRECT_RPC_URL", "https://offline-rpc.example.test");
    const database = vi.fn(async () => {
      throw Error("No database access permitted");
    });
    const service = createShopService({
      enabled: () => true,
      catalog: () => [product()],
      database,
    });
    expect(service.catalog("en").products).toEqual([]);
    expect(service.catalog("en").capabilities.crypto).toBe(false);
    await expect(service.create(request())).rejects.toMatchObject({
      code: "SHOP_UNAVAILABLE",
    });
    expect(database).not.toHaveBeenCalled();
  });
  it("rejects price/version/consent tampering before database access or payment preparation", async () => {
    const database = vi.fn(async () => {
      throw Error("No database access permitted");
    });
    const service = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [product()],
      database,
    });
    await expect(
      service.create({ ...request(), expectedPriceCents: 1 })
    ).rejects.toMatchObject({ code: "SHOP_PRICE_CHANGED" });
    await expect(
      service.create({ ...request(), edition: "older" })
    ).rejects.toMatchObject({ code: "SHOP_PRODUCT_UNAVAILABLE" });
    await expect(
      service.create({
        ...request(),
        consents: { ...request().consents, termsVersion: "stale" },
      })
    ).rejects.toMatchObject({ code: "SHOP_CONSENT_REQUIRED" });
    await expect(
      service.create({ ...request(), paid: true })
    ).rejects.toMatchObject({ code: "SHOP_INVALID_REQUEST" });
    const early = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [
        {
          ...product(),
          legal: {
            ...product().legal,
            consentProfile: "early-digital-content",
          },
        },
      ],
      database,
    });
    await expect(early.create(request())).rejects.toMatchObject({
      code: "SHOP_CONSENT_REQUIRED",
    });
    expect(database).not.toHaveBeenCalled();
  });
  it("exposes localized public offer metadata without private asset keys", () => {
    const service = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      catalog: () => [product()],
    });
    const text = JSON.stringify(service.catalog("ru"));
    expect(text).toContain("Тестовые условия");
    expect(text).not.toContain("shop-assets/");
    expect(text).not.toContain(digest);
    expect(text).not.toContain("buyerEmail");
  });
  it("separates order and download capabilities and binds immutable snapshot fields", () => {
    const order = {
      id,
      requestKey: paymentId,
      sku: "test-guide",
      edition: "1.0",
      format: "pdf",
      locale: "ru",
      contentLocale: "ru",
      buyerEmail: "buyer@example.test",
      priceCents: 299,
      currency: "USD",
      assetManifestJson: JSON.stringify([asset()]),
      termsSnapshotJson: '{"version":"1.0"}',
      orderTokenHash: "",
    };
    order.orderTokenHash = shopDigest(shopOrderToken(order));
    expect(shopOrderToken(order)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(shopGrantToken(order)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(shopOrderToken(order)).not.toBe(shopGrantToken(order));
    expect(shopOrderToken({ ...order, id: paymentId })).not.toBe(
      shopOrderToken(order)
    );
    const identity = shopOrderIdentity(order);
    for (const patch of [
      { priceCents: 1 },
      { currency: "EUR" },
      { buyerEmail: "other@example.test" },
      { assetManifestJson: "[]" },
      { edition: "2.0" },
      { termsSnapshotJson: "{}" },
      { contentLocale: "de" },
    ])
      expect(shopOrderIdentity({ ...order, ...patch })).not.toBe(identity);
    expect(
      JSON.stringify({
        token: shopOrderToken(order),
        grant: shopGrantToken(order),
        identity,
      })
    ).not.toContain(order.buyerEmail);
  });
});

import express from "express";
import type { Server } from "node:http";
import { registerShopRoutes } from "./shop-routes";
import { ShopError, type ShopService } from "./shop-orders";
import { redactRequestPath } from "./observability";

async function routeFixture(
  override: Partial<ShopService>,
  run: (base: string) => Promise<void>
) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));
  const closed = createShopService({ enabled: () => false });
  registerShopRoutes(app, { ...closed, ...override });
  app.use((_req, res) => res.status(404).json({ error: "NOT_FOUND" }));
  const server = await new Promise<Server>((resolve, reject) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
    s.once("error", reject);
  });
  try {
    await run(
      `http://127.0.0.1:${(server.address() as { port: number }).port}`
    );
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

describe("independent HTTP private capability and error boundaries", () => {
  it("returns only stable errors when an internal service failure contains private data", async () => {
    await routeFixture(
      {
        status: async () => {
          throw Error(
            "buyer@example.test secret-fixture-value https://private.example.test/file?signature=fixture"
          );
        },
      },
      async base => {
        const response = await fetch(
          `${base}/api/shop/orders/${"a".repeat(43)}`
        );
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({ error: "SHOP_UNAVAILABLE" });
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("referrer-policy")).toBe("no-referrer");
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
        expect(response.headers.get("set-cookie")).toBeNull();
      }
    );
  });
  it("rejects alleged paid status and injected file authority before invoking confirmation", async () => {
    const confirm = vi.fn(async () => ({ state: "waiting", confirmed: false }));
    await routeFixture({ confirm }, async base => {
      const response = await fetch(
        `${base}/api/shop/orders/${"a".repeat(43)}/confirm`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            network: "avalanche",
            hash: txHash,
            paid: true,
            storageKey: "private/master.mp3",
          }),
        }
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "SHOP_INVALID_REQUEST" });
      expect(confirm).not.toHaveBeenCalled();
    });
  });
  it("keeps protected downloads unavailable for revoked access and rejects path-shaped asset IDs", async () => {
    const download = vi.fn(async () => {
      throw new ShopError("SHOP_DOWNLOAD_UNAVAILABLE", 410);
    });
    await routeFixture({ download }, async base => {
      const response = await fetch(
        `${base}/api/shop/download/${"b".repeat(43)}/test-guide?paid=true&filename=private.pdf`
      );
      expect(response.status).toBe(410);
      expect(response.headers.get("location")).toBeNull();
      expect(await response.json()).toEqual({
        error: "SHOP_DOWNLOAD_UNAVAILABLE",
      });
      expect(download).toHaveBeenLastCalledWith("b".repeat(43), "test-guide");
      const bad = await fetch(
        `${base}/api/shop/download/${"b".repeat(43)}/private.pdf`
      );
      expect(bad.status).toBe(400);
      expect(download).toHaveBeenCalledTimes(1);
    });
  });
  it("does not expose revocation or a buyer-supplied catalog API", async () => {
    await routeFixture({}, async base => {
      for (const path of [
        "/api/shop/revoke",
        "/api/shop/products",
        "/api/shop/webhook",
        "/api/shop/master/test-guide",
      ])
        expect((await fetch(base + path, { method: "POST" })).status).toBe(404);
      const response = await fetch(base + "/api/shop/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ paid: true, catalog: [product()] }),
      });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "SHOP_UNAVAILABLE" });
    });
  });
  it("redacts both order and download capabilities in operational request paths", () => {
    for (const path of [
      `/api/shop/orders/${"a".repeat(43)}/confirm`,
      `/api/shop/download/${"b".repeat(43)}/test-guide`,
      `/shop/order/${"a".repeat(43)}`,
    ]) {
      const redacted = redactRequestPath(path);
      expect(redacted).not.toContain("a".repeat(43));
      expect(redacted).not.toContain("b".repeat(43));
      expect(redacted).toContain("[redacted]");
    }
  });
});

describe("independent owner-only card acceptance boundary", () => {
  it("rejects anonymous owner lookup, acceptance, revocation and recheck before service operations", async () => {
    const ownerReviews = vi.fn(async () => ({ orders: [] }));
    const acceptCard = vi.fn(async () => ({ state: "paid", confirmed: true }));
    const ownerOrder = vi.fn(), ownerRevoke = vi.fn(), ownerRecheckCard = vi.fn();
    await routeFixture({ ownerReviews, acceptCard, ownerOrder, ownerRevoke, ownerRecheckCard }, async base => {
      for (const path of ["/api/shop/owner/reviews", `/api/shop/owner/orders/${id}`]) {
        const response = await fetch(base + path);
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ error: "SHOP_OWNER_REQUIRED" });
      }
      for (const action of ["accept", "revoke", "recheck"]) {
        const response = await fetch(base + `/api/shop/owner/orders/${id}/${action}`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ typedOrderId: id, reviewHash: digest, checked: true, note: "Synthetic explicit owner action fixture" })
        });
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ error: "SHOP_OWNER_REQUIRED" });
      }
      for (const operation of [ownerReviews, acceptCard, ownerOrder, ownerRevoke, ownerRecheckCard]) expect(operation).not.toHaveBeenCalled();
    });
  });
  it("requires the distinct card-via-crypto acknowledgment before any card provisioning", async () => {
    const database = vi.fn();
    const service = createShopService({
      enabled: () => true,
      paymentAvailable: () => false,
      catalog: () => [product()],
      database,
      riskpay: { available: () => true } as never,
    });
    await expect(
      service.create({
        requestKey: id,
        sku: "test-guide",
        edition: "1.0",
        locale: "ru",
        buyerEmail: "buyer@example.test",
        expectedPriceCents: 299,
        method: "apple_pay",
        consents: {
          termsVersion: "terms-test-v1",
          privacyVersion: "privacy-test-v1",
          termsAccepted: true,
          privacyAccepted: true,
          cardViaCryptoAccepted: false,
        },
      })
    ).rejects.toMatchObject({ code: "SHOP_CONSENT_REQUIRED" });
    expect(database).not.toHaveBeenCalled();
  });
});
