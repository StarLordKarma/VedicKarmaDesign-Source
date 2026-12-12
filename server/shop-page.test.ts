import { afterEach, describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";
import express from "express";
import {
  renderShopCheckoutPage,
  renderShopOwnerPage,
  registerShopPages,
  shopCheckoutScript,
} from "./shop-page";
import {
  SHOP_CHECKOUT_LOCALES,
  shopCheckoutCopy,
  shopOwnerCopy,
  shopOwnerAccessCopy,
  shopOwnerRecoveryCopy,
} from "../shared/shop-copy";
vi.mock("./shop-routes", () => ({ shopRequestOwner: vi.fn(async () => null) }));
afterEach(() => vi.unstubAllEnvs());

const token = "private-test-order-token";
const product = {
  sku: "fixture-guide",
  edition: "1",
  format: "pdf",
  contentLocale: "de",
  title: "A <safe> fixture",
  description: "Fixture only",
  priceCents: 349,
  currency: "USD",
  termsVersion: "test-1",
  privacyVersion: "test-1",
  legal: {
    sellerName: "Isolated test seller",
    sellerContact: "test@example.invalid",
    termsUrl: "/test-terms",
    privacyUrl: "/test-privacy",
    conditions: "Isolated test conditions",
    downloadHours: 72,
    immediateDeliveryEligible: true,
    consentProfile: "early-digital-content",
  },
};
async function browser(
  mode: "buy" | "order" | "owner",
  locale: (typeof SHOP_CHECKOUT_LOCALES)[number],
  handler: (path: string, body?: any) => any
) {
  const html =
    mode === "owner"
      ? renderShopOwnerPage(locale)
      : renderShopCheckoutPage(
          locale,
          mode,
          mode === "buy" ? product.sku : token
        );
  const dom = new JSDOM(html, {
    url: "https://example.invalid/shop/order/test",
    runScripts: "outside-only",
  });
  const fetch = vi.fn(async (path: string, options?: { body?: string }) => ({
    ok: true,
    json: async () =>
      handler(path, options?.body ? JSON.parse(options.body) : undefined),
  }));
  Object.defineProperty(dom.window, "fetch", { value: fetch });
  Object.defineProperty(dom.window, "TextEncoder", { value: TextEncoder });
  dom.window.eval(shopCheckoutScript);
  await new Promise(resolve => setTimeout(resolve, 0));
  return { dom, doc: dom.window.document, fetch };
}
const purchasedOrder = () => ({
  ...product,
  orderId: "12345678-1234-4234-8234-123456789abc",
  locale: "en",
  title: "Isolated purchased fixture",
  method: "crypto",
  state: "paid",
  buyerEmail: "fixture@example.invalid",
  reviewHash: "a".repeat(64),
  access: {
    state: "active",
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
  },
  accessRevocations: [],
});
async function lookupOwnerOrder(doc: Document, dom: JSDOM, id: string) {
  (doc.getElementById("owner-lookup-id") as HTMLInputElement).value = id;
  const form = doc.getElementById("owner-lookup") as HTMLFormElement;
  form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
}
function acknowledgeOwnerAction(form: HTMLFormElement, dom: JSDOM, id: string) {
  const inputs = form.querySelectorAll<HTMLInputElement>("input");
  inputs[0].value = id;
  inputs[1].checked = true;
  form.querySelector("textarea")!.value =
    "Reviewed isolated fixture and its current access";
  form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
}

describe("common shop checkout UI", () => {
  it.each(SHOP_CHECKOUT_LOCALES)(
    "shows buyer-facing format names and the real content language in %s",
    async locale => {
      const formats = [
        "audio",
        "pdf",
        "ebook",
        "journal",
        "calendar",
        "bundle",
      ];
      const expected = {
        en: [
          "Audiobook",
          "PDF guide",
          "Ebook",
          "Workbook or journal",
          "Calendar",
          "Digital bundle",
        ],
        ru: [
          "Аудиокнига",
          "PDF-гид",
          "Электронная книга",
          "Рабочая тетрадь или дневник",
          "Календарь",
          "Цифровой комплект",
        ],
        es: [
          "Audiolibro",
          "Guía PDF",
          "Libro electrónico",
          "Cuaderno o diario",
          "Calendario",
          "Colección digital",
        ],
        de: [
          "Hörbuch",
          "PDF-Leitfaden",
          "E-Book",
          "Arbeitsheft oder Tagebuch",
          "Kalender",
          "Digitale Sammlung",
        ],
      };
      const contentLanguage = {
        en: "German",
        ru: "Немецкий",
        es: "Alemán",
        de: "Deutsch",
      };
      for (let index = 0; index < formats.length; index++) {
        const { doc, dom } = await browser("buy", locale, () => ({
          products: [{ ...product, format: formats[index] }],
          capabilities: { crypto: true },
        }));
        const labels = Array.from(doc.querySelectorAll("#snapshot dt"));
        expect(
          labels.find(
            label => label.textContent === shopCheckoutCopy[locale].format
          )?.nextElementSibling?.textContent
        ).toBe(expected[locale][index]);
        expect(
          labels.find(
            label =>
              label.textContent === shopCheckoutCopy[locale].contentLanguage
          )?.nextElementSibling?.textContent
        ).toBe(contentLanguage[locale]);
        dom.window.close();
      }
    }
  );
  it.each(SHOP_CHECKOUT_LOCALES)(
    "keeps four separate declarations unchecked and states the real flow in %s",
    locale => {
      const doc = new JSDOM(renderShopCheckoutPage(locale, "buy", product.sku))
        .window.document;
      const c = shopCheckoutCopy[locale];
      expect(doc.documentElement.lang).toBe(locale);
      expect(
        doc.querySelectorAll(
          'input[type="checkbox"]:not([name="marketDeclaration"])'
        )
      ).toHaveLength(5);
      expect(
        (doc.querySelector('[name="marketDeclaration"]') as HTMLInputElement)
          .disabled
      ).toBe(true);
      expect((doc.getElementById("market") as HTMLElement).hidden).toBe(true);
      for (const checkbox of doc.querySelectorAll('input[type="checkbox"]')) {
        expect(checkbox.hasAttribute("checked")).toBe(false);
        expect(checkbox.hasAttribute("required")).toBe(true);
      }
      expect(doc.body.textContent).toContain(c.rights);
      expect(doc.body.textContent).toContain(c.unsupported);
      expect(
        doc.querySelector('button[type="submit"]')?.hasAttribute("disabled")
      ).toBe(true);
      expect(
        doc.querySelector('meta[name="referrer"]')?.getAttribute("content")
      ).toBe("no-referrer");
      expect(doc.querySelector("script:not([src])")).toBeNull();
    }
  );
  it.each(SHOP_CHECKOUT_LOCALES)(
    "does not offer an order for an empty or legally incomplete catalog in %s",
    async locale => {
      const incomplete = [
        "sellerName",
        "sellerContact",
        "termsUrl",
        "privacyUrl",
        "conditions",
        "downloadHours",
        "consentProfile",
      ].map(key => [
        { ...product, legal: { ...product.legal, [key]: undefined } },
      ]);
      for (const products of [
        [],
        [{ ...product, legal: undefined }],
        ...incomplete,
      ]) {
        const { doc, fetch, dom } = await browser("buy", locale, () => ({
          products,
          capabilities: { crypto: true },
        }));
        expect(doc.getElementById("purchase")?.hasAttribute("hidden")).toBe(
          true
        );
        expect(
          doc.getElementById("place-order")?.hasAttribute("disabled")
        ).toBe(true);
        expect(fetch).toHaveBeenCalledTimes(1);
        dom.window.close();
      }
    }
  );
  it("displays the returned edition, language and frozen price, and escapes catalog text", async () => {
    const { doc, dom } = await browser("buy", "ru", () => ({
      products: [product],
      capabilities: { crypto: true },
    }));
    expect(doc.getElementById("purchase")?.hasAttribute("hidden")).toBe(false);
    expect(doc.getElementById("product-title")?.textContent).toBe(
      product.title
    );
    expect(doc.getElementById("product-title")?.children).toHaveLength(0);
    expect(doc.getElementById("snapshot")?.textContent).toContain("Немецкий");
    expect(doc.getElementById("snapshot")?.textContent).toContain(
      new Intl.NumberFormat("ru", {
        style: "currency",
        currency: "USD",
      }).format(3.49)
    );
    expect(doc.getElementById("legal-details")?.textContent).toContain(
      product.legal.sellerName
    );
    expect(doc.getElementById("place-order")?.hasAttribute("disabled")).toBe(
      true
    );
    dom.window.close();
  });
  it("does not ask for a withdrawal waiver under the reviewed standard profile", async () => {
    const standard = {
      ...product,
      legal: { ...product.legal, consentProfile: "standard" },
    };
    const { doc, dom } = await browser("buy", "es", () => ({
      products: [standard],
      capabilities: { crypto: true },
    }));
    expect(doc.getElementById("purchase")?.hasAttribute("hidden")).toBe(false);
    for (const name of ["immediateDelivery", "withdrawalAcknowledged"]) {
      const field = doc.querySelector<HTMLInputElement>(
        `input[name="${name}"]`
      )!;
      expect(field.closest("label")?.hidden).toBe(true);
      expect(field.required).toBe(false);
      expect(field.disabled).toBe(true);
      expect(field.checked).toBe(false);
    }
    dom.window.close();
  });
  it.each(["standard", "early-digital-content"])(
    "submits the server price and explicit %s declarations, without a live order",
    async profile => {
      let submitted: any;
      const offer = {
        ...product,
        legal: { ...product.legal, consentProfile: profile },
      };
      const { doc, dom } = await browser("buy", "ru", (path, body) => {
        if (path === "/api/shop/orders") {
          submitted = body;
          throw new Error("Isolated fixture deliberately stops order creation");
        }
        return { products: [offer], capabilities: { crypto: true } };
      });
      const form = doc.getElementById("purchase") as HTMLFormElement;
      (form.elements.namedItem("buyerEmail") as HTMLInputElement).value =
        "fixture@example.invalid";
      const paymentMethod = form.querySelector<HTMLInputElement>(
        'input[name="paymentMethod"][value="crypto"]'
      )!;
      paymentMethod.checked = true;
      paymentMethod.dispatchEvent(
        new dom.window.Event("change", { bubbles: true })
      );
      for (const input of form.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]:not(:disabled)'
      ))
        input.checked = true;
      doc.getElementById("snapshot")!.textContent = "$0.00";
      form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(submitted).toMatchObject({
        sku: product.sku,
        edition: product.edition,
        expectedPriceCents: 349,
        method: "crypto",
        locale: "ru",
        consents: {
          termsVersion: product.termsVersion,
          privacyVersion: product.privacyVersion,
          termsAccepted: true,
          privacyAccepted: true,
          immediateDelivery: profile === "early-digital-content",
          withdrawalAcknowledged: profile === "early-digital-content",
        },
      });
      expect(doc.getElementById("notice")?.textContent).toBe(
        shopCheckoutCopy.ru.error
      );
      dom.window.close();
    }
  );
  it("does not show files from an unconfirmed response and uses seconds for the invoice deadline", async () => {
    const { doc, dom } = await browser("order", "en", () => ({
      ...product,
      state: "waiting",
      expiresAt: 9999999999,
      payment: {
        method: "crypto",
        intent: {
          recipient: "test-recipient",
          amount: "3.49",
          units: "3490000",
          deadline: Math.floor(Date.now() / 1000) + 600,
          options: [{ network: "polygon", startBlock: 1 }],
        },
      },
      binding: null,
      files: [
        {
          filename: "must-not-show.pdf",
          bytes: 42,
          downloadUrl: "/api/shop/download/token/asset",
        },
      ],
    }));
    expect(doc.getElementById("invoice")?.hasAttribute("hidden")).toBe(false);
    expect(doc.getElementById("payment-details")?.textContent).toContain(
      "3.49 USDT"
    );
    expect(doc.getElementById("payment-details")?.textContent).not.toContain(
      "3490000"
    );
    expect(doc.querySelectorAll("#file-list a")).toHaveLength(0);
    expect(doc.getElementById("pay-wallet")?.hasAttribute("disabled")).toBe(
      true
    );
    dom.window.close();
  });
  it("renders only same-origin entitlement links after the server reports paid", async () => {
    const { doc, dom } = await browser("order", "de", () => ({
      ...product,
      state: "paid",
      payment: {},
      files: [
        {
          filename: "guide.pdf",
          bytes: 42,
          downloadUrl: "/api/shop/download/grant/guide",
        },
        {
          filename: "bad.pdf",
          bytes: 1,
          downloadUrl: "https://evil.invalid/file",
        },
      ],
    }));
    expect(doc.querySelectorAll("#file-list a")).toHaveLength(1);
    expect(doc.querySelector("#file-list a")?.getAttribute("href")).toBe(
      "/api/shop/download/grant/guide"
    );
    expect(doc.getElementById("invoice")?.hasAttribute("hidden")).toBe(true);
    expect(doc.getElementById("state")?.textContent).toBe(
      shopCheckoutCopy.de.states.paid
    );
    dom.window.close();
  });
  it("offers TRON only when the invoice includes it and displays its own recipient", async () => {
    const tronAddress = "TFixtureRecipientForIsolatedTesting";
    const { doc, dom } = await browser("order", "ru", () => ({
      ...product,
      state: "waiting",
      binding: null,
      payment: {
        method: "crypto",
        intent: {
          recipient: "0xEvmFixture",
          amount: "3.49",
          deadline: Math.floor(Date.now() / 1000) + 600,
          options: [{ network: "polygon" }],
          tron: { recipient: tronAddress, startBlock: 1 },
        },
      },
      files: [],
    }));
    const network = doc.getElementById("network") as HTMLSelectElement;
    expect([...network.options].map(option => option.value)).toEqual([
      "polygon",
      "tron",
    ]);
    network.value = "tron";
    network.dispatchEvent(new dom.window.Event("change"));
    expect(doc.getElementById("payment-details")?.textContent).toContain(
      tronAddress
    );
    expect(doc.getElementById("payment-details")?.textContent).not.toContain(
      "0xEvmFixture"
    );
    dom.window.close();
  });
  it("separates wallet ownership signing from sending the server-prepared payment", async () => {
    const payer = "0x1111111111111111111111111111111111111111";
    const transaction = {
      from: payer,
      to: "0x2222222222222222222222222222222222222222",
      data: "0x1234",
      value: "0x0",
      chainId: 137,
    };
    let binding: null | { network: string; payer: string } = null;
    const { doc, dom, fetch } = await browser("order", "en", (path, body) => {
      if (path.endsWith("/challenge"))
        return {
          challengeToken: "fixture-challenge",
          message: "Bind fixture wallet to fixture order; not a transfer",
        };
      if (path.endsWith("/bind")) {
        binding = { network: "polygon", payer };
        return binding;
      }
      if (path.endsWith("/transaction")) {
        expect(body).toEqual({ network: "polygon" });
        return { network: "polygon", transaction };
      }
      if (path.endsWith("/confirm"))
        throw new Error(
          "Fixture confirmation temporarily unavailable after broadcast"
        );
      return {
        ...product,
        state: "waiting",
        binding,
        payment: {
          method: "crypto",
          intent: {
            recipient: "test-recipient",
            amount: "3.49",
            units: "3490000",
            deadline: Math.floor(Date.now() / 1000) + 600,
            options: [{ network: "polygon", startBlock: 1 }],
          },
          transfers: [{ network: "polygon", chainId: 137 }],
        },
        files: [],
      };
    });
    const wallet = vi.fn(async ({ method }: { method: string }) => {
      if (method === "eth_requestAccounts" || method === "eth_accounts")
        return [payer];
      if (method === "personal_sign") return "fixture-signature";
      if (method === "wallet_switchEthereumChain") return null;
      if (method === "eth_sendTransaction") return "0x" + "a".repeat(64);
      throw new Error("Unexpected wallet action");
    });
    Object.defineProperty(dom.window, "ethereum", {
      value: { request: wallet },
    });
    (doc.getElementById("connect") as HTMLButtonElement).click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(
      wallet.mock.calls.some(([request]) => request.method === "personal_sign")
    ).toBe(true);
    expect(
      wallet.mock.calls.some(
        ([request]) => request.method === "eth_sendTransaction"
      )
    ).toBe(false);
    expect(fetch.mock.calls.some(([path]) => path.endsWith("/confirm"))).toBe(
      false
    );
    (doc.getElementById("pay-wallet") as HTMLButtonElement).click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wallet).toHaveBeenCalledWith({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x89" }],
    });
    expect(wallet).toHaveBeenCalledWith({
      method: "eth_sendTransaction",
      params: [transaction],
    });
    expect(fetch.mock.calls.some(([path]) => path.endsWith("/confirm"))).toBe(
      true
    );
    expect(doc.getElementById("pay-wallet")?.hasAttribute("disabled")).toBe(
      true
    );
    expect((doc.getElementById("tx") as HTMLInputElement).value).toBe(
      "0x" + "a".repeat(64)
    );
    (doc.getElementById("pay-wallet") as HTMLButtonElement).click();
    expect(
      wallet.mock.calls.filter(
        ([request]) => request.method === "eth_sendTransaction"
      )
    ).toHaveLength(1);
    expect(doc.getElementById("state")?.textContent).toBe(
      shopCheckoutCopy.en.states.waiting
    );
    expect(doc.querySelectorAll("#file-list a")).toHaveLength(0);
    dom.window.close();
  });
  it.each([true, false])(
    "uses TRON signing separately and retains the hash when broadcast acceptance is %s",
    async accepted => {
      const payer = "TIsolatedFixtureWallet",
        hash = "b".repeat(64),
        raw = { raw_data_hex: "isolated-fixture-not-a-real-transaction" };
      let binding: null | { network: string; payer: string } = null;
      const { doc, dom, fetch } = await browser("order", "de", path => {
        if (path.endsWith("/challenge"))
          return { challengeToken: "fixture", message: "Bind fixture only" };
        if (path.endsWith("/bind")) {
          binding = { network: "tron", payer };
          return binding;
        }
        if (path.endsWith("/transaction"))
          return { network: "tron", transaction: raw };
        if (path.endsWith("/confirm"))
          return { state: "waiting", confirmed: false };
        return {
          ...product,
          state: "waiting",
          binding,
          payment: {
            method: "crypto",
            intent: {
              recipient: "evm-is-not-used",
              amount: "3.49",
              deadline: Math.floor(Date.now() / 1000) + 600,
              options: [],
              tron: { recipient: "TFixtureRecipient", startBlock: 1 },
            },
            transfers: [{ network: "tron", tokenSymbol: "USDT" }],
          },
          files: [],
        };
      });
      const signMessageV2 = vi.fn(async () => "fixture-proof"),
        sign = vi.fn(async () => ({ ...raw, txID: hash })),
        sendRawTransaction = vi.fn(async () => ({
          result: accepted,
          txid: hash,
        }));
      Object.defineProperty(dom.window, "tronLink", {
        value: { request: vi.fn(async () => ({ code: 200 })) },
      });
      Object.defineProperty(dom.window, "tronWeb", {
        value: {
          defaultAddress: { base58: payer },
          trx: { signMessageV2, sign, sendRawTransaction },
        },
      });
      (doc.getElementById("connect") as HTMLButtonElement).click();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(signMessageV2).toHaveBeenCalledWith("Bind fixture only");
      expect(sign).not.toHaveBeenCalled();
      expect(sendRawTransaction).not.toHaveBeenCalled();
      (doc.getElementById("pay-wallet") as HTMLButtonElement).click();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(sign).toHaveBeenCalledWith(raw);
      expect(sendRawTransaction).toHaveBeenCalledWith({ ...raw, txID: hash });
      expect(
        fetch.mock.calls.some(
          ([path, options]) =>
            path.endsWith("/confirm") &&
            options?.body === JSON.stringify({ network: "tron", hash })
        )
      ).toBe(accepted);
      expect((doc.getElementById("tx") as HTMLInputElement).value).toBe(hash);
      expect(doc.getElementById("pay-wallet")?.hasAttribute("disabled")).toBe(
        true
      );
      dom.window.close();
    }
  );
  it.each(["card", "apple_pay", "google_pay"])(
    "offers %s only from capabilities and requires separate cryptocurrency acknowledgment",
    async method => {
      let submitted: any;
      const { doc, dom } = await browser("buy", "es", (path, body) => {
        if (path === "/api/shop/orders") {
          submitted = body;
          throw Error("No live fixture orders");
        }
        return {
          products: [product],
          capabilities: { [method]: true, crypto: false, paypal: true },
        };
      });
      const form = doc.getElementById("purchase") as HTMLFormElement;
      const choices = [
        ...form.querySelectorAll<HTMLInputElement>(
          'input[name="paymentMethod"]'
        ),
      ];
      expect(choices.map(choice => choice.value)).toEqual([method]);
      expect(choices[0].checked).toBe(false);
      choices[0].checked = true;
      choices[0].dispatchEvent(
        new dom.window.Event("change", { bubbles: true })
      );
      expect(doc.getElementById("card-notice")?.hasAttribute("hidden")).toBe(
        false
      );
      expect(doc.getElementById("card-notice")?.textContent).toContain(
        shopCheckoutCopy.es.cardNotice
      );
      const acknowledgment = form.elements.namedItem(
        "cardViaCryptoAccepted"
      ) as HTMLInputElement;
      expect(acknowledgment.required).toBe(true);
      expect(acknowledgment.checked).toBe(false);
      (form.elements.namedItem("buyerEmail") as HTMLInputElement).value =
        "fixture@example.invalid";
      for (const input of form.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]:not(:disabled)'
      ))
        input.checked = true;
      form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(submitted).toMatchObject({
        method,
        expectedPriceCents: 349,
        consents: { cardViaCryptoAccepted: true },
      });
      dom.window.close();
    }
  );
  it.each([
    "https://pay.riskpay.biz/payment-creating.php?id=fixture",
    "https://pay.riskpay.biz.evil.invalid/payment",
    "https://pay.riskpay.biz:444/payment",
  ])(
    "restricts the hosted payment link to the exact provider origin: %s",
    async gatewayUrl => {
      const { doc, dom } = await browser("order", "en", () => ({
        ...product,
        state: "waiting",
        payment: { method: "card", state: "waiting", gatewayUrl },
        files: [],
      }));
      const expected = new URL(gatewayUrl).origin === "https://pay.riskpay.biz";
      expect(doc.getElementById("gateway")?.hasAttribute("hidden")).toBe(
        !expected
      );
      expect(doc.getElementById("provider-link")?.hasAttribute("href")).toBe(
        expected
      );
      expect(doc.getElementById("invoice")?.hasAttribute("hidden")).toBe(true);
      expect(doc.querySelectorAll("iframe,#file-list a")).toHaveLength(0);
      dom.window.close();
    }
  );
  it("keeps files and a new payment link hidden while the seller reviews card settlement", async () => {
    const { doc, dom } = await browser("order", "ru", () => ({
      ...product,
      state: "manual_review",
      payment: {
        method: "card",
        state: "received_review",
        gatewayUrl: "https://pay.riskpay.biz/payment",
      },
      files: [
        {
          filename: "not-approved.pdf",
          downloadUrl: "/api/shop/download/grant/asset",
          bytes: 42,
        },
      ],
    }));
    expect(doc.getElementById("gateway")?.hasAttribute("hidden")).toBe(true);
    expect(
      doc.getElementById("settlement-review")?.hasAttribute("hidden")
    ).toBe(false);
    expect(doc.querySelectorAll("#file-list a")).toHaveLength(0);
    dom.window.close();
  });
  it.each(SHOP_CHECKOUT_LOCALES)(
    "provides a protected owner interface in %s without preloaded private data",
    locale => {
      const doc = new JSDOM(renderShopOwnerPage(locale)).window.document;
      expect(doc.documentElement.lang).toBe(locale);
      expect(doc.querySelector("h1")?.textContent).toBe(
        shopOwnerCopy[locale].title
      );
      expect(doc.querySelectorAll("nav a")).toHaveLength(4);
      expect(doc.getElementById("owner-orders")?.children).toHaveLength(0);
      expect(
        doc.querySelector('meta[name="referrer"]')?.getAttribute("content")
      ).toBe("no-referrer");
    }
  );
  it("shows quoted USD separately from verified net USDC and binds an explicit owner decision to UUID and hash", async () => {
    const orderId = "12345678-1234-4234-8234-123456789abc",
      reviewHash = "c".repeat(64);
    let decision: any;
    const review = {
      orderId,
      reviewHash,
      title: "Isolated review fixture",
      sku: "fixture-guide",
      edition: "1",
      priceCents: 349,
      currency: "USD",
      method: "card",
      state: "received_review",
      buyerEmail: "fixture@example.invalid",
      receipt: {
        incomingMicroUsdc: "3100000",
        merchantMicroUsdc: "2700000",
        txidIn: "fixture-in",
        txidOut: "fixture-out",
        receivedAt: "2026-12-05T00:00:00Z",
      },
      assets: [{ filename: "guide.pdf", mime: "application/pdf", bytes: 42 }],
      legal: product.legal,
    };
    const { doc, dom } = await browser("owner", "en", (path, body) => {
      if (path.endsWith("/accept")) {
        decision = body;
        return {};
      }
      return { orders: [review] };
    });
    expect(doc.body.textContent).toContain("$3.49");
    expect(doc.body.textContent).toContain("2.700000 USDC");
    expect(doc.body.textContent).not.toContain("3.490000 USDC");
    const form = doc.querySelector("#owner-orders form") as HTMLFormElement,
      inputs = form.querySelectorAll<HTMLInputElement>("input"),
      typed = inputs[0],
      ack = inputs[1],
      note = form.querySelector("textarea")!,
      button = form.querySelector("button")!;
    expect(ack.checked).toBe(false);
    typed.value = "another-order";
    ack.checked = true;
    note.value = "Checked this isolated fixture receipt";
    form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    expect(button.disabled).toBe(true);
    typed.value = orderId;
    form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    expect(button.disabled).toBe(false);
    form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(decision).toEqual({
      typedOrderId: orderId,
      reviewHash,
      checked: true,
      note: note.value,
    });
    dom.window.close();
  });
  it("does not render the owner page before server-side owner authentication", async () => {
    vi.stubEnv("SHOP_CHECKOUT_ENABLED", "true");
    const app = express();
    registerShopPages(app);
    const layer = (app as any)._router.stack.find(
      (item: any) => item.route?.path === "/shop/owner/review"
    );
    const response = {
      set: vi.fn().mockReturnThis(),
      sendStatus: vi.fn(),
      type: vi.fn().mockReturnThis(),
      send: vi.fn(),
    };
    await layer.route.stack[0].handle({ query: { lang: "en" } }, response);
    expect(response.sendStatus).toHaveBeenCalledWith(403);
    expect(response.send).not.toHaveBeenCalled();
  });
  it("never substitutes the quoted price for a missing verified merchant net amount", async () => {
    const orderId = "12345678-1234-4234-8234-123456789abc";
    const { doc, dom } = await browser("owner", "ru", () => ({
      orders: [
        {
          orderId,
          reviewHash: "a".repeat(64),
          title: "Missing settlement fixture",
          sku: "fixture",
          edition: "1",
          priceCents: 349,
          currency: "USD",
          state: "received_review",
          method: "card",
          receipt: { incomingMicroUsdc: "3100000" },
          legal: product.legal,
          assets: [
            { filename: "guide.pdf", mime: "application/pdf", bytes: 42 },
          ],
        },
      ],
    }));
    expect(doc.body.textContent).toContain(shopOwnerCopy.ru.unverified);
    expect(doc.body.textContent).not.toContain("3.490000 USDC");
    const form = doc.querySelector("#owner-orders form") as HTMLFormElement,
      inputs = form.querySelectorAll<HTMLInputElement>("input");
    inputs[0].value = orderId;
    inputs[1].checked = true;
    form.querySelector("textarea")!.value = "Reviewed isolated fixture only";
    form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    expect(form.querySelector("button")?.disabled).toBe(true);
    dom.window.close();
  });
  it("shows a readable owner receipt time with timezone rather than internal epoch milliseconds", async () => {
    const receivedAt = Date.UTC(2026, 11, 5, 12, 0, 0);
    const { doc, dom } = await browser("owner", "de", () => ({
      orders: [
        {
          ...purchasedOrder(),
          method: "card",
          state: "received_review",
          receipt: {
            incomingMicroUsdc: "3100000",
            merchantMicroUsdc: "2700000",
            receivedAt,
          },
          assets: [
            { filename: "guide.pdf", mime: "application/pdf", bytes: 42 },
          ],
        },
      ],
    }));
    const labels = Array.from(doc.querySelectorAll("#owner-orders dt"));
    const displayed = labels.find(
      label => label.textContent === shopOwnerCopy.de.received
    )?.nextElementSibling?.textContent;
    expect(displayed).toBe(
      new Date(receivedAt).toLocaleString("de", { timeZoneName: "short" })
    );
    expect(displayed).not.toContain(String(receivedAt));
    dom.window.close();
  });
  it("does not claim an owner decision failed to save when acceptance succeeds but reloading fails", async () => {
    const orderId = "12345678-1234-4234-8234-123456789abc";
    let accepted = false;
    const review = {
      orderId,
      reviewHash: "a".repeat(64),
      title: "Isolated review fixture",
      sku: "fixture",
      edition: "1",
      priceCents: 349,
      currency: "USD",
      state: "received_review",
      method: "card",
      receipt: { incomingMicroUsdc: "3100000", merchantMicroUsdc: "2700000" },
      legal: product.legal,
      assets: [{ filename: "guide.pdf", mime: "application/pdf", bytes: 42 }],
    };
    const { doc, dom, fetch } = await browser("owner", "en", path => {
      if (path.endsWith("/accept")) {
        accepted = true;
        return { confirmed: true };
      }
      if (accepted)
        throw Error("Fixture reload failure after a saved decision");
      return { orders: [review] };
    });
    const form = doc.querySelector("#owner-orders form") as HTMLFormElement,
      inputs = form.querySelectorAll<HTMLInputElement>("input");
    inputs[0].value = orderId;
    inputs[1].checked = true;
    form.querySelector("textarea")!.value = "Reviewed isolated fixture only";
    form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(accepted).toBe(true);
    expect(doc.getElementById("notice")?.textContent).toBe(
      shopOwnerCopy.en.failed
    );
    expect(doc.getElementById("notice")?.textContent).not.toContain(
      "was not saved"
    );
    expect(form.querySelector("button")?.disabled).toBe(true);
    expect(
      fetch.mock.calls.filter(([path]) => path.endsWith("/accept"))
    ).toHaveLength(1);
    dom.window.close();
  });
  it.each(["crypto", "card"])(
    "looks up a paid %s order and revokes only download access with an explicit bound decision",
    async method => {
      const item = { ...purchasedOrder(), method };
      let revoked = false,
        decision: any;
      const { doc, dom, fetch } = await browser("owner", "en", (path, body) => {
        if (path === "/api/shop/owner/reviews") return { orders: [] };
        if (path.endsWith("/revoke")) {
          decision = body;
          revoked = true;
          return { state: "revoked" };
        }
        return revoked
          ? {
              ...item,
              state: "revoked",
              access: { ...item.access, state: "revoked" },
              accessRevocations: [
                {
                  actorId: "fixture-owner",
                  note: "Fixture access revocation",
                  at: "2026-12-05T00:00:00Z",
                },
              ],
            }
          : item;
      });
      await lookupOwnerOrder(doc, dom, item.orderId.toUpperCase());
      expect(doc.getElementById("owner-order-result")?.textContent).toContain(
        item.title
      );
      expect(doc.getElementById("owner-order-result")?.textContent).toContain(
        shopOwnerAccessCopy.en.notice
      );
      const form = doc.querySelector<HTMLFormElement>(
        '#owner-order-result form[data-action="revoke"]'
      )!;
      expect(
        form.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked
      ).toBe(false);
      acknowledgeOwnerAction(form, dom, "another-order");
      expect(form.querySelector("button")?.disabled).toBe(true);
      acknowledgeOwnerAction(form, dom, item.orderId);
      expect(form.querySelector("button")?.disabled).toBe(false);
      form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(decision).toEqual({
        typedOrderId: item.orderId,
        reviewHash: item.reviewHash,
        checked: true,
        note: "Reviewed isolated fixture and its current access",
      });
      expect(doc.getElementById("owner-order-result")?.textContent).toContain(
        "fixture-owner"
      );
      expect(
        doc.querySelector<HTMLButtonElement>(
          '#owner-order-result form[data-action="revoke"] button'
        )?.disabled
      ).toBe(true);
      expect(
        fetch.mock.calls
          .filter(([, options]) => options?.body)
          .map(([path]) => path)
      ).toEqual([`/api/shop/owner/orders/${item.orderId}/revoke`]);
      dom.window.close();
    }
  );
  it.each(["waiting", "expired", "revoked"])(
    "does not offer an access revocation for an order in %s state",
    async state => {
      const item = { ...purchasedOrder(), state };
      const { doc, dom, fetch } = await browser("owner", "es", path =>
        path === "/api/shop/owner/reviews" ? { orders: [] } : item
      );
      await lookupOwnerOrder(doc, dom, item.orderId);
      const form = doc.querySelector<HTMLFormElement>(
        '#owner-order-result form[data-action="revoke"]'
      )!;
      acknowledgeOwnerAction(form, dom, item.orderId);
      expect(form.querySelector("button")?.disabled).toBe(true);
      form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(fetch.mock.calls.some(([, options]) => options?.body)).toBe(false);
      dom.window.close();
    }
  );
  it("displays an expired access window accurately even when the stored grant is still marked active", async () => {
    const item = {
      ...purchasedOrder(),
      access: { state: "active", expiresAt: "2020-01-01T00:00:00Z" },
    };
    const { doc, dom } = await browser("owner", "de", path =>
      path === "/api/shop/owner/reviews" ? { orders: [] } : item
    );
    await lookupOwnerOrder(doc, dom, item.orderId);
    expect(doc.getElementById("owner-order-result")?.textContent).toContain(
      shopOwnerAccessCopy.de.states.expired
    );
    const form = doc.querySelector<HTMLFormElement>(
      '#owner-order-result form[data-action="revoke"]'
    )!;
    acknowledgeOwnerAction(form, dom, item.orderId);
    expect(form.querySelector("button")?.disabled).toBe(true);
    dom.window.close();
  });
  it.each(
    SHOP_CHECKOUT_LOCALES.flatMap(locale =>
      ["waiting", "expired"].map(state => ({ locale, state }))
    )
  )(
    "rechecks existing card evidence in $locale/$state without approving an order or creating another checkout",
    async ({ locale, state }) => {
      const item = {
        ...purchasedOrder(),
        method: "card",
        state,
        access: {
          state: "pending",
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
        receiptVerification: { pending: true, attempts: 12, verified: false },
      };
      let rechecked = false,
        decision: any;
      const { doc, dom, fetch } = await browser(
        "owner",
        locale,
        (path, body) => {
          if (path === "/api/shop/owner/reviews") return { orders: [] };
          if (path.endsWith("/recheck")) {
            decision = body;
            rechecked = true;
            return { confirmed: false };
          }
          return rechecked
            ? {
                ...item,
                state: "manual_review",
                receiptVerification: {
                  pending: false,
                  attempts: 1,
                  verified: true,
                },
              }
            : item;
        }
      );
      await lookupOwnerOrder(doc, dom, item.orderId);
      const form = doc.querySelector<HTMLFormElement>(
        '#owner-order-result form[data-action="recheck"]'
      )!;
      expect(form.textContent).toContain(shopOwnerRecoveryCopy[locale].notice);
      expect(
        form.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked
      ).toBe(false);
      acknowledgeOwnerAction(form, dom, item.orderId);
      form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(decision).toMatchObject({
        typedOrderId: item.orderId,
        reviewHash: item.reviewHash,
        checked: true,
      });
      expect(doc.getElementById("notice")?.textContent).toBe(
        shopOwnerRecoveryCopy[locale].saved
      );
      expect(
        doc.querySelector('#owner-order-result form[data-action="recheck"]')
      ).toBeNull();
      expect(
        doc.querySelector<HTMLButtonElement>(
          '#owner-order-result form[data-action="revoke"] button'
        )?.disabled
      ).toBe(true);
      expect(
        fetch.mock.calls
          .filter(([, options]) => options?.body)
          .map(([path]) => path)
      ).toEqual([`/api/shop/owner/orders/${item.orderId}/recheck`]);
      dom.window.close();
    }
  );
});
