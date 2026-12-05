/** Server-only protocol client. Not registered by the application; sandbox only.
 * It reports provider facts, never a paid order, entitlement or fulfillment grant.
 */
import { Buffer } from "node:buffer";

export const PAYPAL_SANDBOX_ORIGIN = "https://api-m.sandbox.paypal.com";
const MAX_RESPONSE_BYTES = 256 * 1024;
const MAX_WEBHOOK_BYTES = 64 * 1024;
const ORDER_ID = /^[A-Z0-9]{1,36}$/;
const MERCHANT_ID = /^[2-9A-HJ-NP-Z]{13}$/;
const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,126}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORDER_STATUSES = [
  "CREATED",
  "SAVED",
  "APPROVED",
  "VOIDED",
  "COMPLETED",
  "PAYER_ACTION_REQUIRED",
] as const;
const CAPTURE_STATUSES = [
  "COMPLETED",
  "PENDING",
  "DECLINED",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
] as const;
export type PayPalSandboxErrorCode =
  | "SERVER_ONLY"
  | "INVALID_CONFIG"
  | "INVALID_INPUT"
  | "REQUEST_ID_REUSED"
  | "REQUEST_LIMIT"
  | "REQUEST_TIMEOUT"
  | "NETWORK_FAILURE"
  | "AUTH_REJECTED"
  | "API_REJECTED"
  | "API_RATE_LIMITED"
  | "API_UNAVAILABLE"
  | "UNEXPECTED_REDIRECT"
  | "RESPONSE_TOO_LARGE"
  | "INVALID_RESPONSE"
  | "ORDER_BINDING_MISMATCH"
  | "INVALID_WEBHOOK";
export class PayPalSandboxError extends Error {
  readonly code: PayPalSandboxErrorCode;
  constructor(code: PayPalSandboxErrorCode) {
    super(code);
    this.name = "PayPalSandboxError";
    this.code = code;
  }
}
function fail(code: PayPalSandboxErrorCode): never {
  throw new PayPalSandboxError(code);
}
const record = (value: unknown): Record<string, any> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : null;

export type SandboxOrderSnapshot = Readonly<{
  reference: string;
  grossCents: number;
  currency: "USD";
  merchantId: string;
}>;
export type SandboxCapture = Readonly<{
  id: string;
  status: (typeof CAPTURE_STATUSES)[number];
  grossCents: number;
  currency: "USD";
  finalCapture: boolean;
}>;
export type SandboxOrder = Readonly<{
  environment: "sandbox";
  id: string;
  status: (typeof ORDER_STATUSES)[number];
  snapshot: SandboxOrderSnapshot;
  approvalUrl: string | null;
  capture: SandboxCapture | null;
}>;
export type SandboxWebhookVerification = Readonly<{
  environment: "sandbox";
  signatureVerified: boolean;
  eventId: string;
  eventType: string;
}>;
export type PayPalSandboxConfig = Readonly<{
  clientId: string;
  clientSecret: string;
  expectedMerchantId: string;
  webhookId: string;
}>;
export type PayPalSandboxTransport = (
  input: string,
  init: RequestInit
) => Promise<Response>;

export function usdCentsToDecimal(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000)
    fail("INVALID_INPUT");
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
export function usdDecimalToCents(value: unknown): number {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,6})\.\d{2}$/.test(value))
    fail("INVALID_RESPONSE");
  const [whole, fraction] = value.split(".");
  const cents = Number(whole) * 100 + Number(fraction);
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000)
    fail("INVALID_RESPONSE");
  return cents;
}

/** No environment reads, application registration, account lookup or live URL option. */
export function createPayPalSandboxClient(
  config: PayPalSandboxConfig,
  options: {
    fetcher?: PayPalSandboxTransport;
    timeoutMs?: number;
    now?: () => number;
  } = {}
) {
  if (typeof window !== "undefined") fail("SERVER_ONLY");
  if (
    !config ||
    typeof config.clientId !== "string" ||
    !/^[A-Za-z0-9_-]{8,256}$/.test(config.clientId) ||
    typeof config.clientSecret !== "string" ||
    !/^[\x21-\x39\x3b-\x7e]{8,512}$/.test(config.clientSecret) ||
    !MERCHANT_ID.test(config.expectedMerchantId) ||
    !/^[A-Z0-9]{5,64}$/.test(config.webhookId)
  )
    fail("INVALID_CONFIG");
  // Capture primitive values so later mutation of the caller's object cannot rebind the client.
  const { clientId, clientSecret, expectedMerchantId, webhookId } = config;
  const fetcher = options.fetcher ?? ((url, init) => fetch(url, init));
  const timeoutMs = options.timeoutMs ?? 10_000;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 5 || timeoutMs > 30_000)
    fail("INVALID_CONFIG");
  const now = options.now ?? Date.now;
  let token: { value: string; expiresAt: number } | null = null;
  let tokenPending: Promise<string> | null = null;
  const requestBindings = new Map<string, string>();

  function snapshot(input: {
    reference: string;
    grossCents: number;
    currency?: "USD";
  }): SandboxOrderSnapshot {
    if (
      !input ||
      typeof input.reference !== "string" ||
      !REFERENCE.test(input.reference) ||
      (input.currency !== undefined && input.currency !== "USD")
    )
      fail("INVALID_INPUT");
    usdCentsToDecimal(input.grossCents);
    return Object.freeze({
      reference: input.reference,
      grossCents: input.grossCents,
      currency: "USD",
      merchantId: expectedMerchantId,
    });
  }
  function boundSnapshot(input: SandboxOrderSnapshot): SandboxOrderSnapshot {
    if (
      !input ||
      input.currency !== "USD" ||
      input.merchantId !== expectedMerchantId
    )
      fail("INVALID_INPUT");
    return snapshot(input);
  }
  function bindRequest(
    id: string,
    operation: string,
    order: SandboxOrderSnapshot
  ) {
    if (typeof id !== "string" || !UUID.test(id)) fail("INVALID_INPUT");
    const binding = JSON.stringify([
      operation,
      order.reference,
      order.grossCents,
      order.currency,
      order.merchantId,
    ]);
    const existing = requestBindings.get(id);
    if (existing && existing !== binding) fail("REQUEST_ID_REUSED");
    if (!existing && requestBindings.size >= 1024) fail("REQUEST_LIMIT");
    requestBindings.set(id, binding);
  }
  function abortable<T>(
    operation: Promise<T>,
    signal: AbortSignal
  ): Promise<T> {
    if (signal.aborted)
      return Promise.reject(new PayPalSandboxError("REQUEST_TIMEOUT"));
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(new PayPalSandboxError("REQUEST_TIMEOUT"));
      signal.addEventListener("abort", onAbort, { once: true });
      operation
        .then(resolve, reject)
        .finally(() => signal.removeEventListener("abort", onAbort));
    });
  }
  async function request(
    path: string,
    init: {
      method: "POST" | "GET";
      authorization: string;
      body?: string;
      form?: boolean;
      requestId?: string;
    }
  ): Promise<Record<string, any>> {
    const url = PAYPAL_SANDBOX_ORIGIN + path;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response | undefined;
    try {
      response = await abortable(
        fetcher(url, {
          method: init.method,
          redirect: "error",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
            Authorization: init.authorization,
            ...(init.body !== undefined
              ? {
                  "Content-Type": init.form
                    ? "application/x-www-form-urlencoded"
                    : "application/json",
                }
              : {}),
            ...(!init.form ? { Prefer: "return=representation" } : {}),
            ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
          },
          ...(init.body !== undefined ? { body: init.body } : {}),
        }),
        controller.signal
      );
      if (
        response.redirected ||
        (response.url && response.url !== url) ||
        (response.status >= 300 && response.status < 400)
      )
        fail("UNEXPECTED_REDIRECT");
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          token = null;
          fail("AUTH_REJECTED");
        }
        if (response.status === 429) fail("API_RATE_LIMITED");
        if (response.status >= 500) fail("API_UNAVAILABLE");
        fail("API_REJECTED");
      }
      if (
        !/^application\/json(?:\s*;|$)/i.test(
          response.headers.get("content-type") || ""
        )
      )
        fail("INVALID_RESPONSE");
      const declared = response.headers.get("content-length");
      if (
        declared &&
        (!/^\d+$/.test(declared) || Number(declared) > MAX_RESPONSE_BYTES)
      )
        fail("RESPONSE_TOO_LARGE");
      if (!response.body) fail("INVALID_RESPONSE");
      const reader = response.body.getReader(),
        chunks: Uint8Array[] = [];
      let total = 0;
      try {
        while (true) {
          const part = await abortable(reader.read(), controller.signal);
          if (part.done) break;
          total += part.value.byteLength;
          if (total > MAX_RESPONSE_BYTES) fail("RESPONSE_TOO_LARGE");
          chunks.push(part.value);
        }
      } finally {
        void reader.cancel().catch(() => undefined);
      }
      const raw = Buffer.concat(chunks, total);
      let parsed: unknown;
      try {
        parsed = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(raw)
        );
      } catch {
        fail("INVALID_RESPONSE");
      }
      const result = record(parsed);
      if (!result) fail("INVALID_RESPONSE");
      return result;
    } catch (error) {
      if (error instanceof PayPalSandboxError) throw error;
      if (controller.signal.aborted) fail("REQUEST_TIMEOUT");
      throw new PayPalSandboxError("NETWORK_FAILURE");
    } finally {
      clearTimeout(timer);
      if (response?.body && !response.body.locked)
        void response.body.cancel().catch(() => undefined);
    }
  }
  async function accessToken(): Promise<string> {
    if (token && token.expiresAt > now()) return token.value;
    if (tokenPending) return tokenPending;
    tokenPending = (async () => {
      const value = await request("/v1/oauth2/token", {
        method: "POST",
        authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64")}`,
        body: "grant_type=client_credentials",
        form: true,
      });
      if (
        value.token_type !== "Bearer" ||
        typeof value.access_token !== "string" ||
        !/^[A-Za-z0-9._~+\/-]{20,4096}={0,2}$/.test(value.access_token) ||
        !Number.isSafeInteger(value.expires_in) ||
        value.expires_in <= 0 ||
        value.expires_in > 86_400
      )
        fail("INVALID_RESPONSE");
      token = {
        value: value.access_token,
        expiresAt:
          now() +
          (value.expires_in - Math.min(30, value.expires_in / 10)) * 1000,
      };
      return token.value;
    })();
    try {
      return await tokenPending;
    } finally {
      tokenPending = null;
    }
  }
  async function authorized(
    path: string,
    method: "POST" | "GET",
    body?: string,
    requestId?: string
  ) {
    return request(path, {
      method,
      authorization: `Bearer ${await accessToken()}`,
      ...(body !== undefined ? { body } : {}),
      ...(requestId ? { requestId } : {}),
    });
  }
  function checkAmount(value: unknown, order: SandboxOrderSnapshot) {
    const amount = record(value);
    if (
      !amount ||
      amount.currency_code !== "USD" ||
      usdDecimalToCents(amount.value) !== order.grossCents
    )
      fail("ORDER_BINDING_MISMATCH");
  }
  function orderView(
    value: Record<string, any>,
    order: SandboxOrderSnapshot,
    expectedId?: string
  ): SandboxOrder {
    if (
      typeof value.id !== "string" ||
      !ORDER_ID.test(value.id) ||
      !ORDER_STATUSES.includes(value.status) ||
      value.intent !== "CAPTURE"
    )
      fail("INVALID_RESPONSE");
    if (expectedId && value.id !== expectedId) fail("ORDER_BINDING_MISMATCH");
    if (
      !Array.isArray(value.purchase_units) ||
      value.purchase_units.length !== 1
    )
      fail("ORDER_BINDING_MISMATCH");
    const unit = record(value.purchase_units[0]);
    if (
      !unit ||
      unit.reference_id !== order.reference ||
      unit.custom_id !== order.reference ||
      record(unit.payee)?.merchant_id !== expectedMerchantId
    )
      fail("ORDER_BINDING_MISMATCH");
    checkAmount(unit.amount, order);
    const captures = record(unit.payments)?.captures;
    if (
      captures !== undefined &&
      (!Array.isArray(captures) || captures.length > 1)
    )
      fail("ORDER_BINDING_MISMATCH");
    let capture: SandboxCapture | null = null;
    if (captures?.length) {
      const c = record(captures[0]);
      if (
        !c ||
        typeof c.id !== "string" ||
        !ORDER_ID.test(c.id) ||
        !CAPTURE_STATUSES.includes(c.status) ||
        typeof c.final_capture !== "boolean"
      )
        fail("INVALID_RESPONSE");
      checkAmount(c.amount, order);
      if (
        c.payee !== undefined &&
        record(c.payee)?.merchant_id !== expectedMerchantId
      )
        fail("ORDER_BINDING_MISMATCH");
      if (
        record(record(c.supplementary_data)?.related_ids)?.order_id !==
          undefined &&
        record(record(c.supplementary_data)?.related_ids)?.order_id !== value.id
      )
        fail("ORDER_BINDING_MISMATCH");
      if (
        c.status === "COMPLETED" &&
        (!c.final_capture || value.status !== "COMPLETED")
      )
        fail("ORDER_BINDING_MISMATCH");
      capture = Object.freeze({
        id: c.id,
        status: c.status,
        grossCents: order.grossCents,
        currency: "USD",
        finalCapture: c.final_capture,
      });
    }
    if (value.status === "COMPLETED" && !capture) fail("INVALID_RESPONSE");
    let approvalUrl: string | null = null;
    if (value.links !== undefined) {
      if (!Array.isArray(value.links)) fail("INVALID_RESPONSE");
      const links = value.links.filter(
        (link: any) => link?.rel === "approve" || link?.rel === "payer-action"
      );
      if (links.length > 1) fail("INVALID_RESPONSE");
      if (links.length) {
        let url: URL;
        try {
          url = new URL(links[0].href);
        } catch {
          fail("INVALID_RESPONSE");
        }
        if (
          url.protocol !== "https:" ||
          !["www.sandbox.paypal.com", "sandbox.paypal.com"].includes(
            url.hostname
          ) ||
          url.port ||
          url.username ||
          url.password ||
          url.pathname !== "/checkoutnow" ||
          url.hash ||
          url.searchParams.get("token") !== value.id ||
          Array.from(url.searchParams.keys()).some(key => key !== "token") ||
          url.searchParams.getAll("token").length !== 1
        )
          fail("ORDER_BINDING_MISMATCH");
        approvalUrl = url.href;
      }
    }
    return Object.freeze({
      environment: "sandbox",
      id: value.id,
      status: value.status,
      snapshot: order,
      approvalUrl,
      capture,
    });
  }
  return Object.freeze({
    snapshot,
    async createOrder(input: {
      order: SandboxOrderSnapshot;
      requestId: string;
    }): Promise<SandboxOrder> {
      const order = boundSnapshot(input?.order);
      bindRequest(input.requestId, "create", order);
      const body = JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: order.reference,
            custom_id: order.reference,
            payee: { merchant_id: expectedMerchantId },
            amount: {
              currency_code: "USD",
              value: usdCentsToDecimal(order.grossCents),
            },
          },
        ],
      });
      return orderView(
        await authorized("/v2/checkout/orders", "POST", body, input.requestId),
        order
      );
    },
    async getOrder(input: {
      orderId: string;
      order: SandboxOrderSnapshot;
    }): Promise<SandboxOrder> {
      const order = boundSnapshot(input?.order);
      if (typeof input.orderId !== "string" || !ORDER_ID.test(input.orderId))
        fail("INVALID_INPUT");
      return orderView(
        await authorized(`/v2/checkout/orders/${input.orderId}`, "GET"),
        order,
        input.orderId
      );
    },
    async captureOrder(input: {
      orderId: string;
      order: SandboxOrderSnapshot;
      requestId: string;
    }): Promise<SandboxOrder> {
      const order = boundSnapshot(input?.order);
      if (typeof input.orderId !== "string" || !ORDER_ID.test(input.orderId))
        fail("INVALID_INPUT");
      bindRequest(input.requestId, `capture:${input.orderId}`, order);
      return orderView(
        await authorized(
          `/v2/checkout/orders/${input.orderId}/capture`,
          "POST",
          "{}",
          input.requestId
        ),
        order,
        input.orderId
      );
    },
    async verifyWebhook(input: {
      rawBody: Uint8Array;
      headers: Readonly<Record<string, string | undefined>>;
    }): Promise<SandboxWebhookVerification> {
      if (
        !input ||
        !(input.rawBody instanceof Uint8Array) ||
        input.rawBody.byteLength === 0 ||
        input.rawBody.byteLength > MAX_WEBHOOK_BYTES ||
        !record(input.headers)
      )
        fail("INVALID_WEBHOOK");
      const header = (name: string) => {
        const keys = Object.keys(input.headers).filter(
          key => key.toLowerCase() === name
        );
        const value = keys.length === 1 ? input.headers[keys[0]] : undefined;
        if (
          typeof value !== "string" ||
          !value ||
          value.length > 4096 ||
          /[\r\n\x00]/.test(value)
        )
          fail("INVALID_WEBHOOK");
        return value;
      };
      const transmissionId = header("paypal-transmission-id"),
        transmissionTime = header("paypal-transmission-time"),
        algorithm = header("paypal-auth-algo"),
        signature = header("paypal-transmission-sig"),
        certUrl = header("paypal-cert-url");
      if (
        !/^[A-Za-z0-9-]{1,128}$/.test(transmissionId) ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(
          transmissionTime
        ) ||
        !Number.isFinite(Date.parse(transmissionTime)) ||
        algorithm !== "SHA256withRSA" ||
        signature.length < 40 ||
        signature.length > 2048 ||
        signature.length % 4 !== 0 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(signature)
      )
        fail("INVALID_WEBHOOK");
      let cert: URL;
      try {
        cert = new URL(certUrl);
      } catch {
        fail("INVALID_WEBHOOK");
      }
      if (
        cert.protocol !== "https:" ||
        !["api.sandbox.paypal.com", "api-m.sandbox.paypal.com"].includes(
          cert.hostname
        ) ||
        cert.username ||
        cert.password ||
        cert.port ||
        cert.search ||
        cert.hash ||
        !/^\/v1\/notifications\/certs\/[A-Za-z0-9-]{1,128}$/.test(cert.pathname)
      )
        fail("INVALID_WEBHOOK");
      let raw: string, event: Record<string, any> | null;
      try {
        raw = new TextDecoder("utf-8", { fatal: true }).decode(input.rawBody);
        event = record(JSON.parse(raw));
      } catch {
        fail("INVALID_WEBHOOK");
      }
      if (
        !event ||
        typeof event.id !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9-]{0,127}$/.test(event.id) ||
        typeof event.event_type !== "string" ||
        !/^[A-Z][A-Z0-9_.]{1,100}$/.test(event.event_type)
      )
        fail("INVALID_WEBHOOK");
      const fields = JSON.stringify({
        transmission_id: transmissionId,
        transmission_time: transmissionTime,
        cert_url: certUrl,
        auth_algo: algorithm,
        transmission_sig: signature,
        webhook_id: webhookId,
      });
      // Embed the original JSON event, preserving its whitespace and key order.
      const body = fields.slice(0, -1) + ',"webhook_event":' + raw + "}";
      const result = await authorized(
        "/v1/notifications/verify-webhook-signature",
        "POST",
        body
      );
      if (!["SUCCESS", "FAILURE"].includes(result.verification_status))
        fail("INVALID_RESPONSE");
      return Object.freeze({
        environment: "sandbox",
        signatureVerified: result.verification_status === "SUCCESS",
        eventId: event.id,
        eventType: event.event_type,
      });
    },
  });
}
