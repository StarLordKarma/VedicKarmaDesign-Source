import { describe, expect, it, vi } from "vitest";
import {
  createPayPalSandboxClient,
  PayPalSandboxError,
  PAYPAL_SANDBOX_ORIGIN,
  usdCentsToDecimal,
  usdDecimalToCents,
  type PayPalSandboxTransport,
} from "./paypal-sandbox-client";

const config = {
  clientId: "SANDBOX_FIXTURE_CLIENT",
  clientSecret: "fixture-only-secret-not-real",
  expectedMerchantId: "ABCDEFGHJKLMN",
  webhookId: "9BH00000000000000",
};
const ORDER = "5O190127TN364715T",
  CAPTURE = "3C679366HH908993F";
const CREATE_ID = "11111111-1111-4111-8111-111111111111",
  CAPTURE_ID = "22222222-2222-4222-8222-222222222222";
const token = {
  access_token: "offline-access-token-for-fixtures",
  token_type: "Bearer",
  expires_in: 60,
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const orderBody = (status = "CREATED", captureStatus?: string): any => ({
  id: ORDER,
  intent: "CAPTURE",
  status,
  purchase_units: [
    {
      reference_id: "shop-order-17-v1",
      custom_id: "shop-order-17-v1",
      payee: {
        merchant_id: config.expectedMerchantId,
        email_address: "private-fixture@example.test",
      },
      amount: { currency_code: "USD", value: "2.99" },
      ...(captureStatus
        ? {
            payments: {
              captures: [
                {
                  id: CAPTURE,
                  status: captureStatus,
                  final_capture: true,
                  amount: { currency_code: "USD", value: "2.99" },
                  supplementary_data: { related_ids: { order_id: ORDER } },
                },
              ],
            },
          }
        : {}),
    },
  ],
  links: [
    {
      rel: "approve",
      href: `https://www.sandbox.paypal.com/checkoutnow?token=${ORDER}`,
    },
  ],
});
function transport(
  ...responses: (
    | Response
    | ((url: string, init: RequestInit) => Promise<Response>)
  )[]
) {
  const queue = [...responses];
  return vi.fn<PayPalSandboxTransport>(async (url, init) => {
    const next = queue.shift();
    if (!next) throw Error("Unexpected offline request");
    return typeof next === "function" ? next(url, init) : next;
  });
}
function setup(fetcher: PayPalSandboxTransport, extra = {}) {
  const client = createPayPalSandboxClient(config, { fetcher, ...extra });
  const order = client.snapshot({
    reference: "shop-order-17-v1",
    grossCents: 299,
  });
  return { client, order };
}
const headers = () => ({
  "paypal-transmission-id": "b49fb10-1343-11ef-ac58-e32457403f67",
  "paypal-transmission-time": "2026-12-04T00:00:00Z",
  "paypal-auth-algo": "SHA256withRSA",
  "paypal-transmission-sig": Buffer.alloc(256, 1).toString("base64"),
  "paypal-cert-url":
    "https://api.sandbox.paypal.com/v1/notifications/certs/CERT-fixture",
});
const event = Buffer.from(
  '{\n "event_type" : "PAYMENT.CAPTURE.COMPLETED",\n "id": "WH-FIXTURE-17", "resource": { "private": "fixture body" }\n}'
);

describe("sandbox protocol and immutable amounts", () => {
  it.each([
    [1, "0.01"],
    [299, "2.99"],
    [100_000_000, "1000000.00"],
  ] as const)("round trips exact USD cents %s", (cents, decimal) => {
    expect(usdCentsToDecimal(cents)).toBe(decimal);
    expect(usdDecimalToCents(decimal)).toBe(cents);
  });
  it.each([0, -1, 299.1, NaN, Infinity, 100_000_001])(
    "rejects unsafe input cents %s",
    value => expect(() => usdCentsToDecimal(value)).toThrow("INVALID_INPUT")
  );
  it.each([
    299,
    "2.9",
    "2",
    "02.99",
    "2.990",
    "2.99e0",
    "-2.99",
    "0.00",
    "1,00",
    "9999999.99",
  ])("rejects noncanonical provider money %s", value =>
    expect(() => usdDecimalToCents(value)).toThrow("INVALID_RESPONSE")
  );
  it("creates a real request with OAuth, fixed merchant, exact amount and a caller-persisted request ID", async () => {
    const fetcher = transport(json(token), json(orderBody(), 201));
    const { client, order } = setup(fetcher);
    const result = await client.createOrder({ order, requestId: CREATE_ID });
    expect(Object.isFrozen(order)).toBe(true);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.snapshot)).toBe(true);
    expect(result).toMatchObject({
      environment: "sandbox",
      id: ORDER,
      status: "CREATED",
      capture: null,
    });
    expect(result.approvalUrl).toBe(
      `https://www.sandbox.paypal.com/checkoutnow?token=${ORDER}`
    );
    expect(fetcher.mock.calls[0][0]).toBe(
      `${PAYPAL_SANDBOX_ORIGIN}/v1/oauth2/token`
    );
    expect(fetcher.mock.calls[0][1].body).toBe("grant_type=client_credentials");
    expect(
      new Headers(fetcher.mock.calls[0][1].headers).get("authorization")
    ).toBe(
      `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`
    );
    const [url, init] = fetcher.mock.calls[1];
    expect(url).toBe(`${PAYPAL_SANDBOX_ORIGIN}/v2/checkout/orders`);
    expect(init.redirect).toBe("error");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init.headers).get("PayPal-Request-Id")).toBe(CREATE_ID);
    expect(new Headers(init.headers).get("Prefer")).toBe(
      "return=representation"
    );
    expect(JSON.parse(String(init.body))).toEqual({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: order.reference,
          custom_id: order.reference,
          payee: { merchant_id: config.expectedMerchantId },
          amount: { currency_code: "USD", value: "2.99" },
        },
      ],
    });
    expect(JSON.stringify(client)).toBe("{}");
    expect(JSON.stringify(result)).not.toMatch(
      /access.token|secret|email|private-fixture/
    );
  });
  it("never rebinds when the constructor config or input object is mutated later", async () => {
    const fetcher = transport(json(token), json(orderBody(), 201));
    const mutable = { ...config };
    const client = createPayPalSandboxClient(mutable, { fetcher });
    mutable.expectedMerchantId = "PQRSTUVWXYZ23";
    mutable.clientSecret = "changed-after-construction";
    const source = { reference: "shop-order-17-v1", grossCents: 299 };
    const order = client.snapshot(source);
    source.grossCents = 1;
    expect(
      (await client.createOrder({ order, requestId: CREATE_ID })).snapshot
        .grossCents
    ).toBe(299);
    expect(
      new Headers(fetcher.mock.calls[0][1].headers).get("Authorization")
    ).toBe(
      `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`
    );
  });
  it("retries the same operation with the same request ID and rejects changed or cross-operation reuse", async () => {
    const fetcher = transport(
      json(token),
      json(orderBody(), 201),
      json(orderBody())
    );
    const { client, order } = setup(fetcher);
    await client.createOrder({ order, requestId: CREATE_ID });
    await client.createOrder({ order, requestId: CREATE_ID });
    expect(
      fetcher.mock.calls
        .slice(1)
        .map(call => new Headers(call[1].headers).get("PayPal-Request-Id"))
    ).toEqual([CREATE_ID, CREATE_ID]);
    await expect(
      client.createOrder({
        order: client.snapshot({
          reference: "other-reference",
          grossCents: 299,
        }),
        requestId: CREATE_ID,
      })
    ).rejects.toMatchObject({ code: "REQUEST_ID_REUSED" });
    await expect(
      client.captureOrder({ orderId: ORDER, order, requestId: CREATE_ID })
    ).rejects.toMatchObject({ code: "REQUEST_ID_REUSED" });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("caches OAuth, shares concurrent authentication, and refreshes before expiry", async () => {
    let time = 0;
    const fetcher = transport(
      json(token),
      json(orderBody("APPROVED")),
      json(orderBody("APPROVED")),
      json(token),
      json(orderBody("APPROVED"))
    );
    const { client, order } = setup(fetcher, { now: () => time });
    await Promise.all([
      client.getOrder({ orderId: ORDER, order }),
      client.getOrder({ orderId: ORDER, order }),
    ]);
    expect(
      fetcher.mock.calls.filter(call => call[0].endsWith("/token"))
    ).toHaveLength(1);
    time = 55_000;
    await client.getOrder({ orderId: ORDER, order });
    expect(
      fetcher.mock.calls.filter(call => call[0].endsWith("/token"))
    ).toHaveLength(2);
  });
  it("returns capture facts without claiming fulfillment or treating payer approval as paid", async () => {
    const fetcher = transport(
      json(token),
      json(orderBody("APPROVED")),
      json(orderBody("COMPLETED", "COMPLETED")),
      json(orderBody("COMPLETED", "PENDING")),
      json(orderBody("COMPLETED", "REFUNDED"))
    );
    const { client, order } = setup(fetcher);
    const approved = await client.getOrder({ orderId: ORDER, order });
    expect(approved.capture).toBeNull();
    const completed = await client.captureOrder({
      orderId: ORDER,
      order,
      requestId: CAPTURE_ID,
    });
    expect(completed.capture).toEqual({
      id: CAPTURE,
      status: "COMPLETED",
      grossCents: 299,
      currency: "USD",
      finalCapture: true,
    });
    expect(fetcher.mock.calls[2][0]).toBe(
      `${PAYPAL_SANDBOX_ORIGIN}/v2/checkout/orders/${ORDER}/capture`
    );
    expect(
      new Headers(fetcher.mock.calls[2][1].headers).get("PayPal-Request-Id")
    ).toBe(CAPTURE_ID);
    expect(
      (await client.getOrder({ orderId: ORDER, order })).capture?.status
    ).toBe("PENDING");
    expect(
      (await client.getOrder({ orderId: ORDER, order })).capture?.status
    ).toBe("REFUNDED");
    for (const result of [approved, completed])
      expect(result).not.toHaveProperty("paid");
    expect(completed).not.toHaveProperty("entitlement");
  });
});

describe("provider and order binding failures", () => {
  const mutations: [string, (body: any) => void][] = [
    [
      "order id",
      body => {
        body.id = "DIFFERENTORDER";
      },
    ],
    [
      "merchant",
      body => {
        body.purchase_units[0].payee.merchant_id = "PQRSTUVWXYZ23";
      },
    ],
    [
      "reference",
      body => {
        body.purchase_units[0].reference_id = "another-order";
      },
    ],
    [
      "custom id",
      body => {
        body.purchase_units[0].custom_id = "another-order";
      },
    ],
    [
      "gross amount",
      body => {
        body.purchase_units[0].amount.value = "2.98";
      },
    ],
    [
      "currency",
      body => {
        body.purchase_units[0].amount.currency_code = "EUR";
      },
    ],
    [
      "extra unit",
      body => {
        body.purchase_units.push(structuredClone(body.purchase_units[0]));
      },
    ],
    [
      "capture amount",
      body => {
        body.purchase_units[0].payments.captures[0].amount.value = "0.01";
      },
    ],
    [
      "capture currency",
      body => {
        body.purchase_units[0].payments.captures[0].amount.currency_code =
          "EUR";
      },
    ],
    [
      "capture order",
      body => {
        body.purchase_units[0].payments.captures[0].supplementary_data.related_ids.order_id =
          "OTHER";
      },
    ],
    [
      "partial capture",
      body => {
        body.purchase_units[0].payments.captures[0].final_capture = false;
      },
    ],
    [
      "extra capture",
      body => {
        body.purchase_units[0].payments.captures.push(
          structuredClone(body.purchase_units[0].payments.captures[0])
        );
      },
    ],
    [
      "live approval link",
      body => {
        body.links[0].href = `https://www.paypal.com/checkoutnow?token=${ORDER}`;
      },
    ],
    [
      "wrong approval token",
      body => {
        body.links[0].href =
          "https://www.sandbox.paypal.com/checkoutnow?token=OTHER";
      },
    ],
  ];
  it.each(mutations)("rejects mismatched %s", async (_label, mutate) => {
    const body = orderBody("COMPLETED", "COMPLETED");
    mutate(body);
    const { client, order } = setup(transport(json(token), json(body)));
    await expect(
      client.getOrder({ orderId: ORDER, order })
    ).rejects.toMatchObject({ code: "ORDER_BINDING_MISMATCH" });
  });
  it.each([
    "../private",
    "https://example.test/",
    "LOWERcase",
    "A".repeat(37),
    "",
  ])("rejects unsafe provider IDs before any request: %s", async orderId => {
    const fetcher = transport();
    const { client, order } = setup(fetcher);
    await expect(client.getOrder({ orderId, order })).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    {},
    { ...config, expectedMerchantId: "recipient@example.test" },
    { ...config, clientSecret: "bad\nsecret" },
    { ...config, webhookId: "WEBHOOK_ID" },
  ])("rejects absent or unsafe configuration without echoing it", input => {
    expect(() => createPayPalSandboxClient(input as typeof config)).toThrow(
      "INVALID_CONFIG"
    );
  });
});

describe("bounded transport and safe errors", () => {
  it.each([
    [401, "AUTH_REJECTED"],
    [403, "AUTH_REJECTED"],
    [429, "API_RATE_LIMITED"],
    [500, "API_UNAVAILABLE"],
    [400, "API_REJECTED"],
  ] as const)(
    "sanitizes HTTP %s without provider detail",
    async (status, code) => {
      const fetcher = transport(
        json(
          { error: `${config.clientSecret} private-fixture@example.test` },
          status
        )
      );
      const { client, order } = setup(fetcher);
      const error = await client
        .getOrder({ orderId: ORDER, order })
        .catch(value => value);
      expect(error).toBeInstanceOf(PayPalSandboxError);
      expect(error.code).toBe(code);
      expect(error.message).toBe(code);
      expect(JSON.stringify(error)).not.toMatch(/secret|email|private-fixture/);
      expect(error.cause).toBeUndefined();
    }
  );
  it("does not automatically retry charge requests and invalidates a rejected cached token", async () => {
    const fetcher = transport(
      json(token),
      json({}, 401),
      json(token),
      json(orderBody("APPROVED"))
    );
    const { client, order } = setup(fetcher);
    await expect(
      client.getOrder({ orderId: ORDER, order })
    ).rejects.toMatchObject({ code: "AUTH_REJECTED" });
    expect(fetcher).toHaveBeenCalledTimes(2);
    await client.getOrder({ orderId: ORDER, order });
    expect(
      fetcher.mock.calls.filter(call => call[0].endsWith("/token"))
    ).toHaveLength(2);
  });
  it("times out both an unresolved fetch and a stalled response body", async () => {
    const hangingFetch: PayPalSandboxTransport = () => new Promise(() => {});
    const first = setup(hangingFetch, { timeoutMs: 15 });
    await expect(
      first.client.getOrder({ orderId: ORDER, order: first.order })
    ).rejects.toMatchObject({ code: "REQUEST_TIMEOUT" });
    const body = new ReadableStream<Uint8Array>({
      pull: () => new Promise(() => {}),
    });
    const second = setup(
      transport(
        new Response(body, { headers: { "content-type": "application/json" } })
      ),
      { timeoutMs: 15 }
    );
    await expect(
      second.client.getOrder({ orderId: ORDER, order: second.order })
    ).rejects.toMatchObject({ code: "REQUEST_TIMEOUT" });
  });
  it("sanitizes network failures without preserving secret-bearing error causes", async () => {
    const { client, order } = setup(async () => {
      throw Error(config.clientSecret);
    });
    await expect(
      client.getOrder({ orderId: ORDER, order })
    ).rejects.toMatchObject({
      code: "NETWORK_FAILURE",
      message: "NETWORK_FAILURE",
    });
  });
  it.each([
    [
      "redirect",
      () =>
        new Response(null, {
          status: 302,
          headers: { location: "https://api-m.paypal.com/" },
        }),
      "UNEXPECTED_REDIRECT",
    ],
    [
      "bad JSON",
      () =>
        new Response("broken secret", {
          headers: { "content-type": "application/json" },
        }),
      "INVALID_RESPONSE",
    ],
    ["array JSON", () => json([]), "INVALID_RESPONSE"],
    [
      "wrong media type",
      () => new Response("{}", { headers: { "content-type": "text/html" } }),
      "INVALID_RESPONSE",
    ],
    [
      "declared oversized",
      () =>
        new Response("{}", {
          headers: {
            "content-type": "application/json",
            "content-length": "999999",
          },
        }),
      "RESPONSE_TOO_LARGE",
    ],
    [
      "streamed oversized",
      () =>
        new Response("x".repeat(256 * 1024 + 1), {
          headers: { "content-type": "application/json" },
        }),
      "RESPONSE_TOO_LARGE",
    ],
    [
      "unsafe token",
      () =>
        json({ ...token, access_token: "unsafe\nvalue-that-cannot-be-header" }),
      "INVALID_RESPONSE",
    ],
  ] as const)("rejects %s responses", async (_label, response, code) => {
    const { client, order } = setup(transport(response()));
    await expect(
      client.getOrder({ orderId: ORDER, order })
    ).rejects.toMatchObject({ code });
  });
});

describe("asynchronous official sandbox webhook verification", () => {
  it.each(["SUCCESS", "FAILURE"])(
    "returns signature facts for %s without financial or fulfillment claims",
    async status => {
      const fetcher = transport(
        json(token),
        json({ verification_status: status })
      );
      const { client } = setup(fetcher);
      const result = await client.verifyWebhook({
        rawBody: event,
        headers: headers(),
      });
      expect(result).toEqual({
        environment: "sandbox",
        signatureVerified: status === "SUCCESS",
        eventId: "WH-FIXTURE-17",
        eventType: "PAYMENT.CAPTURE.COMPLETED",
      });
      const [url, init] = fetcher.mock.calls[1];
      expect(url).toBe(
        `${PAYPAL_SANDBOX_ORIGIN}/v1/notifications/verify-webhook-signature`
      );
      expect(String(init.body)).toContain(event.toString("utf8"));
      expect(JSON.parse(String(init.body)).webhook_id).toBe(config.webhookId);
      expect(
        fetcher.mock.calls.every(call =>
          call[0].startsWith(PAYPAL_SANDBOX_ORIGIN + "/")
        )
      ).toBe(true);
      expect(fetcher.mock.calls.some(call => call[0].includes("/certs/"))).toBe(
        false
      );
      expect(result).not.toHaveProperty("paid");
    }
  );
  it.each([
    ["missing header", { "paypal-transmission-id": undefined }],
    [
      "arbitrary certificate",
      { "paypal-cert-url": "http://127.0.0.1/private" },
    ],
    [
      "live certificate",
      {
        "paypal-cert-url": "https://api.paypal.com/v1/notifications/certs/CERT",
      },
    ],
    [
      "certificate query",
      {
        "paypal-cert-url":
          "https://api.sandbox.paypal.com/v1/notifications/certs/CERT?target=private",
      },
    ],
    [
      "header injection",
      { "paypal-transmission-id": "hello\r\nAuthorization: private" },
    ],
    ["wrong algorithm", { "paypal-auth-algo": "none" }],
    ["invalid signature", { "paypal-transmission-sig": "bad" }],
    ["invalid time", { "paypal-transmission-time": "yesterday" }],
  ] as const)(
    "rejects %s before making even an OAuth request",
    async (_label, patch) => {
      const fetcher = transport();
      const { client } = setup(fetcher);
      await expect(
        client.verifyWebhook({
          rawBody: event,
          headers: { ...headers(), ...patch },
        })
      ).rejects.toMatchObject({ code: "INVALID_WEBHOOK" });
      expect(fetcher).not.toHaveBeenCalled();
    }
  );
  it("rejects ambiguous duplicate headers, parsed bodies and oversized raw events", async () => {
    const fetcher = transport();
    const { client } = setup(fetcher);
    await expect(
      client.verifyWebhook({
        rawBody: event,
        headers: { ...headers(), "PayPal-Transmission-Id": "another" },
      })
    ).rejects.toMatchObject({ code: "INVALID_WEBHOOK" });
    await expect(
      client.verifyWebhook({ rawBody: {} as Uint8Array, headers: headers() })
    ).rejects.toMatchObject({ code: "INVALID_WEBHOOK" });
    await expect(
      client.verifyWebhook({ rawBody: Buffer.alloc(65537), headers: headers() })
    ).rejects.toMatchObject({ code: "INVALID_WEBHOOK" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("fails closed if the provider returns an unknown verification result", async () => {
    const { client } = setup(
      transport(json(token), json({ verification_status: "PENDING" }))
    );
    await expect(
      client.verifyWebhook({ rawBody: event, headers: headers() })
    ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});
