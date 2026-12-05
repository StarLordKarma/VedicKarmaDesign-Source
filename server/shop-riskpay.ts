/** Generic shop adapter for the existing owner-reviewed RiskPay rail.
 * Private protocol snapshots only: no route, database, paid state or fulfillment.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  createRiskPayApi,
  riskPayHostedUrl,
  FIAT_PAYMENT_METHODS,
  type RiskPayWallet,
} from "./payments/riskpay-api";
import {
  riskPayManualEnabled,
  verifyRiskPayManualReceipt,
} from "./payments/riskpay-manual-policy";
import { riskPayPolygonRpc, type PolygonRpc } from "./payments/riskpay-chain";
import { riskPayCallbackSchema } from "./payments/riskpay-settlement";

const address = z.string().regex(/^0x(?!0{40}$)[a-f0-9]{40}$/i);
const digest = (value: string) =>
  createHash("sha256").update(value, "utf8").digest("hex");
const bindingSchema = z
  .object({
    version: z.literal(1),
    orderId: z.string().uuid(),
    paymentId: z.string().uuid(),
    identityHash: z.string().regex(/^[a-f0-9]{64}$/),
    grossCents: z.number().int().positive().max(100_000_000),
    currency: z.literal("USD"),
    buyerEmail: z.string().email().max(320),
    method: z.enum(FIAT_PAYMENT_METHODS),
    merchantWallet: address,
    callbackUrl: z.string().url().max(4096),
    callbackHash: z.string().regex(/^[a-f0-9]{64}$/),
    createdAt: z.number().int().positive(),
    bindingHash: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();
export type ShopRiskPayBinding = Readonly<z.infer<typeof bindingSchema>>;
export type ShopRiskPayCheckout = Readonly<{
  binding: ShopRiskPayBinding;
  wallet: Readonly<RiskPayWallet>;
  gatewayUrl: string;
  checkoutHash: string;
}>;
export type ShopRiskPayCandidate = z.infer<typeof riskPayCallbackSchema>;
export type ShopRiskPayReceipt = Awaited<
  ReturnType<typeof verifyRiskPayManualReceipt>
>;
export type ShopRiskPayInput = Readonly<{
  orderId: string;
  paymentId: string;
  identityHash: string;
  grossCents: number;
  currency: "USD";
  buyerEmail: string;
  method: (typeof FIAT_PAYMENT_METHODS)[number];
}>;
export class ShopRiskPayError extends Error {
  constructor(
    readonly code:
      | "SHOP_CARD_UNAVAILABLE"
      | "SHOP_CARD_INVALID_SNAPSHOT"
      | "SHOP_CARD_INVALID_INPUT"
      | "SHOP_CARD_GATEWAY_UNAVAILABLE"
      | "SHOP_CARD_CALLBACK_REJECTED"
      | "SHOP_CARD_RECEIPT_UNVERIFIED"
  ) {
    super(code);
    this.name = "ShopRiskPayError";
  }
}
function fail(code: ShopRiskPayError["code"]): never {
  throw new ShopRiskPayError(code);
}
const bindingHash = (value: Omit<ShopRiskPayBinding, "bindingHash">) =>
  digest(
    JSON.stringify([
      value.version,
      value.orderId,
      value.paymentId,
      value.identityHash,
      value.grossCents,
      value.currency,
      value.buyerEmail,
      value.method,
      value.merchantWallet,
      value.callbackUrl,
      value.callbackHash,
      value.createdAt,
    ])
  );
const checkoutHash = (
  binding: ShopRiskPayBinding,
  wallet: RiskPayWallet,
  gateway: string
) =>
  digest(
    JSON.stringify([
      binding.bindingHash,
      wallet.encryptedAddress,
      wallet.assignedAddress,
      wallet.ipnToken,
      gateway,
    ])
  );
const secretMatches = (plain: unknown, hash: string): boolean =>
  typeof plain === "string" &&
  /^[a-f0-9]{64}$/.test(plain) &&
  /^[a-f0-9]{64}$/.test(hash) &&
  timingSafeEqual(Buffer.from(digest(plain), "hex"), Buffer.from(hash, "hex"));

export function createShopRiskPayAdapter(
  options: {
    mode?: "live" | "fixture";
    env?: NodeJS.ProcessEnv;
    fetcher?: typeof fetch;
    rpc?: PolygonRpc;
    now?: () => number;
  } = {}
) {
  const mode = options.mode ?? "live",
    env = Object.freeze({ ...(options.env ?? process.env) });
  if (
    !["live", "fixture"].includes(mode) ||
    (mode === "fixture" && (!options.fetcher || !options.rpc))
  )
    fail("SHOP_CARD_UNAVAILABLE");
  const available = () =>
    env.CHECKOUT_ENABLED !== "false" &&
    (mode === "fixture" || riskPayManualEnabled(env));
  const requireAvailable = () => {
    if (!available()) fail("SHOP_CARD_UNAVAILABLE");
  };
  const api = createRiskPayApi({
    mode,
    env,
    ...(options.fetcher ? { fetcher: options.fetcher } : {}),
  });
  function validateBinding(input: ShopRiskPayBinding): ShopRiskPayBinding {
    try {
      const value = bindingSchema.parse(input);
      if (bindingHash(value) !== value.bindingHash)
        fail("SHOP_CARD_INVALID_SNAPSHOT");
      const callback = new URL(value.callbackUrl),
        expected = new URL(env.PUBLIC_BASE_URL || "");
      if (
        callback.origin !== expected.origin ||
        callback.protocol !== "https:" ||
        callback.username ||
        callback.password ||
        callback.hash ||
        callback.pathname !== "/api/shop/riskpay/callback" ||
        callback.searchParams.getAll("order").length !== 1 ||
        callback.searchParams.get("order") !== value.orderId ||
        callback.searchParams.getAll("payment").length !== 1 ||
        callback.searchParams.get("payment") !== value.paymentId ||
        callback.searchParams.getAll("token").length !== 1 ||
        !secretMatches(
          callback.searchParams.get("token"),
          value.callbackHash
        ) ||
        Array.from(callback.searchParams.keys()).some(
          key => !["order", "payment", "token"].includes(key)
        ) ||
        value.merchantWallet !==
          (env.RISKPAY_MERCHANT_WALLET || "").toLowerCase()
      )
        fail("SHOP_CARD_INVALID_SNAPSHOT");
      return Object.freeze(value);
    } catch {
      return fail("SHOP_CARD_INVALID_SNAPSHOT");
    }
  }
  function validateCheckout(input: ShopRiskPayCheckout): ShopRiskPayCheckout {
    try {
      const binding = validateBinding(input.binding),
        wallet = input.wallet;
      if (
        !wallet ||
        !address.safeParse(wallet.assignedAddress).success ||
        wallet.assignedAddress !== wallet.assignedAddress.toLowerCase() ||
        wallet.assignedAddress === binding.merchantWallet ||
        ![wallet.encryptedAddress, wallet.ipnToken].every(
          value =>
            typeof value === "string" &&
            value.length >= 8 &&
            value.length <= 4096 &&
            !/[\r\n\x00]/.test(value)
        ) ||
        input.gatewayUrl !==
          riskPayHostedUrl({
            wallet,
            email: binding.buyerEmail,
            grossCents: binding.grossCents,
            currency: binding.currency,
            method: binding.method,
          }) ||
        input.checkoutHash !== checkoutHash(binding, wallet, input.gatewayUrl)
      )
        fail("SHOP_CARD_INVALID_SNAPSHOT");
      return Object.freeze({
        binding,
        wallet: Object.freeze({ ...wallet }),
        gatewayUrl: input.gatewayUrl,
        checkoutHash: input.checkoutHash,
      });
    } catch {
      return fail("SHOP_CARD_INVALID_SNAPSHOT");
    }
  }
  return Object.freeze({
    available,
    /** Offline integrity check for a stored private snapshot; never a public DTO. */
    validateCheckout,
    /** Persist this private binding before calling createCheckout. Never return it to a buyer. */
    prepare(input: ShopRiskPayInput): ShopRiskPayBinding {
      requireAvailable();
      try {
        const callback = new URL(
          "/api/shop/riskpay/callback",
          env.PUBLIC_BASE_URL || ""
        );
        const secret = randomBytes(32).toString("hex");
        callback.searchParams.set("order", input.orderId);
        callback.searchParams.set("payment", input.paymentId);
        callback.searchParams.set("token", secret);
        const value = {
          ...input,
          version: 1 as const,
          buyerEmail: input.buyerEmail.trim().toLowerCase(),
          merchantWallet: (env.RISKPAY_MERCHANT_WALLET || "").toLowerCase(),
          callbackUrl: callback.href,
          callbackHash: digest(secret),
          createdAt: (options.now ?? Date.now)(),
        };
        return validateBinding({ ...value, bindingHash: bindingHash(value) });
      } catch {
        return fail("SHOP_CARD_INVALID_INPUT");
      }
    },
    async createCheckout(
      input: ShopRiskPayBinding
    ): Promise<ShopRiskPayCheckout> {
      requireAvailable();
      const binding = validateBinding(input);
      try {
        const wallet = await api.createWallet({
          merchantWallet: binding.merchantWallet,
          callbackUrl: binding.callbackUrl,
        });
        const gatewayUrl = riskPayHostedUrl({
          wallet,
          email: binding.buyerEmail,
          grossCents: binding.grossCents,
          currency: binding.currency,
          method: binding.method,
        });
        return validateCheckout({
          binding,
          wallet,
          gatewayUrl,
          checkoutHash: checkoutHash(binding, wallet, gatewayUrl),
        });
      } catch {
        return fail("SHOP_CARD_GATEWAY_UNAVAILABLE");
      }
    },
    parseCallback(
      input: ShopRiskPayCheckout,
      raw: unknown
    ): ShopRiskPayCandidate {
      requireAvailable();
      try {
        const checkout = validateCheckout(input);
        const query = z
          .object({
            order: z.string().uuid(),
            payment: z.string().uuid(),
            token: z.string(),
          })
          .passthrough()
          .parse(raw);
        if (
          query.order !== checkout.binding.orderId ||
          query.payment !== checkout.binding.paymentId ||
          !secretMatches(query.token, checkout.binding.callbackHash)
        )
          fail("SHOP_CARD_CALLBACK_REJECTED");
        const candidate = riskPayCallbackSchema.parse(raw);
        if (
          candidate.address_in.toLowerCase() !== checkout.wallet.assignedAddress
        )
          fail("SHOP_CARD_CALLBACK_REJECTED");
        return Object.freeze({
          ...candidate,
          address_in: candidate.address_in.toLowerCase(),
          txid_in: candidate.txid_in.toLowerCase(),
          txid_out: candidate.txid_out.toLowerCase(),
        });
      } catch {
        return fail("SHOP_CARD_CALLBACK_REJECTED");
      }
    },
    /** Receipt facts only. Net USDC is not proof of the customer's fiat gross debit. */
    async verifyReceipt(
      input: ShopRiskPayCheckout,
      raw: unknown
    ): Promise<
      Readonly<{
        receipt: ShopRiskPayReceipt;
        requiresOwnerAcceptance: true;
        fiatGrossVerified: false;
      }>
    > {
      requireAvailable();
      const checkout = validateCheckout(input);
      try {
        const candidate = riskPayCallbackSchema.parse(raw);
        const rpc =
          options.rpc ?? riskPayPolygonRpc(env.RISKPAY_POLYGON_RPC_URL!);
        const receipt = await verifyRiskPayManualReceipt({
          rpc,
          callback: candidate,
          assignedAddress: checkout.wallet.assignedAddress,
          merchantAddress: checkout.binding.merchantWallet,
          createdAt: checkout.binding.createdAt,
        });
        return Object.freeze({
          receipt: Object.freeze(receipt),
          requiresOwnerAcceptance: true,
          fiatGrossVerified: false,
        });
      } catch {
        return fail("SHOP_CARD_RECEIPT_UNVERIFIED");
      }
    },
  });
}
