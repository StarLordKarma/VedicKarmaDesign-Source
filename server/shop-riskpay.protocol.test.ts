import { describe, expect, it, vi } from "vitest";
import {
  createShopRiskPayAdapter,
  ShopRiskPayError,
  type ShopRiskPayInput,
} from "./shop-riskpay";
import { POLYGON_NATIVE_USDC } from "./payments/riskpay-settlement";
import type { PolygonRpc } from "./payments/riskpay-chain";

// Offline test fixtures, no real recipient, credentials, request or card charge.
const merchant = "0x" + "2".repeat(40),
  assigned = "0x" + "3".repeat(40),
  payer = "0x" + "4".repeat(40);
const txIn = "0x" + "5".repeat(64),
  txOut = "0x" + "6".repeat(64),
  blockIn = "0x" + "7".repeat(64),
  blockOut = "0x" + "8".repeat(64);
const env = {
  PUBLIC_BASE_URL: "https://shop.example.test",
  RISKPAY_MERCHANT_WALLET: merchant,
  RISKPAY_POLYGON_RPC_URL: "https://rpc.example.test",
};
const input = (): ShopRiskPayInput => ({
  orderId: "11111111-1111-4111-8111-111111111111",
  paymentId: "22222222-2222-4222-8222-222222222222",
  identityHash: "a".repeat(64),
  grossCents: 299,
  currency: "USD",
  buyerEmail: "buyer@example.test",
  method: "card",
});
const topic = (address: string) => "0x" + address.slice(2).padStart(64, "0");
const transfer = (from: string, to: string, amount: number, index: string) => ({
  address: POLYGON_NATIVE_USDC,
  topics: [
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
    topic(from),
    topic(to),
  ],
  data: "0x" + amount.toString(16).padStart(64, "0"),
  logIndex: index,
});
function fixture(
  mode: "paid" | "wrong-chain" | "pending" | "wrong-amount" = "paid"
) {
  const createdAt = Date.now() - 30_000;
  const fetcher = vi.fn<typeof fetch>(async url => {
    const request = new URL(String(url));
    if (
      request.origin !== "https://api.riskpay.biz" ||
      request.pathname !== "/control/wallet.php"
    )
      throw Error("Unexpected offline URL");
    return new Response(
      JSON.stringify({
        address_in: "encrypted-fixture-wallet",
        polygon_address_in: assigned,
        callback_url: request.searchParams.get("callback"),
        ipn_token: "fixture-private-ipn-token",
      }),
      { headers: { "content-type": "application/json" } }
    );
  });
  const rpc = vi.fn<PolygonRpc>(async (method, params) => {
    if (method === "eth_chainId")
      return mode === "wrong-chain" ? "0x1" : "0x89";
    if (method === "eth_getBlockByNumber") {
      if (params[0] === "finalized") return { number: "0x12" };
      return {
        hash: params[0] === "0x10" ? blockIn : blockOut,
        timestamp:
          "0x" +
          (
            Math.floor(createdAt / 1000) + (params[0] === "0x10" ? 1 : 2)
          ).toString(16),
      };
    }
    if (method === "eth_getTransactionReceipt") {
      if (mode === "pending") return null;
      const incoming = params[0] === txIn;
      return {
        transactionHash: params[0],
        status: "0x1",
        blockNumber: incoming ? "0x10" : "0x11",
        blockHash: incoming ? blockIn : blockOut,
        logs: [
          incoming
            ? transfer(
                payer,
                assigned,
                mode === "wrong-amount" ? 900000 : 1000000,
                "0x1"
              )
            : transfer(assigned, merchant, 800000, "0x2"),
        ],
      };
    }
    throw Error("Unexpected offline RPC method");
  });
  const adapter = createShopRiskPayAdapter({
    mode: "fixture",
    env,
    fetcher,
    rpc,
    now: () => createdAt,
  });
  return { adapter, fetcher, rpc, createdAt };
}
async function checkout() {
  const f = fixture();
  const binding = f.adapter.prepare(input());
  return { ...f, binding, checkout: await f.adapter.createCheckout(binding) };
}
const rawCallback = (value: Awaited<ReturnType<typeof checkout>>) => ({
  ...Object.fromEntries(new URL(value.binding.callbackUrl).searchParams),
  value_coin: "1.0",
  coin: "polygon_usdc",
  txid_in: txIn,
  txid_out: txOut,
  address_in: assigned,
});

describe("generic owner-reviewed RiskPay shop protocol", () => {
  it("fails closed without live merchant policy and demands fully injected offline fixtures", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const live = createShopRiskPayAdapter({ env: {}, fetcher });
    expect(live.available()).toBe(false);
    expect(() => live.prepare(input())).toThrow("SHOP_CARD_UNAVAILABLE");
    expect(() =>
      createShopRiskPayAdapter({ mode: "fixture", env, fetcher })
    ).toThrow("SHOP_CARD_UNAVAILABLE");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("honors the inherited checkout kill switch even with an injected fixture transport", () => {
    const fetcher = vi.fn<typeof fetch>();
    const rpc = vi.fn<PolygonRpc>();
    const adapter = createShopRiskPayAdapter({
      mode: "fixture",
      env: { ...env, CHECKOUT_ENABLED: "false" },
      fetcher,
      rpc,
    });
    expect(() => adapter.prepare(input())).toThrow("SHOP_CARD_UNAVAILABLE");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(["card", "apple_pay", "google_pay"] as const)(
    "prepares a private UUID shop binding before a %s gateway request",
    async method => {
      const { adapter, fetcher } = fixture();
      const binding = adapter.prepare({ ...input(), method });
      expect(fetcher).not.toHaveBeenCalled();
      expect(Object.isFrozen(binding)).toBe(true);
      const callback = new URL(binding.callbackUrl);
      expect(callback.pathname).toBe("/api/shop/riskpay/callback");
      expect(callback.searchParams.get("order")).toBe(input().orderId);
      expect(callback.searchParams.get("payment")).toBe(input().paymentId);
      expect(callback.searchParams.get("token")).toMatch(/^[a-f0-9]{64}$/);
      expect(binding.callbackHash).not.toBe(callback.searchParams.get("token"));
      const result = await adapter.createCheckout(binding);
      expect(Object.isFrozen(result.wallet)).toBe(true);
      expect(result.binding).toEqual(binding);
      const hosted = new URL(result.gatewayUrl);
      expect(hosted.origin).toBe("https://pay.riskpay.biz");
      expect(hosted.searchParams.get("amount")).toBe("2.99");
      expect(hosted.searchParams.get("currency")).toBe("USD");
      // Existing API has no documented Apple/Google selector; preference is private metadata.
      expect(hosted.searchParams.has("method")).toBe(false);
      expect(result).not.toHaveProperty("paid");
      expect(String(fetcher.mock.calls[0][0])).toContain(
        "https://api.riskpay.biz/control/wallet.php"
      );
    }
  );
  it.each([
    { orderId: "17" },
    { paymentId: "17" },
    { grossCents: 299.1 },
    { grossCents: 0 },
    { currency: "EUR" },
    { method: "crypto" },
    { buyerEmail: "bad" },
  ])("rejects malformed or wrong-subject input before egress %j", patch => {
    const { adapter, fetcher } = fixture();
    expect(() =>
      adapter.prepare({ ...input(), ...patch } as ShopRiskPayInput)
    ).toThrow("SHOP_CARD_INVALID_INPUT");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects mutated amount, identity, callback URI or wallet snapshots", async () => {
    const f = await checkout();
    for (const patch of [
      { grossCents: 1 },
      { identityHash: "b".repeat(64) },
      { callbackUrl: "https://attacker.example.test/callback" },
    ])
      await expect(
        f.adapter.createCheckout({ ...f.binding, ...patch })
      ).rejects.toThrow("SHOP_CARD_INVALID_SNAPSHOT");
    expect(f.fetcher).toHaveBeenCalledTimes(1);
    const changed = {
      ...f.checkout,
      wallet: { ...f.checkout.wallet, assignedAddress: payer },
    };
    expect(() => f.adapter.parseCallback(changed, rawCallback(f))).toThrow(
      "SHOP_CARD_CALLBACK_REJECTED"
    );
    expect(f.rpc).not.toHaveBeenCalled();
    expect(f.adapter.validateCheckout(f.checkout)).toEqual(f.checkout);
    expect(() => f.adapter.validateCheckout(changed)).toThrow(
      "SHOP_CARD_INVALID_SNAPSHOT"
    );
  });
  it("authenticates callback capability, both UUID subjects and the assigned wallet but grants nothing", async () => {
    const f = await checkout();
    const raw = rawCallback(f);
    const candidate = f.adapter.parseCallback(f.checkout, {
      ...raw,
      paid: true,
    });
    expect(candidate).toEqual({
      value_coin: "1.0",
      coin: "polygon_usdc",
      txid_in: txIn,
      txid_out: txOut,
      address_in: assigned,
    });
    expect(candidate).not.toHaveProperty("paid");
    expect(f.rpc).not.toHaveBeenCalled();
    for (const patch of [
      { token: "0".repeat(64) },
      { token: [raw.token] },
      { order: input().paymentId },
      { payment: input().orderId },
      { address_in: payer },
      { coin: "polygon_usdt" },
      { token: "short" },
    ])
      expect(() =>
        f.adapter.parseCallback(f.checkout, { ...raw, ...patch })
      ).toThrow("SHOP_CARD_CALLBACK_REJECTED");
  });
  it("uses real receipt verification, preserves the existing log claim and never equates net USDC to fiat gross", async () => {
    const f = await checkout();
    const candidate = f.adapter.parseCallback(f.checkout, rawCallback(f));
    const verified = await f.adapter.verifyReceipt(f.checkout, candidate);
    expect(verified.receipt.claim).toBe(`0x89:${txOut}:0x2`);
    expect(verified.receipt.incomingMicroUsdc).toBe("1000000");
    expect(verified.receipt.merchantMicroUsdc).toBe("800000");
    expect(verified.requiresOwnerAcceptance).toBe(true);
    expect(verified.fiatGrossVerified).toBe(false);
    expect(verified).not.toHaveProperty("paid");
    expect(verified).not.toHaveProperty("entitlement");
  });
  it.each(["wrong-chain", "pending", "wrong-amount"] as const)(
    "rejects %s receipt evidence without provider detail in errors",
    async mode => {
      const f = fixture(mode);
      const binding = f.adapter.prepare(input());
      const value = await f.adapter.createCheckout(binding);
      await expect(
        f.adapter.verifyReceipt(value, {
          value_coin: "1.0",
          coin: "polygon_usdc",
          txid_in: txIn,
          txid_out: txOut,
          address_in: assigned,
        })
      ).rejects.toMatchObject({
        code: "SHOP_CARD_RECEIPT_UNVERIFIED",
        message: "SHOP_CARD_RECEIPT_UNVERIFIED",
      });
    }
  );
  it("sanitizes gateway failures and rejects a provider-changed callback", async () => {
    for (const changed of [false, true]) {
      const fetcher = vi.fn<typeof fetch>(async () => {
        if (!changed) throw Error("buyer@example.test fixture-ipn-secret");
        return new Response(
          JSON.stringify({
            address_in: "encrypted-fixture-wallet",
            polygon_address_in: assigned,
            callback_url: "https://attacker.example.test/",
            ipn_token: "fixture-private-token",
          })
        );
      });
      const adapter = createShopRiskPayAdapter({
        mode: "fixture",
        env,
        fetcher,
        rpc: vi.fn<PolygonRpc>(),
      });
      const error = await adapter
        .createCheckout(adapter.prepare(input()))
        .catch(e => e);
      expect(error).toBeInstanceOf(ShopRiskPayError);
      expect(error.message).toBe("SHOP_CARD_GATEWAY_UNAVAILABLE");
      expect(JSON.stringify(error)).not.toMatch(
        /buyer@|fixture-ipn|private-token/
      );
      expect(error.cause).toBeUndefined();
    }
  });
});
