import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { Wallet } from "ethers";
import { eq, inArray } from "drizzle-orm";
import { getDb, updateBookingPaymentStatus } from "./db";
import {
  bookingRequests,
  shopOrders,
  shopPayments,
  shopWalletBindings,
  shopEntitlements,
  shopDeliveryOutbox,
  shopWebhookEvents,
  verifiedPaymentClaims,
} from "../drizzle/schema";
import {
  createShopService,
  shopGrantToken,
  type ShopDependencies,
} from "./shop-orders";
import { signShopIntent, type ShopTransferIntent } from "./shop-direct";
import {
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  type ReleasedShopProduct,
} from "../shared/shop-contract";
import { shopSalesReport } from "./shop-sales";
import { deliverShopOrder } from "./shop-delivery";
import { createShopRiskPayAdapter } from "./shop-riskpay";
import { POLYGON_NATIVE_USDC } from "./payments/riskpay-settlement";
vi.mock("./_core/env", async () => {
  const actual =
    await vi.importActual<typeof import("./_core/env")>("./_core/env");
  return {
    ...actual,
    ENV: {
      ...actual.ENV,
      resendApiKey: "isolated-fixture-key",
      resendFromEmail: "Karma Test <test@sandbox.invalid>",
    },
  };
});

const enabled = process.env.RUN_SHOP_MYSQL_TESTS === "true";
const suite = enabled ? describe : describe.skip;
const runId = randomUUID(),
  email = `shop-${runId}@sandbox.invalid`;
const bookingIds: number[] = [];
let db: any;
const hash = (digit: string) => `0x${digit.repeat(64)}`;
const claim = (digit: string) => `0xa86a:${hash(digit)}`;
const product = (): ReleasedShopProduct => ({
  sku: "synthetic-digital-fixture",
  edition: "1",
  format: "pdf",
  contentLocale: "de",
  priceCents: 299,
  currency: "USD",
  assets: [
    {
      id: "guide",
      sha256: "a".repeat(64),
      bytes: 1024,
      mime: "application/pdf",
      filename: "fixture.pdf",
      storageKey: `shop-assets/${"a".repeat(64)}/fixture.pdf`,
    },
  ],
  copy: Object.fromEntries(
    SHOP_LANGUAGES.map(locale => [
      locale,
      {
        title: `Isolated fixture ${locale}`,
        description: "Synthetic test metadata; never published",
      },
    ])
  ) as ReleasedShopProduct["copy"],
  termsVersion: "test-1",
  privacyVersion: "test-1",
  legal: {
    sellerName: "Isolated test seller",
    sellerContact: "test@sandbox.invalid",
    termsUrl: "/test-terms",
    privacyUrl: "/test-privacy",
    downloadHours: 72,
    immediateDeliveryEligible: true,
    consentProfile: "standard",
    conditions: {
      en: "Test only",
      ru: "Только тест",
      es: "Solo prueba",
      de: "Nur Test",
    },
  },
  gates: Object.fromEntries(
    SHOP_RELEASE_GATES.map(gate => [gate, "approved"])
  ) as ReleasedShopProduct["gates"],
});
const input = () => ({
  requestKey: randomUUID(),
  sku: product().sku,
  edition: "1",
  locale: "en",
  buyerEmail: email,
  expectedPriceCents: 299,
  method: "crypto",
  consents: {
    termsVersion: "test-1",
    privacyVersion: "test-1",
    termsAccepted: true,
    privacyAccepted: true,
    immediateDelivery: false,
    withdrawalAcknowledged: false,
  },
});
const prepare: NonNullable<ShopDependencies["prepareIntent"]> = async value => {
  const intent: ShopTransferIntent = {
    purpose: "shop-payment-v1",
    orderId: value.orderId,
    paymentId: value.paymentId,
    identityHash: value.identityHash,
    id: value.intentId,
    recipient: "0x" + "e".repeat(40),
    units: String(value.priceCents * 10000),
    amount: (value.priceCents / 100).toFixed(2),
    startBlock: "0x10",
    deadline: Math.floor(Date.now() / 1000) + 1800,
    bindingRequired: true,
    options: [{ network: "avalanche", startBlock: "0x10" }],
  };
  return { intent, token: await signShopIntent(intent) };
};
function service(extra: ShopDependencies = {}) {
  return createShopService({
    database: async () => db,
    catalog: () => [product()],
    enabled: () => true,
    paymentAvailable: () => true,
    prepareIntent: prepare,
    verifyTransfer: async () => true,
    signedDownload: async () =>
      "https://files.sandbox.invalid/fixture?signature=test-only",
    ...extra,
  });
}
async function bound(s = service(), value = input()) {
  const order = await s.create(value),
    wallet = Wallet.createRandom();
  const challenge = await s.challenge(
    order.orderToken,
    "avalanche",
    wallet.address
  );
  await s.bind(
    order.orderToken,
    challenge.challengeToken,
    await wallet.signMessage(challenge.message)
  );
  return { s, order, value };
}
async function reading() {
  const result = await db
    .insert(bookingRequests)
    .values({
      name: "Synthetic shop audit",
      email,
      birthDate: "1990-01-01",
      birthTime: "12:00",
      birthCity: "Berlin",
      birthCountry: "Germany",
      language: "English",
      totalUsd: 2.99,
      paymentStatus: "waiting",
    });
  const id = Number(result[0].insertId);
  bookingIds.push(id);
  return id;
}
let cardSequence = 0;
function cardFixture(initiallyAvailable = true) {
  let rpcAvailable = initiallyAvailable;
  const sequence = ++cardSequence,
    createdAt = Date.now() - 1000;
  const merchant = "0x" + "2".repeat(40),
    assigned = "0x" + (100 + sequence).toString(16).padStart(40, "0"),
    payer = "0x" + "4".repeat(40);
  const txIn = "0x" + (1000 + sequence * 2).toString(16).padStart(64, "0"),
    txOut = "0x" + (1001 + sequence * 2).toString(16).padStart(64, "0");
  const blockIn = "0x" + "7".repeat(64),
    blockOut = "0x" + "8".repeat(64);
  const topic = (address: string) => "0x" + address.slice(2).padStart(64, "0");
  const transfer = (
    from: string,
    to: string,
    amount: number,
    index: string
  ) => ({
    address: POLYGON_NATIVE_USDC,
    topics: [
      "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
      topic(from),
      topic(to),
    ],
    data: "0x" + amount.toString(16).padStart(64, "0"),
    logIndex: index,
  });
  let callbackUrl = "";
  const fetcher = vi.fn<typeof fetch>(async url => {
    const request = new URL(String(url));
    if (
      request.origin !== "https://api.riskpay.biz" ||
      request.pathname !== "/control/wallet.php"
    )
      throw Error("Unexpected offline URL");
    callbackUrl = request.searchParams.get("callback")!;
    return new Response(
      JSON.stringify({
        address_in: "encrypted-fixture-wallet",
        polygon_address_in: assigned,
        callback_url: callbackUrl,
        ipn_token: "fixture-private-ipn-token",
      }),
      { headers: { "content-type": "application/json" } }
    );
  });
  const adapter = createShopRiskPayAdapter({
    mode: "fixture",
    env: {
      PUBLIC_BASE_URL: "https://shop.sandbox.invalid",
      RISKPAY_MERCHANT_WALLET: merchant,
      RISKPAY_POLYGON_RPC_URL: "https://rpc.sandbox.invalid",
    },
    fetcher,
    now: () => createdAt,
    rpc: async (method, params) => {
      if (!rpcAvailable) throw Error("Synthetic transient RPC outage");
      if (method === "eth_chainId") return "0x89";
      if (method === "eth_getBlockByNumber")
        return params[0] === "finalized"
          ? { number: "0x12" }
          : {
              hash: params[0] === "0x10" ? blockIn : blockOut,
              timestamp:
                "0x" +
                (
                  Math.floor(createdAt / 1000) + (params[0] === "0x10" ? 1 : 2)
                ).toString(16),
            };
      if (method === "eth_getTransactionReceipt") {
        const incoming = params[0] === txIn;
        return {
          transactionHash: params[0],
          status: "0x1",
          blockNumber: incoming ? "0x10" : "0x11",
          blockHash: incoming ? blockIn : blockOut,
          logs: [
            incoming
              ? transfer(payer, assigned, 1000000, "0x1")
              : transfer(assigned, merchant, 800000, "0x2"),
          ],
        };
      }
      throw Error("Unexpected offline RPC");
    },
  });
  return {
    adapter,
    fetcher,
    setRpcAvailable: (available: boolean) => {
      rpcAvailable = available;
    },
    claim: `0x89:${txOut}:0x2`,
    callback: () => ({
      ...Object.fromEntries(new URL(callbackUrl).searchParams),
      value_coin: "1.0",
      coin: "polygon_usdc",
      txid_in: txIn,
      txid_out: txOut,
      address_in: assigned,
    }),
  };
}
suite("actual shop service transactions on disposable MySQL", () => {
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL || "");
    if (
      !["localhost", "127.0.0.1"].includes(url.hostname) ||
      !url.pathname.endsWith("_test")
    )
      throw Error("Shop audit requires a local disposable _test database");
    vi.stubEnv(
      "ORDER_SIGNING_SECRET",
      "isolated-shop-mysql-signing-key-0123456789"
    );
    vi.stubEnv("PUBLIC_BASE_URL", "http://127.0.0.1:4318");
    vi.stubEnv("SHOP_CHECKOUT_ENABLED", "true");
    db = await getDb();
    if (!db) throw Error("Test database unavailable");
  });
  afterAll(async () => {
    if (db) {
      const rows = await db
        .select({ id: shopOrders.id })
        .from(shopOrders)
        .where(eq(shopOrders.buyerEmail, email));
      const ids = rows.map((row: any) => row.id);
      if (ids.length) {
        const payments = await db
          .select({ id: shopPayments.id })
          .from(shopPayments)
          .where(inArray(shopPayments.orderId, ids));
        if (payments.length)
          await db.delete(shopWalletBindings).where(
            inArray(
              shopWalletBindings.paymentId,
              payments.map((row: any) => row.id)
            )
          );
        await db
          .delete(shopWebhookEvents)
          .where(inArray(shopWebhookEvents.orderId, ids));
        await db
          .delete(shopDeliveryOutbox)
          .where(inArray(shopDeliveryOutbox.orderId, ids));
        await db
          .delete(shopEntitlements)
          .where(inArray(shopEntitlements.orderId, ids));
        await db
          .delete(verifiedPaymentClaims)
          .where(inArray(verifiedPaymentClaims.shopOrderId, ids));
        await db.delete(shopPayments).where(inArray(shopPayments.orderId, ids));
        await db.delete(shopOrders).where(inArray(shopOrders.id, ids));
      }
      if (bookingIds.length) {
        await db
          .delete(verifiedPaymentClaims)
          .where(inArray(verifiedPaymentClaims.bookingId, bookingIds));
        await db
          .delete(bookingRequests)
          .where(inArray(bookingRequests.id, bookingIds));
      }
    }
    vi.unstubAllEnvs();
  });

  it("retries create into one frozen order and rejects changed request identity", async () => {
    const s = service(),
      value = input();
    const results = await Promise.all(
      Array.from({ length: 12 }, () => s.create(value))
    );
    expect(new Set(results.map(result => result.orderId)).size).toBe(1);
    expect(new Set(results.map(result => result.orderToken)).size).toBe(1);
    const row = (
      await db
        .select()
        .from(shopOrders)
        .where(eq(shopOrders.id, results[0].orderId))
    )[0];
    expect(row.priceCents).toBe(299);
    expect(row.orderTokenHash).not.toContain(results[0].orderToken);
    await expect(
      s.create({ ...value, buyerEmail: "another@sandbox.invalid" })
    ).rejects.toMatchObject({ code: "SHOP_REQUEST_CONFLICT" });
  }, 30_000);

  it("50 duplicate confirmations create one claim, entitlement and delivery intent", async () => {
    const { s, order } = await bound();
    const results = await Promise.all(
      Array.from({ length: 50 }, () =>
        s.confirm(order.orderToken, "avalanche", hash("1"))
      )
    );
    expect(results.every(result => result.confirmed)).toBe(true);
    for (const table of [shopEntitlements, shopDeliveryOutbox])
      expect(
        await db.select().from(table).where(eq(table.orderId, order.orderId))
      ).toHaveLength(1);
    expect(
      await db
        .select()
        .from(verifiedPaymentClaims)
        .where(eq(verifiedPaymentClaims.paymentId, claim("1")))
    ).toHaveLength(1);
    const tomorrow = new Date(Date.now() + 86400000);
    const sales = await shopSalesReport(14, "de", tomorrow);
    const sold = sales.products.find(p => p.sku === product().sku)!;
    expect(sold).toMatchObject({ paid: 1, paidValueCents: product().priceCents, markedRefunds: 0, revokedAccess: 0, decision: "unlisted" });
    expect(sold.started).toBeGreaterThanOrEqual(1);
    expect(sales.conversionRate).toBeNull();
    const status = await s.status(order.orderToken);
    expect(status.files).toHaveLength(1);
    const row = (
      await db.select().from(shopOrders).where(eq(shopOrders.id, order.orderId))
    )[0];
    await expect(s.download(order.orderToken, "guide")).rejects.toMatchObject({
      code: "SHOP_NOT_FOUND",
    });
    await expect(
      s.download(shopGrantToken(row), "guide")
    ).resolves.toMatchObject({ mime: "application/pdf" });
  }, 30_000);

  it("rejects already-claimed reading funds and rolls back a shop grant", async () => {
    const bookingId = await reading();
    await updateBookingPaymentStatus({
      id: bookingId,
      paymentId: claim("2"),
      paymentStatus: "confirmed",
    });
    const { s, order } = await bound();
    await expect(
      s.confirm(order.orderToken, "avalanche", hash("2"))
    ).rejects.toMatchObject({ code: "SHOP_PAYMENT_ALREADY_CLAIMED" });
    expect(
      await db
        .select()
        .from(shopEntitlements)
        .where(eq(shopEntitlements.orderId, order.orderId))
    ).toHaveLength(0);
    expect((await s.status(order.orderToken)).state).toBe("waiting");
  });

  it("the existing reading callback rejects a transaction owned by a shop order", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("3"));
    const bookingId = await reading();
    await expect(
      updateBookingPaymentStatus({
        id: bookingId,
        paymentId: claim("3"),
        paymentStatus: "confirmed",
      })
    ).rejects.toThrow("already belongs");
    expect(
      (
        await db
          .select()
          .from(bookingRequests)
          .where(eq(bookingRequests.id, bookingId))
      )[0].paymentStatus
    ).toBe("waiting");
  });

  it("pending or rejected proof grants no file and snapshot tampering stops access", async () => {
    const pending = await bound(service({ verifyTransfer: async () => false }));
    expect(
      (
        await pending.s.confirm(
          pending.order.orderToken,
          "avalanche",
          hash("4")
        )
      ).confirmed
    ).toBe(false);
    expect((await pending.s.status(pending.order.orderToken)).files).toEqual(
      []
    );
    await db
      .update(shopOrders)
      .set({ priceCents: 1 })
      .where(eq(shopOrders.id, pending.order.orderId));
    await expect(
      pending.s.status(pending.order.orderToken)
    ).rejects.toMatchObject({ code: "SHOP_SNAPSHOT_INVALID" });
  });

  it("refund revokes downloads, cancels pending delivery and preserves the payment claim", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("5"));
    const row = (
      await db.select().from(shopOrders).where(eq(shopOrders.id, order.orderId))
    )[0];
    await s.revoke(order.orderId, "refunded");
    await expect(
      s.download(shopGrantToken(row), "guide")
    ).rejects.toMatchObject({ code: "SHOP_DOWNLOAD_UNAVAILABLE" });
    await expect(
      s.confirm(order.orderToken, "avalanche", hash("5"))
    ).rejects.toMatchObject({ code: "SHOP_ORDER_BLOCKED" });
    expect(
      (
        await db
          .select()
          .from(shopDeliveryOutbox)
          .where(eq(shopDeliveryOutbox.orderId, order.orderId))
      )[0].state
    ).toBe("cancelled");
    expect(
      await db
        .select()
        .from(verifiedPaymentClaims)
        .where(eq(verifiedPaymentClaims.paymentId, claim("5")))
    ).toHaveLength(1);
  });

  it("concurrent deliveries send once and persist the full purchase-time confirmation", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("6"));
    const fetcher = vi.fn(
      async (_url: Parameters<typeof fetch>[0], _init?: RequestInit) => {
        await new Promise(resolve => setTimeout(resolve, 20));
        return new Response(JSON.stringify({ id: "synthetic-message" }), {
          status: 200,
        });
      }
    );
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        deliverShopOrder(order.orderId, { database: async () => db, fetcher })
      )
    );
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const sent = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(sent.text).toContain("Test only");
    expect(sent.text).toContain("Isolated test seller");
    expect(sent.text).toContain("2.99");
    expect(sent.text).toContain("test-1");
    expect(sent.html).toContain('lang="en"');
    expect(sent.text).toContain(`/shop/order/${order.orderToken}`);
    const row = (
      await db
        .select()
        .from(shopDeliveryOutbox)
        .where(eq(shopDeliveryOutbox.orderId, order.orderId))
    )[0];
    expect(row).toMatchObject({
      state: "accepted",
      attempts: 1,
      providerMessageId: "synthetic-message",
    });
    expect(row.startedAt).toBeInstanceOf(Date);
  }, 30_000);

  it("does not retry after the provider idempotency window has passed", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("7"));
    const fetcher = vi.fn(async () => new Response("limited", { status: 429 }));
    const started = new Date();
    started.setMilliseconds(123);
    expect(
      await deliverShopOrder(order.orderId, {
        database: async () => db,
        fetcher,
        now: () => started,
      })
    ).toBe(false);
    const first = (
      await db
        .select()
        .from(shopDeliveryOutbox)
        .where(eq(shopDeliveryOutbox.orderId, order.orderId))
    )[0];
    expect(first.state).toBe("pending");
    expect(first.startedAt.getMilliseconds()).toBe(0);
    const tomorrow = new Date(started.getTime() + 24 * 3600_000);
    expect(
      await deliverShopOrder(order.orderId, {
        database: async () => db,
        fetcher,
        now: () => tomorrow,
      })
    ).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(
      (
        await db
          .select()
          .from(shopDeliveryOutbox)
          .where(eq(shopDeliveryOutbox.orderId, order.orderId))
      )[0].state
    ).toBe("failed");
  });

  it("recovers a stale durable send claim using the original idempotency key", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("8"));
    const firstAt = new Date(Math.floor((Date.now() - 180_000) / 1000) * 1000);
    await db
      .update(shopDeliveryOutbox)
      .set({
        state: "sending",
        attempts: 1,
        startedAt: firstAt,
        updatedAt: firstAt,
      })
      .where(eq(shopDeliveryOutbox.orderId, order.orderId));
    const fetcher = vi.fn(
      async (_url: Parameters<typeof fetch>[0], _init?: RequestInit) =>
        new Response(JSON.stringify({ id: "recovered-message" }), {
          status: 200,
        })
    );
    expect(
      await deliverShopOrder(order.orderId, {
        database: async () => db,
        fetcher,
      })
    ).toBe(true);
    expect(
      new Headers(fetcher.mock.calls[0][1]?.headers).get("Idempotency-Key")
    ).toBe(`shop-delivery:${order.orderId}:v1`);
    const row = (
      await db
        .select()
        .from(shopDeliveryOutbox)
        .where(eq(shopDeliveryOutbox.orderId, order.orderId))
    )[0];
    expect(row).toMatchObject({ state: "accepted", attempts: 2 });
    expect(row.startedAt.getTime()).toBe(firstAt.getTime());
  });

  it("a card receipt alone grants nothing; concurrent owner acceptance grants once without rewriting its audit", async () => {
    const fixture = cardFixture(),
      s = service({ riskpay: fixture.adapter });
    const value = {
      ...input(),
      method: "card",
      consents: { ...input().consents, cardViaCryptoAccepted: true },
    };
    const order = await s.create(value);
    expect(fixture.fetcher).toHaveBeenCalledTimes(1);
    expect((await s.status(order.orderToken)).payment.gatewayUrl).toContain(
      "https://pay.riskpay.biz/"
    );
    await Promise.all(
      Array.from({ length: 10 }, () => s.cardCallback(fixture.callback()))
    );
    const pending = await s.status(order.orderToken);
    expect(pending.state).toBe("manual_review");
    expect(pending.files).toEqual([]);
    const review = (await s.ownerReviews()).orders.find(
      item => item.orderId === order.orderId
    )!;
    expect(review.fiatGrossVerified).toBe(false);
    expect(review.priceCents).toBe(299);
    expect(review.receipt.merchantMicroUsdc).toBe("800000");
    await expect(
      s.acceptCard(
        order.orderId,
        {
          typedOrderId: randomUUID(),
          reviewHash: review.reviewHash,
          checked: true,
          note: "Synthetic owner acceptance",
        },
        "test-owner"
      )
    ).rejects.toMatchObject({ code: "SHOP_REVIEW_CHANGED" });
    await expect(
      s.acceptCard(
        order.orderId,
        {
          typedOrderId: order.orderId,
          reviewHash: "0".repeat(64),
          checked: true,
          note: "Synthetic owner acceptance",
        },
        "test-owner"
      )
    ).rejects.toMatchObject({ code: "SHOP_REVIEW_CHANGED" });
    const decision = {
      typedOrderId: order.orderId,
      reviewHash: review.reviewHash,
      checked: true,
      note: "Synthetic owner acceptance",
    };
    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        s.acceptCard(order.orderId, decision, "test-owner")
      )
    );
    expect(results.every(result => result.confirmed)).toBe(true);
    const payment = (
      await db
        .select()
        .from(shopPayments)
        .where(eq(shopPayments.orderId, order.orderId))
    )[0];
    const accepted = JSON.parse(payment.intentJson).riskpay.acceptance;
    await s.acceptCard(
      order.orderId,
      { ...decision, note: "Different duplicate note" },
      "another-test-owner"
    );
    const after = (
      await db
        .select()
        .from(shopPayments)
        .where(eq(shopPayments.orderId, order.orderId))
    )[0];
    expect(JSON.parse(after.intentJson).riskpay.acceptance).toEqual(accepted);
    for (const table of [shopEntitlements, shopDeliveryOutbox])
      expect(
        await db.select().from(table).where(eq(table.orderId, order.orderId))
      ).toHaveLength(1);
    expect(
      await db
        .select()
        .from(verifiedPaymentClaims)
        .where(eq(verifiedPaymentClaims.paymentId, fixture.claim))
    ).toHaveLength(1);
    expect((await s.status(order.orderToken)).files).toHaveLength(1);
  }, 30_000);

  it("a RiskPay log already claimed for a reading cannot grant a shop purchase", async () => {
    const fixture = cardFixture(),
      s = service({ riskpay: fixture.adapter }),
      bookingId = await reading();
    await db
      .insert(verifiedPaymentClaims)
      .values({ paymentId: fixture.claim, bookingId });
    const order = await s.create({
      ...input(),
      method: "google_pay",
      consents: { ...input().consents, cardViaCryptoAccepted: true },
    });
    await s.cardCallback(fixture.callback());
    const review = (await s.ownerReviews()).orders.find(
      item => item.orderId === order.orderId
    )!;
    await expect(
      s.acceptCard(
        order.orderId,
        {
          typedOrderId: order.orderId,
          reviewHash: review.reviewHash,
          checked: true,
          note: "Synthetic duplicate test",
        },
        "test-owner"
      )
    ).rejects.toMatchObject({ code: "SHOP_PAYMENT_ALREADY_CLAIMED" });
    expect((await s.status(order.orderToken)).files).toEqual([]);
    expect(
      await db
        .select()
        .from(shopEntitlements)
        .where(eq(shopEntitlements.orderId, order.orderId))
    ).toHaveLength(0);
  });

  it("retains authenticated callback data through an RPC outage and recovers without provisioning another wallet", async () => {
    const fixture = cardFixture(false),
      s = service({ riskpay: fixture.adapter });
    const order = await s.create({
      ...input(),
      method: "apple_pay",
      consents: { ...input().consents, cardViaCryptoAccepted: true },
    });
    expect(await s.cardCallback(fixture.callback())).toEqual({
      accepted: true,
      confirmed: false,
    });
    const stored = (
      await db
        .select()
        .from(shopPayments)
        .where(eq(shopPayments.orderId, order.orderId))
    )[0];
    expect(JSON.parse(stored.intentJson).riskpay.candidate.txid_out).toBe(
      fixture.callback().txid_out
    );
    expect(JSON.parse(stored.intentJson).riskpay.receiptCheck.attempts).toBe(1);
    expect((await s.status(order.orderToken)).files).toEqual([]);
    fixture.setRpcAvailable(true);
    const lookup = await s.ownerOrder(order.orderId);
    expect(lookup.receiptVerification.pending).toBe(true);
    expect(
      await s.ownerRecheckCard(
        order.orderId,
        {
          typedOrderId: order.orderId,
          reviewHash: lookup.reviewHash,
          checked: true,
          note: "Recovered synthetic provider outage",
        },
        "test-owner"
      )
    ).toEqual({ accepted: true, confirmed: false });
    expect(fixture.fetcher).toHaveBeenCalledTimes(1);
    expect((await s.status(order.orderToken)).files).toEqual([]);
    const review = (await s.ownerReviews()).orders.find(
      item => item.orderId === order.orderId
    )!;
    await s.acceptCard(
      order.orderId,
      {
        typedOrderId: order.orderId,
        reviewHash: review.reviewHash,
        checked: true,
        note: "Synthetic recovered acceptance",
      },
      "test-owner"
    );
    const paid = (
      await db
        .select()
        .from(shopPayments)
        .where(eq(shopPayments.orderId, order.orderId))
    )[0];
    expect(JSON.parse(paid.intentJson).receiptRechecks).toHaveLength(1);
    expect((await s.status(order.orderToken)).files).toHaveLength(1);
  });

  it("owner access revocation is audited and never claims a financial refund", async () => {
    const { s, order } = await bound();
    await s.confirm(order.orderToken, "avalanche", hash("9"));
    const lookup = await s.ownerOrder(order.orderId);
    await expect(
      s.ownerRevoke(
        order.orderId,
        {
          typedOrderId: order.orderId,
          reviewHash: "0".repeat(64),
          checked: true,
          note: "Synthetic access review",
        },
        "test-owner"
      )
    ).rejects.toMatchObject({ code: "SHOP_REVIEW_CHANGED" });
    expect(
      await s.ownerRevoke(
        order.orderId,
        {
          typedOrderId: order.orderId,
          reviewHash: lookup.reviewHash,
          checked: true,
          note: "Synthetic access revocation",
        },
        "test-owner"
      )
    ).toEqual({
      orderId: order.orderId,
      state: "revoked",
      moneyReturned: false,
    });
    const after = await s.ownerOrder(order.orderId);
    expect(after.access.state).toBe("revoked");
    expect(after.accessRevocations).toEqual([
      expect.objectContaining({
        actorId: "test-owner",
        note: "Synthetic access revocation",
        moneyReturned: false,
      }),
    ]);
    expect((await s.status(order.orderToken)).files).toEqual([]);
    expect(
      await db
        .select()
        .from(verifiedPaymentClaims)
        .where(eq(verifiedPaymentClaims.paymentId, claim("9")))
    ).toHaveLength(1);
  });
  it("includes prior-period failures and late operational changes in the sales evidence", async () => {
    const now = new Date(Date.now() + 86400000);
    const old = new Date(now.getTime() - 20 * 86400000);
    const before = (await shopSalesReport(14, "en", now)).products.find(p => p.sku === product().sku)?.paymentIssues ?? 0;
    const order = await service().create(input());
    await db.update(shopOrders).set({state:"failed",createdAt:old,updatedAt:old}).where(eq(shopOrders.id,order.orderId));
    expect((await shopSalesReport(14,"en",now)).products.find(p=>p.sku===product().sku)?.paymentIssues).toBe(before+1);
    // Card preparation failures can persist only on the payment row.
    await db.update(shopOrders).set({state:"preparing",updatedAt:old}).where(eq(shopOrders.id,order.orderId));
    await db.update(shopPayments).set({state:"failed",updatedAt:old}).where(eq(shopPayments.orderId,order.orderId));
    expect((await shopSalesReport(14,"en",now)).products.find(p=>p.sku===product().sku)?.paymentIssues).toBe(before+1);
    // One troubled order counts once even when both records carry failure states.
    await db.update(shopOrders).set({state:"failed",updatedAt:old}).where(eq(shopOrders.id,order.orderId));
    expect((await shopSalesReport(14,"en",now)).products.find(p=>p.sku===product().sku)?.paymentIssues).toBe(before+1);
    // An old order can fail during the comparison window; its late update also counts.
    await db.update(shopOrders).set({createdAt:new Date(now.getTime()-60*86400000),updatedAt:old}).where(eq(shopOrders.id,order.orderId));
    expect((await shopSalesReport(14,"en",now)).products.find(p=>p.sku===product().sku)?.paymentIssues).toBe(before+1);
  });

});
