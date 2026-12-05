import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { verifyMessage } from "ethers";
import { Trx } from "tronweb";
import { z } from "zod";
import { orderSigningKey } from "./payments/order-signing";
import {
  rpc,
  verifyTransfer,
  selectIntentNetwork,
  transferData,
  TRANSFER_TOPIC,
  type TransferIntent,
} from "./payments/direct";
import {
  prepareTronIntent,
  tronAddressHex,
  verifyTronTransfer,
  tronTransferData,
  tronPaymentCandidates,
  buildTronPayment,
} from "./payments/direct-tron";
import { configuredPaymentNetworks } from "./payments/direct-networks";
import {
  PAYMENT_NETWORKS,
  type CheckoutNetworkId,
  type PaymentNetworkId,
} from "../shared/payment-networks";
import { TRON_PAYMENT } from "../shared/tron-payment";
import { DEFAULT_DIRECT_WALLET } from "../shared/direct-wallet";

const hexAddress = z.string().regex(/^0x(?!0{40}$)[a-f0-9]{40}$/i);
const intentSchema = z
  .object({
    purpose: z.literal("shop-payment-v1"),
    orderId: z.string().uuid(),
    paymentId: z.string().uuid(),
    identityHash: z.string().regex(/^[a-f0-9]{64}$/),
    id: z.string().regex(/^[a-f0-9]{64}$/),
    recipient: hexAddress,
    units: z.string().regex(/^[1-9]\d{0,30}$/),
    amount: z.string().regex(/^(?:0|[1-9]\d{0,6})\.\d{2}$/),
    startBlock: z.string().regex(/^0x[a-f0-9]+$/i),
    deadline: z.number().int().positive(),
    bindingRequired: z.literal(true),
    options: z
      .array(
        z
          .object({
            network: z.enum(["avalanche", "ethereum", "polygon", "bnb"]),
            startBlock: z.string().regex(/^0x[a-f0-9]+$/i),
          })
          .strict()
      )
      .max(4),
    tron: z
      .object({
        recipient: z.string().max(64),
        startBlock: z.number().int().nonnegative(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.options.length && !value.tron)
      ctx.addIssue({ code: "custom", message: "No networks" });
    if (
      new Set(value.options.map(option => option.network)).size !==
      value.options.length
    )
      ctx.addIssue({ code: "custom", message: "Duplicate networks" });
    const [whole, fraction] = value.amount.split(".");
    if (
      BigInt(value.units) !==
      (BigInt(whole) * BigInt(100) + BigInt(fraction)) * BigInt(10000)
    )
      ctx.addIssue({ code: "custom", message: "Invalid amount" });
    if (value.tron) {
      try {
        tronAddressHex(value.tron.recipient);
      } catch {
        ctx.addIssue({ code: "custom", message: "Invalid TRON recipient" });
      }
    }
  });
export type ShopTransferIntent = z.infer<typeof intentSchema>;
export async function prepareShopDirectIntent(input: {
  orderId: string;
  paymentId: string;
  identityHash: string;
  intentId: string;
  priceCents: number;
  now?: number;
}) {
  if (
    !Number.isSafeInteger(input.priceCents) ||
    input.priceCents <= 0 ||
    input.priceCents > 100_000_000
  )
    throw Error("SHOP_INVALID_AMOUNT");
  const recipient = hexAddress.parse(
    process.env.DIRECT_WALLET_ADDRESS || DEFAULT_DIRECT_WALLET
  );
  const prepared = await Promise.allSettled(
    configuredPaymentNetworks().map(async network => {
      if (
        (await rpc("eth_chainId", [], network)) !==
        PAYMENT_NETWORKS[network].chainId
      )
        throw Error("SHOP_WRONG_CHAIN");
      const startBlock = await rpc("eth_blockNumber", [], network);
      if (!/^0x[a-f0-9]+$/i.test(startBlock)) throw Error("SHOP_BAD_BLOCK");
      return { network, startBlock: String(startBlock) };
    })
  );
  const options = prepared.flatMap(result =>
    result.status === "fulfilled" ? [result.value] : []
  );
  const tron = await prepareTronIntent().catch(() => undefined);
  const intent = intentSchema.parse({
    purpose: "shop-payment-v1",
    orderId: input.orderId,
    paymentId: input.paymentId,
    identityHash: input.identityHash,
    id: input.intentId,
    recipient,
    units: (BigInt(input.priceCents) * BigInt(10000)).toString(),
    amount: `${Math.floor(input.priceCents / 100)}.${String(input.priceCents % 100).padStart(2, "0")}`,
    startBlock: options[0]?.startBlock ?? "0x0",
    options,
    tron,
    bindingRequired: true,
    deadline: Math.floor((input.now ?? Date.now()) / 1000) + 1800,
  });
  return { intent, token: await signShopIntent(intent) };
}
export async function signShopIntent(intent: ShopTransferIntent) {
  const validated = intentSchema.parse(intent);
  return new SignJWT({ intent: validated })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("karma-shop")
    .setAudience("shop-direct-payment-v1")
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(orderSigningKey());
}
export async function readShopIntent(
  token: string
): Promise<ShopTransferIntent> {
  const result = await jwtVerify(token, orderSigningKey(), {
    algorithms: ["HS256"],
    issuer: "karma-shop",
    audience: "shop-direct-payment-v1",
  });
  return intentSchema.parse(result.payload.intent);
}
export function shopNetwork(
  intent: ShopTransferIntent,
  network: unknown
): CheckoutNetworkId {
  if (network === "tron" && intent.tron) return "tron";
  if (
    typeof network === "string" &&
    intent.options.some(option => option.network === network)
  )
    return network as PaymentNetworkId;
  throw Error("SHOP_NETWORK_NOT_OFFERED");
}
export function shopPayer(network: CheckoutNetworkId, payer: string) {
  if (network === "tron") {
    tronAddressHex(payer);
    return payer;
  }
  return hexAddress.parse(payer).toLowerCase();
}
export async function shopWalletChallenge(
  intent: ShopTransferIntent,
  networkInput: unknown,
  payerInput: string,
  origin: string
) {
  if (Date.now() / 1000 >= intent.deadline) throw Error("SHOP_EXPIRED");
  const network = shopNetwork(intent, networkInput),
    payer = shopPayer(network, payerInput),
    nonce = randomBytes(24).toString("hex");
  const config = network === "tron" ? TRON_PAYMENT : PAYMENT_NETWORKS[network];
  const message = [
    "Karma Life Design — confirm shop payment wallet",
    `Site: ${origin}`,
    `Shop order: ${intent.orderId}`,
    `Payment: ${intent.paymentId}`,
    `Invoice: ${intent.id}`,
    `Network: ${config.name} (${config.chainId})`,
    `Payer: ${payer}`,
    `Recipient: ${network === "tron" ? intent.tron!.recipient : intent.recipient}`,
    `Amount: ${intent.amount} ${config.tokenSymbol}`,
    `Token contract: ${config.token}`,
    `Pay before: ${new Date(intent.deadline * 1000).toISOString()}`,
    `Nonce: ${nonce}`,
    "This signature links your wallet to this shop order. It does not authorize token spending.",
  ].join("\n");
  const proof = {
    orderId: intent.orderId,
    paymentId: intent.paymentId,
    intentId: intent.id,
    network,
    payer,
    nonce,
    message,
  };
  const challengeToken = await new SignJWT({ proof })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("karma-shop")
    .setAudience("shop-wallet-binding-v1")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(orderSigningKey());
  return { message, challengeToken };
}
export async function verifyShopWalletProof(
  intent: ShopTransferIntent,
  token: string,
  signature: string
) {
  if (signature.length > 1024 || Date.now() / 1000 >= intent.deadline)
    throw Error("SHOP_INVALID_PROOF");
  const verified = await jwtVerify(token, orderSigningKey(), {
    algorithms: ["HS256"],
    issuer: "karma-shop",
    audience: "shop-wallet-binding-v1",
  });
  const proof = z
    .object({
      orderId: z.string().uuid(),
      paymentId: z.string().uuid(),
      intentId: z.string().length(64),
      network: z.enum(["avalanche", "ethereum", "polygon", "bnb", "tron"]),
      payer: z.string().max(128),
      nonce: z.string().length(48),
      message: z.string().max(4000),
    })
    .strict()
    .parse(verified.payload.proof);
  if (
    proof.orderId !== intent.orderId ||
    proof.paymentId !== intent.paymentId ||
    proof.intentId !== intent.id
  )
    throw Error("SHOP_INVALID_PROOF");
  const network = shopNetwork(intent, proof.network);
  const recovered =
    network === "tron"
      ? Trx.verifyMessageV2(proof.message, signature)
      : verifyMessage(proof.message, signature);
  if (shopPayer(network, recovered) !== shopPayer(network, proof.payer))
    throw Error("SHOP_INVALID_PROOF");
  return { network, payer: shopPayer(network, proof.payer) };
}
export function shopTransferViews(intent: ShopTransferIntent) {
  const views: Record<string, unknown>[] = intent.options.map(option => {
    const selected = selectIntentNetwork(intent, option.network),
      config = PAYMENT_NETWORKS[option.network];
    return {
      network: option.network,
      chainId: config.chainId,
      token: config.token,
      tokenSymbol: config.tokenSymbol,
      decimals: config.decimals,
      recipient: selected.recipient,
      units: selected.units,
      data: transferData(selected),
      value: "0x0",
    };
  });
  if (intent.tron)
    views.push({
      network: "tron",
      chainId: TRON_PAYMENT.chainId,
      token: TRON_PAYMENT.token,
      tokenSymbol: TRON_PAYMENT.tokenSymbol,
      decimals: 6,
      recipient: intent.tron.recipient,
      units: intent.units,
      data: tronTransferData(intent),
      value: "0x0",
    });
  return views;
}
export function shopChainClaim(
  network: CheckoutNetworkId,
  hash: string
): string {
  if (
    !(network === "tron" ? /^[a-f0-9]{64}$/i : /^0x[a-f0-9]{64}$/i).test(hash)
  )
    throw Error("SHOP_INVALID_TRANSACTION");
  return `${network === "tron" ? TRON_PAYMENT.chainId : PAYMENT_NETWORKS[network].chainId}:${hash.toLowerCase()}`;
}
export async function verifyShopTransfer(
  intent: ShopTransferIntent,
  binding: { network: string; payer: string },
  networkInput: unknown,
  hash: string
) {
  const network = shopNetwork(intent, networkInput);
  if (binding.network !== network) throw Error("SHOP_WALLET_NOT_BOUND");
  shopChainClaim(network, hash);
  return network === "tron"
    ? verifyTronTransfer(intent, hash, binding.payer)
    : verifyTransfer(selectIntentNetwork(intent, network), hash, binding.payer);
}
export async function shopUnsignedTransaction(
  intent: ShopTransferIntent,
  binding: { network: string; payer: string }
) {
  const network = shopNetwork(intent, binding.network);
  if (Date.now() / 1000 >= intent.deadline) throw Error("SHOP_EXPIRED");
  return network === "tron"
    ? {
        network,
        transaction: await buildTronPayment(intent, binding.payer, 100_000_000),
      }
    : {
        network,
        transaction: {
          from: binding.payer,
          to: PAYMENT_NETWORKS[network].token,
          data: transferData(selectIntentNetwork(intent, network)),
          value: "0x0",
          chainId: PAYMENT_NETWORKS[network].chainId,
        },
      };
}
export async function shopPaymentCandidates(
  intent: ShopTransferIntent,
  binding: { network: string; payer: string }
): Promise<string[]> {
  const network = shopNetwork(intent, binding.network);
  if (network === "tron") return (await tronPaymentCandidates(intent)).hashes;
  const selected = selectIntentNetwork(intent, network),
    config = PAYMENT_NETWORKS[network];
  if ((await rpc("eth_chainId", [], network)) !== config.chainId)
    throw Error("SHOP_WRONG_CHAIN");
  const end = await rpc("eth_getBlockByNumber", ["finalized", false], network);
  if (!end || BigInt(end.number) < BigInt(selected.startBlock)) return [];
  const found: string[] = [];
  // Bound reconciliation work; on-demand confirm remains available for older invoices.
  let last = BigInt(end.number);
  const first = BigInt(selected.startBlock);
  if (Number(BigInt(end.timestamp)) > intent.deadline + 600) {
    let low = first,
      high = last;
    for (let count = 0; low < high && count < 64; count++) {
      const middle = (low + high + BigInt(1)) / BigInt(2);
      const block = await rpc(
        "eth_getBlockByNumber",
        [`0x${middle.toString(16)}`, false],
        network
      );
      if (!block) throw Error("SHOP_SCAN_UNAVAILABLE");
      if (Number(BigInt(block.timestamp)) <= intent.deadline + 600)
        low = middle;
      else high = middle - BigInt(1);
    }
    if (low < high) throw Error("SHOP_SCAN_UNAVAILABLE");
    last = low;
  }
  if (last - first > BigInt(20000)) return [];
  for (let start = first; start <= last; start += BigInt(1000)) {
    const stop = start + BigInt(999) < last ? start + BigInt(999) : last;
    const logs = await rpc(
      "eth_getLogs",
      [
        {
          address: config.token,
          fromBlock: `0x${start.toString(16)}`,
          toBlock: `0x${stop.toString(16)}`,
          topics: [
            TRANSFER_TOPIC,
            `0x${binding.payer.slice(2).toLowerCase().padStart(64, "0")}`,
            `0x${selected.recipient.slice(2).toLowerCase().padStart(64, "0")}`,
          ],
        },
      ],
      network
    );
    if (!Array.isArray(logs) || logs.length > 10_000)
      throw Error("SHOP_SCAN_UNAVAILABLE");
    for (const log of logs)
      if (
        log.removed !== true &&
        /^0x[a-f0-9]{64}$/i.test(log.transactionHash) &&
        BigInt(log.data) === BigInt(selected.units)
      )
        found.push(log.transactionHash);
  }
  return Array.from(new Set(found)).slice(0, 100);
}
