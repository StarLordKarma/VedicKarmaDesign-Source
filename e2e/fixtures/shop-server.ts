/** Test-only server. Never imported by production; no real provider or chain calls. */
import express from "express";
import { createPool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { eq, inArray } from "drizzle-orm";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { Wallet, getBytes } from "ethers";
import * as schema from "../../drizzle/schema";
import { createShopService } from "../../server/shop-orders";
import { registerShopRoutes } from "../../server/shop-routes";
import { registerShopPages } from "../../server/shop-page";
import {
  signShopIntent,
  shopTransferViews,
  type ShopTransferIntent,
} from "../../server/shop-direct";
import {
  SHOP_LANGUAGES,
  SHOP_RELEASE_GATES,
  type ReleasedShopProduct,
} from "../../shared/shop-contract";
import { sdk } from "../../server/_core/sdk";
import { ENV } from "../../server/_core/env";
import { createShopRiskPayAdapter } from "../../server/shop-riskpay";
import { POLYGON_NATIVE_USDC } from "../../server/payments/riskpay-settlement";

export function assertShopBrowserFixtureAllowed() {
  if (
    process.env.RUN_SHOP_BROWSER_FIXTURE !== "true" ||
    process.env.NODE_ENV === "production"
  )
    throw Error("Explicit non-production browser fixture flag required");
  const url = new URL(process.env.DATABASE_URL || "");
  if (
    url.protocol !== "mysql:" ||
    !["127.0.0.1", "localhost"].includes(url.hostname) ||
    !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname)
  )
    throw Error(
      "Browser fixture requires a local disposable _test MySQL database"
    );
  if (ENV.ownerOpenId !== "shop-e2e-owner")
    throw Error("Set OWNER_OPEN_ID=shop-e2e-owner for this isolated worker");
}

export async function startShopBrowserFixture() {
  assertShopBrowserFixtureAllowed();
  const runId = randomUUID(),
    email = `shop-browser-${runId}@sandbox.invalid`,
    ownerCookie = randomBytes(24).toString("hex");
  const pool = createPool(process.env.DATABASE_URL!);
  const db = drizzle(pool, { schema, mode: "default" });
  const oldAuth = sdk.authenticateRequest;
  const previous = Object.fromEntries(
    ["SHOP_CHECKOUT_ENABLED", "PUBLIC_BASE_URL", "ORDER_SIGNING_SECRET"].map(
      key => [key, process.env[key]]
    )
  );
  process.env.SHOP_CHECKOUT_ENABLED = "true";
  process.env.ORDER_SIGNING_SECRET =
    "isolated-browser-shop-signing-key-not-production-0123456789";
  const pdf = Buffer.from(
    "%PDF-1.4\n% Isolated synthetic browser fixture; no customer or copyrighted material\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n"
  );
  const pdfSha256 = createHash("sha256").update(pdf).digest("hex");
  const product: ReleasedShopProduct = {
    sku: "isolated-browser-fixture",
    edition: "test-1",
    format: "pdf",
    contentLocale: "de",
    priceCents: 299,
    currency: "USD",
    assets: [
      {
        id: "guide",
        sha256: pdfSha256,
        bytes: pdf.length,
        mime: "application/pdf",
        filename: "fixture-guide.pdf",
        storageKey: `shop-assets/${pdfSha256}/fixture-guide.pdf`,
      },
    ],
    copy: Object.fromEntries(
      SHOP_LANGUAGES.map(locale => [
        locale,
        {
          title: `Isolated browser fixture ${locale}`,
          description:
            "Synthetic metadata injected only into this disposable test server",
        },
      ])
    ) as ReleasedShopProduct["copy"],
    termsVersion: "fixture-1",
    privacyVersion: "fixture-1",
    legal: {
      sellerName: "Isolated browser test seller",
      sellerContact: "test@sandbox.invalid",
      termsUrl: "/test-terms",
      privacyUrl: "/test-privacy",
      downloadHours: 72,
      immediateDeliveryEligible: true,
      consentProfile: "early-digital-content",
      conditions: {
        en: "Synthetic test conditions only.",
        ru: "Только синтетические условия теста.",
        es: "Condiciones sintéticas solo para esta prueba.",
        de: "Synthetische Bedingungen nur für diesen Test. Es wird kein echtes Produkt verkauft und kein realer Zahlungsanbieter aufgerufen. Prüfen Sie in dieser Testansicht die Sprache des Materials, die Ausgabe und den angezeigten Bestellbetrag. Die Zahlung und der Dateiabruf werden ausschließlich mit isolierten Testdaten geprüft.",
      },
    },
    gates: Object.fromEntries(
      SHOP_RELEASE_GATES.map(gate => [gate, "approved"])
    ) as ReleasedShopProduct["gates"],
  };
  const wallet = Wallet.createRandom(),
    intents = new Map<string, ShopTransferIntent>();
  const transfers = new Map<string, { intentId: string; payer: string }>();
  const signedFiles = new Map<string, number>();
  const cardWallets = new Map<
    string,
    { assigned: string; txIn: string; txOut: string; callback: string }
  >();
  const merchant = "0x" + "2".repeat(40),
    cardPayer = "0x" + "4".repeat(40),
    createdAt = Date.now() - 1000;
  const blockIn = "0x" + "7".repeat(64),
    blockOut = "0x" + "8".repeat(64);
  const digest = (value: string) =>
    createHash("sha256").update(value).digest("hex");
  const topic = (address: string) => "0x" + address.slice(2).padStart(64, "0");
  const log = (from: string, to: string, amount: number, index: string) => ({
    address: POLYGON_NATIVE_USDC,
    topics: [
      "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
      topic(from),
      topic(to),
    ],
    data: "0x" + amount.toString(16).padStart(64, "0"),
    logIndex: index,
  });
  const riskpay = createShopRiskPayAdapter({
    mode: "fixture",
    env: {
      PUBLIC_BASE_URL: "https://shop.sandbox.invalid",
      RISKPAY_MERCHANT_WALLET: merchant,
      RISKPAY_POLYGON_RPC_URL: "https://rpc.sandbox.invalid",
    },
    now: () => createdAt,
    fetcher: async url => {
      const request = new URL(String(url));
      if (
        request.origin !== "https://api.riskpay.biz" ||
        request.pathname !== "/control/wallet.php"
      )
        throw Error("External provider request blocked by fixture");
      const callback = request.searchParams.get("callback")!;
      const assigned = "0x" + digest(callback).slice(0, 40),
        record = {
          assigned,
          callback,
          txIn: "0x" + digest(assigned + "in"),
          txOut: "0x" + digest(assigned + "out"),
        };
      cardWallets.set(assigned, record);
      return new Response(
        JSON.stringify({
          address_in: "encrypted-browser-fixture-wallet",
          polygon_address_in: assigned,
          callback_url: callback,
          ipn_token: "browser-fixture-private-ipn-token",
        }),
        { headers: { "content-type": "application/json" } }
      );
    },
    rpc: async (method, params) => {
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
        const record = Array.from(cardWallets.values()).find(
          item => item.txIn === params[0] || item.txOut === params[0]
        );
        if (!record) throw Error("Unknown fixture transaction");
        const incoming = params[0] === record.txIn;
        return {
          transactionHash: params[0],
          status: "0x1",
          blockNumber: incoming ? "0x10" : "0x11",
          blockHash: incoming ? blockIn : blockOut,
          logs: [
            incoming
              ? log(cardPayer, record.assigned, 1000000, "0x1")
              : log(record.assigned, merchant, 800000, "0x2"),
          ],
        };
      }
      throw Error("External RPC request blocked by fixture");
    },
  });
  let base = "",
    server: Server | undefined;
  const service = createShopService({
    database: async () => db,
    catalog: () => [product],
    enabled: () => true,
    paymentAvailable: () => true,
    riskpay,
    prepareIntent: async value => {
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
      intents.set(intent.id, intent);
      return { intent, token: await signShopIntent(intent) };
    },
    verifyTransfer: async (intent, binding, network, hash) => {
      const recorded = transfers.get(hash);
      return (
        network === "avalanche" &&
        recorded?.intentId === intent.id &&
        recorded.payer.toLowerCase() === binding.payer.toLowerCase()
      );
    },
    signedDownload: async (key, name) => {
      if (key !== product.assets[0].storageKey || name !== "fixture-guide.pdf")
        throw Error("Wrong fixture asset");
      const capability = randomBytes(32).toString("hex");
      signedFiles.set(capability, Date.now() + 300000);
      return `${base}/fixture-download/${capability}`;
    },
  });
  sdk.authenticateRequest = async req => {
    if (
      !(req.headers.cookie || "")
        .split(";")
        .some(item => item.trim() === `shop-e2e-owner=${ownerCookie}`)
    )
      throw Error("Fixture owner authentication required");
    return {
      id: 1,
      openId: ENV.ownerOpenId,
      role: "admin",
      name: "Isolated browser owner",
      isCron: false,
    } as Awaited<ReturnType<typeof oldAuth>>;
  };
  const stop = async () => {
    if (server) {
      await new Promise<void>(resolve => {
        server!.close(() => resolve());
        server!.closeAllConnections();
      });
      server = undefined;
    }
    try {
      const rows = await db
        .select({ id: schema.shopOrders.id })
        .from(schema.shopOrders)
        .where(eq(schema.shopOrders.buyerEmail, email));
      const ids = rows.map(row => row.id);
      if (ids.length) {
        const payments = await db
          .select({ id: schema.shopPayments.id })
          .from(schema.shopPayments)
          .where(inArray(schema.shopPayments.orderId, ids));
        if (payments.length)
          await db.delete(schema.shopWalletBindings).where(
            inArray(
              schema.shopWalletBindings.paymentId,
              payments.map(row => row.id)
            )
          );
        await db
          .delete(schema.shopWebhookEvents)
          .where(inArray(schema.shopWebhookEvents.orderId, ids));
        await db
          .delete(schema.shopDeliveryOutbox)
          .where(inArray(schema.shopDeliveryOutbox.orderId, ids));
        await db
          .delete(schema.shopEntitlements)
          .where(inArray(schema.shopEntitlements.orderId, ids));
        await db
          .delete(schema.verifiedPaymentClaims)
          .where(inArray(schema.verifiedPaymentClaims.shopOrderId, ids));
        await db
          .delete(schema.shopPayments)
          .where(inArray(schema.shopPayments.orderId, ids));
        await db
          .delete(schema.shopOrders)
          .where(inArray(schema.shopOrders.id, ids));
      }
    } finally {
      sdk.authenticateRequest = oldAuth;
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      await pool.end();
    }
  };
  try {
    await pool.query("SELECT id FROM shop_orders LIMIT 0");
    const app = express();
    app.use(express.json({ limit: "32kb" }));
    registerShopRoutes(app, service);
    registerShopPages(app);
    app.get(["/test-terms", "/test-privacy"], (_req, res) =>
      res
        .type("text")
        .send("Isolated browser fixture conditions; not live terms.")
    );
    app.get("/fixture-download/:capability", (req, res) => {
      if ((signedFiles.get(req.params.capability) || 0) <= Date.now()) {
        res.sendStatus(404);
        return;
      }
      res
        .set({
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="fixture-guide.pdf"',
          "Cache-Control": "no-store",
        })
        .send(pdf);
    });
    server = await new Promise<Server>((resolve, reject) => {
      const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
      instance.once("error", reject);
    });
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    process.env.PUBLIC_BASE_URL = base;
  } catch (error) {
    await stop();
    throw error;
  }
  return {
    base,
    email,
    ownerCookie,
    sku: product.sku,
    pdfSha256,
    stop,
    async walletRequest(request: { method: string; params?: any[] }) {
      if (["eth_accounts", "eth_requestAccounts"].includes(request.method))
        return [wallet.address];
      if (request.method === "wallet_switchEthereumChain") {
        if (request.params?.[0]?.chainId !== "0xa86a")
          throw Error("Wrong fixture chain");
        return null;
      }
      if (request.method === "personal_sign")
        return wallet.signMessage(getBytes(request.params![0]));
      if (request.method === "eth_sendTransaction") {
        const transaction = request.params![0],
          intent = intents.get(String(transaction.data).slice(-64));
        if (!intent) throw Error("Unknown fixture intent");
        const expected = shopTransferViews(intent)[0];
        if (
          transaction.from.toLowerCase() !== wallet.address.toLowerCase() ||
          transaction.to !== expected.token ||
          transaction.data !== expected.data ||
          transaction.value !== "0x0" ||
          transaction.chainId !== expected.chainId
        )
          throw Error("Fixture transaction does not match frozen intent");
        const hash = "0x" + digest(runId + transaction.data + wallet.address);
        transfers.set(hash, { intentId: intent.id, payer: wallet.address });
        return hash;
      }
      throw Error("Unsupported fixture wallet action");
    },
    async receiveCard(orderToken: string) {
      const status = await service.status(orderToken);
      const payment = (
        await db
          .select()
          .from(schema.shopPayments)
          .where(eq(schema.shopPayments.orderId, status.orderId))
      )[0];
      const checkout = JSON.parse(payment.intentJson!).riskpay.checkout;
      const record = cardWallets.get(checkout.wallet.assignedAddress)!;
      await service.cardCallback({
        ...Object.fromEntries(new URL(record.callback).searchParams),
        value_coin: "1.0",
        coin: "polygon_usdc",
        txid_in: record.txIn,
        txid_out: record.txOut,
        address_in: record.assigned,
      });
      return status.orderId;
    },
  };
}
export type ShopBrowserFixture = Awaited<
  ReturnType<typeof startShopBrowserFixture>
>;
