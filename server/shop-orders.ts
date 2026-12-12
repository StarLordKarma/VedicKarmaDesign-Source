import {
  shopMarketCountryAllowed,
  shopMarketSnapshot,
} from "../shared/shop-market-policy";
import { z } from "zod";
import { shopCheckoutCopy } from "../shared/shop-copy";
import {
  createShopRiskPayAdapter,
  type ShopRiskPayCheckout,
} from "./shop-riskpay";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "./db";
import {
  shopOrders,
  shopPayments,
  shopWalletBindings,
  shopEntitlements,
  shopDeliveryOutbox,
  verifiedPaymentClaims,
} from "../drizzle/schema";
import {
  SHOP_PAID_PRODUCTS,
  shopCreateSchema,
  isReleasedShopProduct,
  validShopAsset,
  type ReleasedShopProduct,
  type ShopLanguage,
  type ShopAsset,
} from "../shared/shop-contract";
import { orderSigningKey } from "./payments/order-signing";
import { configuredPaymentNetworks } from "./payments/direct-networks";
import { LatePaymentError } from "./payments/direct";
import { TronLatePaymentError } from "./payments/direct-tron";
import { storageGetSignedUrl } from "./storage";
import {
  prepareShopDirectIntent,
  readShopIntent,
  shopWalletChallenge,
  verifyShopWalletProof,
  shopNetwork,
  shopChainClaim,
  shopTransferViews,
  verifyShopTransfer,
  shopUnsignedTransaction,
  shopPaymentCandidates,
  type ShopTransferIntent,
} from "./shop-direct";

export class ShopError extends Error {
  constructor(
    readonly code: string,
    readonly status = 400
  ) {
    super(code);
    this.name = "ShopError";
  }
}
function fail(code: string, status = 400): never {
  throw new ShopError(code, status);
}
export const shopDigest = (value: string) =>
  createHash("sha256").update(value, "utf8").digest("hex");
const capability = (
  purpose: string,
  order: { id: string; requestKey: string }
) =>
  createHmac("sha256", orderSigningKey())
    .update(`${purpose}:${order.id}:${order.requestKey}`)
    .digest("base64url");
export const shopOrderToken = (order: { id: string; requestKey: string }) =>
  capability("shop-order-v1", order);
export const shopGrantToken = (order: { id: string; requestKey: string }) =>
  capability("shop-grant-v1", order);
export function shopOrderIdentity(row: any) {
  return shopDigest(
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
  );
}
function parseAssets(raw: string): ShopAsset[] {
  try {
    const assets = JSON.parse(raw);
    if (
      !Array.isArray(assets) ||
      !assets.length ||
      assets.length > 50 ||
      !assets.every(validShopAsset)
    )
      throw Error();
    return assets;
  } catch {
    return fail("SHOP_SNAPSHOT_INVALID", 409);
  }
}
const tokenHash = (token: string) => {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token))
    fail("SHOP_NOT_FOUND", 404);
  return shopDigest(token);
};
export type ShopDependencies = {
  database?: () => Promise<any>;
  catalog?: () => readonly ReleasedShopProduct[];
  enabled?: () => boolean;
  paymentAvailable?: () => boolean;
  prepareIntent?: typeof prepareShopDirectIntent;
  verifyTransfer?: typeof verifyShopTransfer;
  signedDownload?: typeof storageGetSignedUrl;
  now?: () => Date;
  riskpay?: ReturnType<typeof createShopRiskPayAdapter>;
};
/** Production defaults are closed. Tests inject fixtures; HTTP callers cannot supply a catalog. */
export function createShopService(dependencies: ShopDependencies = {}) {
  const database = dependencies.database ?? getDb,
    now = dependencies.now ?? (() => new Date());
  const enabled =
    dependencies.enabled ??
    (() => process.env.SHOP_CHECKOUT_ENABLED === "true");
  const paymentAvailable =
    dependencies.paymentAvailable ??
    (() =>
      process.env.CHECKOUT_ENABLED !== "false" &&
      process.env.PAYMENT_PROVIDER === "direct" &&
      (configuredPaymentNetworks().length > 0 ||
        !!process.env.DIRECT_TRON_API_URL?.startsWith("https://")));
  const catalog = dependencies.catalog ?? (() => SHOP_PAID_PRODUCTS);
  const prepare = dependencies.prepareIntent ?? prepareShopDirectIntent,
    verify = dependencies.verifyTransfer ?? verifyShopTransfer;
  const riskpay = dependencies.riskpay ?? createShopRiskPayAdapter();
  // New shop card sales need a separate explicit release decision. A trusted
  // server-side adapter injection keeps isolated fixtures independent of env.
  // Never apply this creation gate to existing order/receipt/grant processing.
  const cardCreationAvailable = () =>
    riskpay.available() &&
    (dependencies.riskpay !== undefined ||
      process.env.SHOP_CARD_ENABLED === "true");
  const signedDownload = dependencies.signedDownload ?? storageGetSignedUrl;
  const dbReady = async () => {
    const db = await database();
    if (!db) fail("SHOP_UNAVAILABLE", 503);
    return db;
  };
  const availableProducts = () =>
    enabled() && (paymentAvailable() || cardCreationAvailable())
      ? catalog().filter(isReleasedShopProduct)
      : [];
  function integrity(order: any, payment?: any) {
    if (
      !order ||
      order.identityHash !== shopOrderIdentity(order) ||
      order.currency !== "USD" ||
      !Number.isSafeInteger(order.priceCents) ||
      order.priceCents <= 0 ||
      (payment &&
        (payment.orderId !== order.id ||
          payment.identityHash !== order.identityHash ||
          !(
            (payment.provider === "direct" && payment.method === "crypto") ||
            (payment.provider === "riskpay" &&
              ["card", "apple_pay", "google_pay"].includes(payment.method))
          )))
    )
      fail("SHOP_SNAPSHOT_INVALID", 409);
    parseAssets(order.assetManifestJson);
  }
  async function context(token: string) {
    if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
    const db = await dbReady();
    const order = (
      await db
        .select()
        .from(shopOrders)
        .where(eq(shopOrders.orderTokenHash, tokenHash(token)))
        .limit(1)
    )[0];
    if (!order || order.expiresAt.getTime() <= now().getTime())
      fail("SHOP_NOT_FOUND", 404);
    const payment = (
      await db
        .select()
        .from(shopPayments)
        .where(eq(shopPayments.orderId, order.id))
        .limit(1)
    )[0];
    if (!payment) fail("SHOP_SNAPSHOT_INVALID", 409);
    integrity(order, payment);
    return { db, order, payment };
  }
  async function intentFor(
    order: any,
    payment: any
  ): Promise<ShopTransferIntent> {
    integrity(order, payment);
    if (payment.provider !== "direct") fail("SHOP_INVALID_METHOD", 409);
    let intent: ShopTransferIntent;
    try {
      intent = await readShopIntent(
        JSON.parse(payment.intentJson || "{}").token
      );
    } catch {
      return fail("SHOP_SNAPSHOT_INVALID", 409);
    }
    if (
      intent.orderId !== order.id ||
      intent.paymentId !== payment.id ||
      intent.id !== payment.intentId ||
      intent.identityHash !== order.identityHash ||
      intent.units !== (BigInt(order.priceCents) * BigInt(10000)).toString()
    )
      fail("SHOP_SNAPSHOT_INVALID", 409);
    return intent;
  }
  const response = (order: any) => {
    const token = shopOrderToken(order);
    return {
      orderId: order.id,
      orderToken: token,
      checkoutUrl: `/shop/pay/${token}`,
      statusUrl: `/shop/order/${token}`,
    };
  };

  function cardEnvelope(order: any, payment: any): any {
    integrity(order, payment);
    if (payment.provider !== "riskpay") fail("SHOP_INVALID_METHOD", 409);
    try {
      const value = JSON.parse(payment.intentJson || "{}").riskpay;
      const b = value?.binding;
      if (
        !b ||
        b.orderId !== order.id ||
        b.paymentId !== payment.id ||
        b.identityHash !== order.identityHash ||
        b.grossCents !== order.priceCents ||
        b.currency !== order.currency ||
        b.buyerEmail !== order.buyerEmail ||
        b.method !== payment.method ||
        (value.checkout && value.checkout.binding.bindingHash !== b.bindingHash)
      )
        fail("SHOP_SNAPSHOT_INVALID", 409);
      if (value.checkout) riskpay.validateCheckout(value.checkout);
      return value;
    } catch {
      return fail("SHOP_SNAPSHOT_INVALID", 409);
    }
  }
  const cardReviewHash = (order: any, payment: any, envelope: any) =>
    shopDigest(
      JSON.stringify([
        order.identityHash,
        payment.id,
        envelope.checkout?.checkoutHash,
        envelope.candidate,
        envelope.verified,
      ])
    );
  async function prepareCard(order: any, payment: any) {
    const db = await dbReady();
    const claim = await db.transaction(async (tx: any) => {
      const currentOrder = (
        await tx
          .select()
          .from(shopOrders)
          .where(eq(shopOrders.id, order.id))
          .for("update")
      )[0];
      const current = (
        await tx
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.id, payment.id))
          .for("update")
      )[0];
      integrity(currentOrder, current);
      if (["revoked", "refunded", "failed"].includes(currentOrder.state))
        fail("SHOP_ORDER_BLOCKED", 409);
      if (current.intentJson || current.state !== "preparing") return null;
      if (currentOrder.state !== "preparing") fail("SHOP_ORDER_BLOCKED", 409);
      const binding = riskpay.prepare({
        orderId: order.id,
        paymentId: current.id,
        identityHash: order.identityHash,
        grossCents: order.priceCents,
        currency: "USD",
        buyerEmail: order.buyerEmail,
        method: current.method,
      });
      await tx
        .update(shopPayments)
        .set({
          intentJson: JSON.stringify({
            riskpay: { binding, stage: "provisioning" },
          }),
        })
        .where(eq(shopPayments.id, current.id));
      return binding;
    });
    if (claim) {
      try {
        const checkout = await riskpay.createCheckout(claim);
        await db.transaction(async (tx: any) => {
          const currentOrder = (
            await tx
              .select()
              .from(shopOrders)
              .where(eq(shopOrders.id, order.id))
              .for("update")
          )[0];
          const current = (
            await tx
              .select()
              .from(shopPayments)
              .where(eq(shopPayments.id, payment.id))
              .for("update")
          )[0];
          const envelope = cardEnvelope(currentOrder, current);
          if (
            current.state !== "preparing" ||
            envelope.binding.bindingHash !== claim.bindingHash ||
            currentOrder.state !== "preparing"
          )
            fail("SHOP_ORDER_BLOCKED", 409);
          await tx
            .update(shopPayments)
            .set({
              intentJson: JSON.stringify({
                riskpay: { ...envelope, checkout, stage: "waiting" },
              }),
              state: "waiting",
              invoiceUrl: checkout.gatewayUrl,
            })
            .where(eq(shopPayments.id, payment.id));
          await tx
            .update(shopOrders)
            .set({ state: "waiting" })
            .where(eq(shopOrders.id, order.id));
        });
      } catch {
        // Provisioning is not idempotent upstream: ambiguous failures require review, never a new wallet on retry.
        await db
          .update(shopPayments)
          .set({ state: "failed" })
          .where(
            and(
              eq(shopPayments.id, payment.id),
              eq(shopPayments.state, "preparing")
            )
          );
        fail("SHOP_PAYMENT_UNAVAILABLE", 503);
      }
    }
    return response(order);
  }
  async function verifyCardCandidate(orderId: string, paymentId: string) {
    const db = await dbReady();
    const attempt = await db.transaction(async (tx: any) => {
      const order = (
        await tx
          .select()
          .from(shopOrders)
          .where(eq(shopOrders.id, orderId))
          .for("update")
      )[0];
      const payment = (
        await tx
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.id, paymentId))
          .for("update")
      )[0];
      const envelope = cardEnvelope(order, payment);
      if (
        !envelope.candidate ||
        !envelope.checkout ||
        envelope.verified ||
        !["waiting", "received_review"].includes(payment.state) ||
        ["revoked", "refunded", "failed"].includes(order.state)
      )
        return null;
      const count = Number(envelope.receiptCheck?.attempts || 0),
        lastAt = Number(envelope.receiptCheck?.lastAt || 0);
      // Persisted rate limit: at most 12 automatic attempts, spaced by >=60 seconds.
      // Exhausted candidates remain durable for an explicit owner recheck, never paid.
      if (count >= 12 || now().getTime() - lastAt < 60_000) return null;
      const receiptCheck = { attempts: count + 1, lastAt: now().getTime() };
      await tx
        .update(shopPayments)
        .set({
          intentJson: JSON.stringify({
            ...JSON.parse(payment.intentJson),
            riskpay: { ...envelope, receiptCheck },
          }),
        })
        .where(eq(shopPayments.id, payment.id));
      return {
        checkout: envelope.checkout as ShopRiskPayCheckout,
        candidate: envelope.candidate,
        receiptCheck,
      };
    });
    if (!attempt) return;
    let verified;
    try {
      verified = await riskpay.verifyReceipt(
        attempt.checkout,
        attempt.candidate
      );
    } catch {
      return;
    } // The authenticated candidate and durable attempt survive transient RPC failure.
    await db.transaction(async (tx: any) => {
      const order = (
        await tx
          .select()
          .from(shopOrders)
          .where(eq(shopOrders.id, orderId))
          .for("update")
      )[0];
      const payment = (
        await tx
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.id, paymentId))
          .for("update")
      )[0];
      const envelope = cardEnvelope(order, payment);
      if (
        !["waiting", "received_review"].includes(payment.state) ||
        ["revoked", "refunded", "failed"].includes(order.state)
      )
        return;
      if (
        envelope.checkout?.checkoutHash !== attempt.checkout.checkoutHash ||
        JSON.stringify(envelope.candidate) !== JSON.stringify(attempt.candidate)
      )
        fail("SHOP_CARD_CALLBACK_CONFLICT", 409);
      if (
        envelope.verified &&
        envelope.verified.receipt.claim !== verified.receipt.claim
      )
        fail("SHOP_CARD_CALLBACK_CONFLICT", 409);
      await tx
        .update(shopPayments)
        .set({
          intentJson: JSON.stringify({
            ...JSON.parse(payment.intentJson),
            riskpay: { ...envelope, verified },
          }),
          state: "received_review",
        })
        .where(eq(shopPayments.id, paymentId));
      await tx
        .update(shopOrders)
        .set({ state: "manual_review" })
        .where(eq(shopOrders.id, orderId));
    });
  }
  const accessReviewHash = (order: any, payment: any, grant: any) =>
    shopDigest(
      JSON.stringify([
        order.identityHash,
        order.state,
        payment.id,
        payment.state,
        payment.intentJson,
        grant?.state,
        grant?.expiresAt?.toISOString(),
        grant?.revokedAt?.toISOString(),
      ])
    );
  async function settle(
    orderId: string,
    paymentId: string,
    claim: string,
    review = false,
    acceptance?: { reviewHash: string; note: string; ownerId: string }
  ) {
    const db = await dbReady();
    return db.transaction(async (tx: any) => {
      const order = (
        await tx
          .select()
          .from(shopOrders)
          .where(eq(shopOrders.id, orderId))
          .for("update")
      )[0];
      const payment = (
        await tx
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.id, paymentId))
          .for("update")
      )[0];
      integrity(order, payment);
      if (
        ["revoked", "refunded", "failed"].includes(order.state) ||
        ["revoked", "refunded"].includes(payment.state)
      )
        fail("SHOP_ORDER_BLOCKED", 409);
      if (payment.provider === "riskpay") {
        const envelope = cardEnvelope(order, payment);
        if (
          !acceptance ||
          !envelope.verified ||
          acceptance.reviewHash !== cardReviewHash(order, payment, envelope) ||
          !["received_review", "paid"].includes(payment.state)
        )
          fail("SHOP_REVIEW_CHANGED", 409);
        if (envelope.verified.receipt.claim !== claim)
          fail("SHOP_REVIEW_CHANGED", 409);
        if (payment.state !== "paid") {
          envelope.acceptance = {
            ...acceptance,
            acceptedAt: now().toISOString(),
            grossCents: order.priceCents,
            merchantMicroUsdc: envelope.verified.receipt.merchantMicroUsdc,
            fiatGrossVerified: false,
          };
          await tx
            .update(shopPayments)
            .set({
              intentJson: JSON.stringify({
                ...JSON.parse(payment.intentJson || "{}"),
                riskpay: envelope,
              }),
            })
            .where(eq(shopPayments.id, payment.id));
        }
      } else if (acceptance) fail("SHOP_INVALID_METHOD", 409);
      // Same namespace and uniqueness as reading payments, never a shop-only claim prefix.
      if (!/^0x[0-9a-f]+:(?:0x)?[0-9a-f]{64}(?::0x[0-9a-f]+)?$/.test(claim))
        fail("SHOP_INVALID_TRANSACTION");
      await tx
        .insert(verifiedPaymentClaims)
        .values({ paymentId: claim, bookingId: null, shopOrderId: order.id })
        .onDuplicateKeyUpdate({ set: { paymentId: claim } });
      const owner = (
        await tx
          .select()
          .from(verifiedPaymentClaims)
          .where(eq(verifiedPaymentClaims.paymentId, claim))
          .limit(1)
      )[0];
      if (!owner || owner.bookingId !== null || owner.shopOrderId !== order.id)
        fail("SHOP_PAYMENT_ALREADY_CLAIMED", 409);
      if (payment.state === "paid") {
        if (payment.providerReference !== claim)
          fail("SHOP_PAYMENT_ALREADY_CLAIMED", 409);
        return { state: order.state, confirmed: order.state === "paid" };
      }
      if (
        review ||
        (!acceptance &&
          (order.state === "manual_review" ||
            payment.state === "manual_review"))
      ) {
        await tx
          .update(shopOrders)
          .set({ state: "manual_review" })
          .where(eq(shopOrders.id, order.id));
        await tx
          .update(shopPayments)
          .set({ state: "manual_review", providerReference: claim })
          .where(eq(shopPayments.id, payment.id));
        return { state: "manual_review", confirmed: false };
      }
      const terms = JSON.parse(order.termsSnapshotJson),
        expiresAt = new Date(
          now().getTime() + terms.legal.downloadHours * 3600_000
        );
      const grant = shopGrantToken(order);
      await tx
        .update(shopOrders)
        .set({ state: "paid", expiresAt })
        .where(eq(shopOrders.id, order.id));
      await tx
        .update(shopPayments)
        .set({ state: "paid", providerReference: claim })
        .where(eq(shopPayments.id, payment.id));
      await tx
        .insert(shopEntitlements)
        .values({
          orderId: order.id,
          tokenHash: shopDigest(grant),
          assetManifestJson: order.assetManifestJson,
          state: "active",
          expiresAt,
        })
        .onDuplicateKeyUpdate({ set: { orderId: order.id } });
      const payload = JSON.stringify({
        orderId: order.id,
        title: terms.title,
        sku: order.sku,
        edition: order.edition,
      });
      await tx
        .insert(shopDeliveryOutbox)
        .values({
          orderId: order.id,
          locale: order.locale,
          recipient: order.buyerEmail,
          payloadJson: payload,
          idempotencyKey: `shop-delivery:${order.id}:v1`,
          state: "pending",
        })
        .onDuplicateKeyUpdate({ set: { orderId: order.id } });
      return { state: "paid", confirmed: true };
    });
  }
  async function confirmContext(
    order: any,
    payment: any,
    networkInput: unknown,
    hash: string
  ) {
    const intent = await intentFor(order, payment),
      network = shopNetwork(intent, networkInput),
      db = await dbReady();
    const binding = (
      await db
        .select()
        .from(shopWalletBindings)
        .where(eq(shopWalletBindings.paymentId, payment.id))
        .limit(1)
    )[0];
    if (
      !binding ||
      binding.intentId !== intent.id ||
      binding.network !== network
    )
      fail("SHOP_WALLET_NOT_BOUND", 409);
    const claim = shopChainClaim(network, hash);
    try {
      if (!(await verify(intent, binding, network, hash)))
        return { state: order.state, confirmed: false };
    } catch (error) {
      if (
        error instanceof LatePaymentError ||
        error instanceof TronLatePaymentError
      )
        return settle(order.id, payment.id, claim, true);
      throw new ShopError("SHOP_PAYMENT_NOT_VERIFIED", 409);
    }
    return settle(order.id, payment.id, claim);
  }
  return {
    catalog(locale: ShopLanguage) {
      const products = availableProducts().map(product => ({
        sku: product.sku,
        edition: product.edition,
        format: product.format,
        contentLocale: product.contentLocale,
        priceCents: product.priceCents,
        currency: product.currency,
        ...product.copy[locale],
        termsVersion: product.termsVersion,
        privacyVersion: product.privacyVersion,
        legal: {
          ...product.legal,
          conditions: product.legal.conditions[locale],
        },
      }));
      return {
        products,
        capabilities: {
          crypto: enabled() && paymentAvailable(),
          card: enabled() && cardCreationAvailable(),
          apple_pay: enabled() && cardCreationAvailable(),
          google_pay: enabled() && cardCreationAvailable(),
          paypal: false,
        },
      };
    },
    async create(input: unknown) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const parsed = shopCreateSchema.safeParse(input);
      if (!parsed.success) fail("SHOP_INVALID_REQUEST");
      const value = parsed.data;
      if (
        value.method === "crypto"
          ? !paymentAvailable()
          : !cardCreationAvailable()
      )
        fail("SHOP_UNAVAILABLE", 404);
      if (value.method !== "crypto" && !value.consents.cardViaCryptoAccepted)
        fail("SHOP_CONSENT_REQUIRED");
      const product = availableProducts().find(
        item => item.sku === value.sku && item.edition === value.edition
      );
      if (!product) fail("SHOP_PRODUCT_UNAVAILABLE", 404);
      if (
        product.legal.marketPolicy &&
        (!shopMarketCountryAllowed(
          product.legal.marketPolicy,
          value.buyerCountry
        ) ||
          value.consents.marketDeclaration !== true)
      )
        fail("SHOP_MARKET_NOT_AVAILABLE", 403);
      if (product.priceCents !== value.expectedPriceCents)
        fail("SHOP_PRICE_CHANGED", 409);
      if (
        value.consents.termsVersion !== product.termsVersion ||
        value.consents.privacyVersion !== product.privacyVersion ||
        (product.legal.consentProfile === "early-digital-content" &&
          (!value.consents.immediateDelivery ||
            !value.consents.withdrawalAcknowledged))
      )
        fail("SHOP_CONSENT_REQUIRED");
      const db = await dbReady(),
        created = now(),
        id = randomUUID(),
        paymentId = randomUUID();
      const requestHash = shopDigest(JSON.stringify(value));
      const c = shopCheckoutCopy[value.locale];
      const market = product.legal.marketPolicy
        ? shopMarketSnapshot(
            product.legal.marketPolicy,
            value.buyerCountry,
            c.marketDeclaration,
            created.toISOString()
          )
        : undefined;
      const declarations = {
        ...(market ? { marketDeclaration: c.marketDeclaration } : {}),
        terms: c.terms,
        privacy: c.privacy,
        ...(product.legal.consentProfile === "early-digital-content"
          ? { immediateDelivery: c.early, withdrawalAcknowledged: c.withdrawal }
          : {}),
        ...(value.method !== "crypto" ? { cardViaCrypto: c.cardConsent } : {}),
      };
      const base = {
        id,
        requestKey: value.requestKey,
        sku: product.sku,
        edition: product.edition,
        format: product.format,
        locale: value.locale,
        contentLocale: product.contentLocale,
        buyerEmail: value.buyerEmail.toLowerCase(),
        priceCents: product.priceCents,
        currency: "USD",
        assetManifestJson: JSON.stringify(product.assets),
        termsSnapshotJson: JSON.stringify({
          legal: product.legal,
          title: product.copy[value.locale].title,
          termsVersion: product.termsVersion,
          privacyVersion: product.privacyVersion,
          consents: value.consents,
          declarations,
          acceptedAt: created.toISOString(),
          requestHash,
          ...(market
            ? { buyerCountry: value.buyerCountry, marketPolicy: market }
            : {}),
        }),
        orderTokenHash: "",
        state: "preparing",
        expiresAt: new Date(created.getTime() + 30 * 86400_000),
      };
      base.orderTokenHash = shopDigest(shopOrderToken(base));
      const row = { ...base, identityHash: shopOrderIdentity(base) };
      const order = await db.transaction(async (tx: any) => {
        await tx
          .insert(shopOrders)
          .values(row)
          .onDuplicateKeyUpdate({ set: { requestKey: value.requestKey } });
        const stored = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.requestKey, value.requestKey))
            .for("update")
        )[0];
        integrity(stored);
        if (JSON.parse(stored.termsSnapshotJson).requestHash !== requestHash)
          fail("SHOP_REQUEST_CONFLICT", 409);
        await tx
          .insert(shopPayments)
          .values({
            id: paymentId,
            orderId: stored.id,
            provider: value.method === "crypto" ? "direct" : "riskpay",
            method: value.method,
            identityHash: stored.identityHash,
            intentId: randomBytes(32).toString("hex"),
            state: "preparing",
            expiresAt: new Date(created.getTime() + 1800_000),
          })
          .onDuplicateKeyUpdate({ set: { orderId: stored.id } });
        return stored;
      });
      let payment = (
        await db
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.orderId, order.id))
          .limit(1)
      )[0];
      if (payment.provider === "riskpay") return prepareCard(order, payment);
      if (!payment.intentJson && payment.state === "preparing") {
        try {
          const prepared = await prepare({
            orderId: order.id,
            paymentId: payment.id,
            identityHash: order.identityHash,
            intentId: payment.intentId,
            priceCents: order.priceCents,
            now: created.getTime(),
          });
          await db.transaction(async (tx: any) => {
            await tx
              .select()
              .from(shopOrders)
              .where(eq(shopOrders.id, order.id))
              .for("update");
            await tx
              .update(shopPayments)
              .set({
                intentJson: JSON.stringify({ token: prepared.token }),
                state: "waiting",
                expiresAt: new Date(prepared.intent.deadline * 1000),
              })
              .where(
                and(
                  eq(shopPayments.id, payment.id),
                  isNull(shopPayments.intentJson),
                  eq(shopPayments.state, "preparing")
                )
              );
            await tx
              .update(shopOrders)
              .set({ state: "waiting" })
              .where(
                and(
                  eq(shopOrders.id, order.id),
                  eq(shopOrders.state, "preparing")
                )
              );
          });
        } catch {
          fail("SHOP_PAYMENT_UNAVAILABLE", 503);
        }
      }
      payment = (
        await db
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.orderId, order.id))
          .limit(1)
      )[0];
      if (!payment.intentJson) fail("SHOP_PAYMENT_UNAVAILABLE", 503);
      return response(order);
    },
    async status(token: string) {
      const { db, order, payment } = await context(token),
        terms = JSON.parse(order.termsSnapshotJson);
      const binding = (
        await db
          .select()
          .from(shopWalletBindings)
          .where(eq(shopWalletBindings.paymentId, payment.id))
          .limit(1)
      )[0];
      const intent =
        payment.provider === "direct" &&
        payment.intentJson &&
        ["preparing", "waiting", "expired"].includes(payment.state)
          ? await intentFor(order, payment)
          : null;
      const grant = (
        await db
          .select()
          .from(shopEntitlements)
          .where(eq(shopEntitlements.orderId, order.id))
          .limit(1)
      )[0];
      const active =
        order.state === "paid" &&
        payment.state === "paid" &&
        grant?.state === "active" &&
        grant.expiresAt.getTime() > now().getTime() &&
        grant.assetManifestJson === order.assetManifestJson;
      return {
        orderId: order.id,
        locale: order.locale,
        sku: order.sku,
        edition: order.edition,
        title: terms.title,
        format: order.format,
        contentLocale: order.contentLocale,
        buyerCountry: terms.buyerCountry ?? null,
        priceCents: order.priceCents,
        currency: order.currency,
        state: order.state,
        expiresAt: (order.state === "paid"
          ? order.expiresAt
          : payment.expiresAt
        ).toISOString(),
        legal: {
          ...terms.legal,
          conditions: terms.legal.conditions[order.locale],
        },
        payment: {
          provider: payment.provider,
          method: payment.method,
          state: payment.state,
          gatewayUrl:
            payment.provider === "riskpay" &&
            payment.state === "waiting" &&
            payment.expiresAt.getTime() > now().getTime()
              ? (cardEnvelope(order, payment).checkout?.gatewayUrl ?? null)
              : null,
          intent,
          transfers: intent ? shopTransferViews(intent) : [],
        },
        binding: binding
          ? { network: binding.network, payer: binding.payer }
          : null,
        files: active
          ? parseAssets(order.assetManifestJson).map(asset => ({
              id: asset.id,
              filename: asset.filename,
              mime: asset.mime,
              bytes: asset.bytes,
              downloadUrl: `/api/shop/download/${shopGrantToken(order)}/${asset.id}`,
            }))
          : [],
      };
    },
    async challenge(token: string, network: unknown, payer: string) {
      const { order, payment } = await context(token);
      if (!["waiting", "preparing"].includes(order.state))
        fail("SHOP_ORDER_BLOCKED", 409);
      return shopWalletChallenge(
        await intentFor(order, payment),
        network,
        payer,
        new URL(process.env.PUBLIC_BASE_URL || "https://karmalifedesign.com")
          .origin
      );
    },
    async bind(token: string, challengeToken: string, signature: string) {
      const { db, order, payment } = await context(token);
      if (order.state !== "waiting") fail("SHOP_ORDER_BLOCKED", 409);
      const intent = await intentFor(order, payment),
        proof = await verifyShopWalletProof(intent, challengeToken, signature);
      await db
        .insert(shopWalletBindings)
        .values({ paymentId: payment.id, intentId: intent.id, ...proof })
        .onDuplicateKeyUpdate({ set: { paymentId: payment.id } });
      const stored = (
        await db
          .select()
          .from(shopWalletBindings)
          .where(eq(shopWalletBindings.paymentId, payment.id))
          .limit(1)
      )[0];
      if (
        stored?.intentId !== intent.id ||
        stored?.network !== proof.network ||
        stored?.payer !== proof.payer
      )
        fail("SHOP_WALLET_NOT_BOUND", 409);
      return proof;
    },
    async transaction(token: string, network?: unknown) {
      const { db, order, payment } = await context(token);
      if (order.state !== "waiting") fail("SHOP_ORDER_BLOCKED", 409);
      const binding = (
        await db
          .select()
          .from(shopWalletBindings)
          .where(eq(shopWalletBindings.paymentId, payment.id))
          .limit(1)
      )[0];
      const intent = await intentFor(order, payment);
      if (
        !binding ||
        binding.intentId !== intent.id ||
        (network !== undefined && network !== binding.network)
      )
        fail("SHOP_WALLET_NOT_BOUND", 409);
      return shopUnsignedTransaction(intent, binding);
    },
    async confirm(token: string, network: unknown, hash: string) {
      const { order, payment } = await context(token);
      return confirmContext(order, payment, network, hash);
    },
    async download(token: string, assetId: string) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const db = await dbReady();
      return db.transaction(async (tx: any) => {
        const grantLookup = (
          await tx
            .select()
            .from(shopEntitlements)
            .where(eq(shopEntitlements.tokenHash, tokenHash(token)))
            .limit(1)
        )[0];
        if (!grantLookup) fail("SHOP_NOT_FOUND", 404);
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, grantLookup.orderId))
            .for("update")
        )[0];
        if (!order) fail("SHOP_NOT_FOUND", 404);
        const payment = (
          await tx
            .select()
            .from(shopPayments)
            .where(eq(shopPayments.orderId, order.id))
            .limit(1)
        )[0];
        integrity(order, payment);
        const grant = (
          await tx
            .select()
            .from(shopEntitlements)
            .where(eq(shopEntitlements.orderId, order.id))
            .for("update")
        )[0];
        if (
          order.state !== "paid" ||
          payment.state !== "paid" ||
          !grant ||
          grant.tokenHash !== tokenHash(token) ||
          grant.state !== "active" ||
          grant.expiresAt.getTime() <= now().getTime() ||
          grant.assetManifestJson !== order.assetManifestJson
        )
          fail("SHOP_DOWNLOAD_UNAVAILABLE", 410);
        const asset = parseAssets(order.assetManifestJson).find(
          item => item.id === assetId
        );
        if (!asset) fail("SHOP_NOT_FOUND", 404);
        return {
          url: await signedDownload(asset.storageKey, asset.filename),
          mime: asset.mime,
        };
      });
    },
    async cardCallback(raw: unknown) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const query = z
        .object({ order: z.string().uuid(), payment: z.string().uuid() })
        .passthrough()
        .parse(raw);
      const db = await dbReady();
      await db.transaction(async (tx: any) => {
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, query.order))
            .for("update")
        )[0];
        const payment = (
          await tx
            .select()
            .from(shopPayments)
            .where(eq(shopPayments.id, query.payment))
            .for("update")
        )[0];
        const envelope = cardEnvelope(order, payment);
        if (!envelope.checkout) fail("SHOP_CARD_CALLBACK_REJECTED", 400);
        const candidate = riskpay.parseCallback(envelope.checkout, raw);
        if (
          !["waiting", "received_review", "paid"].includes(payment.state) ||
          ["revoked", "refunded", "failed"].includes(order.state)
        )
          fail("SHOP_ORDER_BLOCKED", 409);
        // Authenticate and durably reserve one candidate BEFORE any fallible network verification.
        if (
          envelope.candidate &&
          shopDigest(JSON.stringify(envelope.candidate)) !==
            shopDigest(JSON.stringify(candidate))
        )
          fail("SHOP_CARD_CALLBACK_CONFLICT", 409);
        if (!envelope.candidate)
          await tx
            .update(shopPayments)
            .set({
              intentJson: JSON.stringify({
                ...JSON.parse(payment.intentJson),
                riskpay: { ...envelope, candidate },
              }),
            })
            .where(eq(shopPayments.id, payment.id));
      });
      await verifyCardCandidate(query.order, query.payment);
      return { accepted: true, confirmed: false };
    },
    async ownerReviews() {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const db = await dbReady();
      const payments = await db
        .select()
        .from(shopPayments)
        .where(
          and(
            eq(shopPayments.provider, "riskpay"),
            eq(shopPayments.state, "received_review")
          )
        )
        .orderBy(asc(shopPayments.updatedAt))
        .limit(100);
      const orders = [];
      for (const payment of payments) {
        const order = (
          await db
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, payment.orderId))
            .limit(1)
        )[0];
        const envelope = cardEnvelope(order, payment),
          terms = JSON.parse(order.termsSnapshotJson);
        if (!envelope.verified || !envelope.candidate) continue;
        orders.push({
          orderId: order.id,
          locale: order.locale,
          sku: order.sku,
          edition: order.edition,
          title: terms.title,
          priceCents: order.priceCents,
          currency: order.currency,
          method: payment.method,
          state: payment.state,
          reviewHash: cardReviewHash(order, payment, envelope),
          receipt: envelope.verified.receipt,
          buyerEmail: order.buyerEmail,
          legal: {
            ...terms.legal,
            conditions: terms.legal.conditions[order.locale],
          },
          assets: parseAssets(order.assetManifestJson).map(
            ({ filename, mime, bytes }) => ({ filename, mime, bytes })
          ),
          fiatGrossVerified: false,
        });
      }
      return { orders };
    },
    async acceptCard(orderId: string, input: unknown, ownerId: string) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const value = z
        .object({
          typedOrderId: z.string().uuid(),
          reviewHash: z.string().regex(/^[a-f0-9]{64}$/),
          checked: z.literal(true),
          note: z.string().trim().min(10).max(1000),
        })
        .strict()
        .parse(input);
      if (
        value.typedOrderId !== orderId ||
        typeof ownerId !== "string" ||
        !ownerId.length
      )
        fail("SHOP_REVIEW_CHANGED", 409);
      const db = await dbReady();
      const order = (
        await db
          .select()
          .from(shopOrders)
          .where(eq(shopOrders.id, orderId))
          .limit(1)
      )[0];
      const payment = (
        await db
          .select()
          .from(shopPayments)
          .where(eq(shopPayments.orderId, orderId))
          .limit(1)
      )[0];
      const envelope = cardEnvelope(order, payment);
      if (
        !envelope.checkout ||
        !envelope.candidate ||
        !envelope.verified ||
        value.reviewHash !== cardReviewHash(order, payment, envelope)
      )
        fail("SHOP_REVIEW_CHANGED", 409);
      const fresh = await riskpay.verifyReceipt(
        envelope.checkout,
        envelope.candidate
      );
      if (JSON.stringify(fresh) !== JSON.stringify(envelope.verified))
        fail("SHOP_REVIEW_CHANGED", 409);
      return settle(order.id, payment.id, fresh.receipt.claim, false, {
        reviewHash: value.reviewHash,
        note: value.note,
        ownerId,
      });
    },
    async ownerOrder(orderId: string) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      z.string().uuid().parse(orderId);
      const db = await dbReady();
      return db.transaction(async (tx: any) => {
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, orderId))
            .for("update")
        )[0];
        if (!order) fail("SHOP_NOT_FOUND", 404);
        const payment = (
          await tx
            .select()
            .from(shopPayments)
            .where(eq(shopPayments.orderId, orderId))
            .limit(1)
        )[0];
        if (!payment) fail("SHOP_SNAPSHOT_INVALID", 409);
        integrity(order, payment);
        const grant = (
          await tx
            .select()
            .from(shopEntitlements)
            .where(eq(shopEntitlements.orderId, orderId))
            .limit(1)
        )[0];
        const terms = JSON.parse(order.termsSnapshotJson),
          privateIntent = JSON.parse(payment.intentJson || "{}");
        const envelope =
          payment.provider === "riskpay" && payment.intentJson
            ? cardEnvelope(order, payment)
            : null;
        return {
          orderId,
          locale: order.locale,
          sku: order.sku,
          edition: order.edition,
          title: terms.title,
          priceCents: order.priceCents,
          currency: order.currency,
          method: payment.method,
          state: order.state,
          buyerEmail: order.buyerEmail,
          reviewHash: accessReviewHash(order, payment, grant),
          legal: {
            ...terms.legal,
            conditions: terms.legal.conditions[order.locale],
          },
          assets: parseAssets(order.assetManifestJson).map(
            ({ filename, mime, bytes }) => ({ filename, mime, bytes })
          ),
          access: {
            state: grant?.state || "none",
            expiresAt: grant?.expiresAt?.toISOString() || null,
          },
          accessRevocations: privateIntent.accessRevocations || [],
          receiptVerification: {
            pending: !!envelope?.candidate && !envelope?.verified,
            attempts: Number(envelope?.receiptCheck?.attempts || 0),
            verified: !!envelope?.verified,
          },
        };
      });
    },
    async ownerRevoke(orderId: string, input: unknown, ownerId: string) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const value = z
        .object({
          typedOrderId: z.string().uuid(),
          reviewHash: z.string().regex(/^[a-f0-9]{64}$/),
          checked: z.literal(true),
          note: z.string().trim().min(10).max(1000),
        })
        .strict()
        .parse(input);
      if (value.typedOrderId !== orderId || !ownerId?.length)
        fail("SHOP_REVIEW_CHANGED", 409);
      const db = await dbReady();
      return db.transaction(async (tx: any) => {
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, orderId))
            .for("update")
        )[0];
        const payment = (
          await tx
            .select()
            .from(shopPayments)
            .where(eq(shopPayments.orderId, orderId))
            .for("update")
        )[0];
        integrity(order, payment);
        const grant = (
          await tx
            .select()
            .from(shopEntitlements)
            .where(eq(shopEntitlements.orderId, orderId))
            .for("update")
        )[0];
        if (value.reviewHash !== accessReviewHash(order, payment, grant))
          fail("SHOP_REVIEW_CHANGED", 409);
        if (
          order.state !== "paid" ||
          payment.state !== "paid" ||
          grant?.state !== "active"
        )
          fail("SHOP_ORDER_BLOCKED", 409);
        const privateIntent = JSON.parse(payment.intentJson || "{}");
        const audit = {
          actorId: ownerId,
          note: value.note,
          at: now().toISOString(),
          action: "access-revoked",
          moneyReturned: false,
        };
        await tx
          .update(shopOrders)
          .set({ state: "revoked" })
          .where(eq(shopOrders.id, orderId));
        await tx
          .update(shopPayments)
          .set({
            state: "revoked",
            intentJson: JSON.stringify({
              ...privateIntent,
              accessRevocations: [
                ...(privateIntent.accessRevocations || []),
                audit,
              ],
            }),
          })
          .where(eq(shopPayments.id, payment.id));
        await tx
          .update(shopEntitlements)
          .set({ state: "revoked", revokedAt: now() })
          .where(eq(shopEntitlements.orderId, orderId));
        await tx
          .update(shopDeliveryOutbox)
          .set({ state: "cancelled" })
          .where(
            and(
              eq(shopDeliveryOutbox.orderId, orderId),
              inArray(shopDeliveryOutbox.state, [
                "pending",
                "sending",
                "failed",
              ])
            )
          );
        return { orderId, state: "revoked", moneyReturned: false };
      });
    },
    async ownerRecheckCard(orderId: string, input: unknown, ownerId: string) {
      if (!enabled()) fail("SHOP_UNAVAILABLE", 404);
      const value = z
        .object({
          typedOrderId: z.string().uuid(),
          reviewHash: z.string().regex(/^[a-f0-9]{64}$/),
          checked: z.literal(true),
          note: z.string().trim().min(10).max(1000),
        })
        .strict()
        .parse(input);
      if (value.typedOrderId !== orderId || !ownerId?.length)
        fail("SHOP_REVIEW_CHANGED", 409);
      const db = await dbReady();
      const paymentId = await db.transaction(async (tx: any) => {
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, orderId))
            .for("update")
        )[0];
        const payment = (
          await tx
            .select()
            .from(shopPayments)
            .where(eq(shopPayments.orderId, orderId))
            .for("update")
        )[0];
        const envelope = cardEnvelope(order, payment);
        const grant = (
          await tx
            .select()
            .from(shopEntitlements)
            .where(eq(shopEntitlements.orderId, orderId))
            .limit(1)
        )[0];
        if (value.reviewHash !== accessReviewHash(order, payment, grant))
          fail("SHOP_REVIEW_CHANGED", 409);
        if (
          !envelope.candidate ||
          envelope.verified ||
          payment.state !== "waiting" ||
          !["waiting", "expired"].includes(order.state)
        )
          fail("SHOP_ORDER_BLOCKED", 409);
        const privateIntent = JSON.parse(payment.intentJson);
        const requests = privateIntent.receiptRechecks || [];
        if (requests.length >= 100) fail("SHOP_ORDER_BLOCKED", 409);
        await tx
          .update(shopPayments)
          .set({
            intentJson: JSON.stringify({
              ...privateIntent,
              riskpay: {
                ...envelope,
                receiptCheck: { attempts: 0, lastAt: 0 },
              },
              receiptRechecks: [
                ...requests,
                { actorId: ownerId, note: value.note, at: now().toISOString() },
              ],
            }),
          })
          .where(eq(shopPayments.id, payment.id));
        return payment.id;
      });
      await verifyCardCandidate(orderId, paymentId);
      return { accepted: true, confirmed: false };
    },
    async revoke(orderId: string, state: "refunded" | "revoked") {
      const db = await dbReady();
      return db.transaction(async (tx: any) => {
        const order = (
          await tx
            .select()
            .from(shopOrders)
            .where(eq(shopOrders.id, orderId))
            .for("update")
        )[0];
        if (!order) fail("SHOP_NOT_FOUND", 404);
        await tx
          .update(shopOrders)
          .set({ state })
          .where(eq(shopOrders.id, orderId));
        await tx
          .update(shopPayments)
          .set({ state })
          .where(eq(shopPayments.orderId, orderId));
        await tx
          .update(shopEntitlements)
          .set({ state: "revoked", revokedAt: now() })
          .where(eq(shopEntitlements.orderId, orderId));
        await tx
          .update(shopDeliveryOutbox)
          .set({ state: "cancelled" })
          .where(
            and(
              eq(shopDeliveryOutbox.orderId, orderId),
              inArray(shopDeliveryOutbox.state, [
                "pending",
                "sending",
                "failed",
              ])
            )
          );
      });
    },
    async reconcile() {
      if (!enabled()) return;
      const db = await dbReady();
      const rows = await db
        .select()
        .from(shopOrders)
        .where(inArray(shopOrders.state, ["waiting", "expired"]))
        .orderBy(asc(shopOrders.updatedAt))
        .limit(20);
      for (const order of rows) {
        try {
          const payment = (
            await db
              .select()
              .from(shopPayments)
              .where(eq(shopPayments.orderId, order.id))
              .limit(1)
          )[0];
          if (!payment?.intentJson) continue;
          if (payment.provider === "riskpay") {
            await verifyCardCandidate(order.id, payment.id);
            continue;
          }
          if (payment.provider !== "direct") continue;
          const binding = (
            await db
              .select()
              .from(shopWalletBindings)
              .where(eq(shopWalletBindings.paymentId, payment.id))
              .limit(1)
          )[0];
          if (!binding) continue;
          const intent = await intentFor(order, payment);
          for (const hash of await shopPaymentCandidates(intent, binding)) {
            const result = await confirmContext(
              order,
              payment,
              binding.network,
              hash
            );
            if (result.confirmed || result.state === "manual_review") break;
          }
        } catch {
          /* Retry without logging private tokens, user details or provider bodies. */
        } finally {
          await db
            .update(shopOrders)
            .set({ updatedAt: now() })
            .where(eq(shopOrders.id, order.id));
        }
      }
    },
  };
}
export type ShopService = ReturnType<typeof createShopService>;
