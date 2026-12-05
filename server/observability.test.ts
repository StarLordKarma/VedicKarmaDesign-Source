import { describe, expect, it, vi } from "vitest";
import {
  createRateLimit,
  sanitizeLogMeta,
  trpcRateLimitMiddleware,
  redactRequestPath,
} from "./observability";

function request(ip = "203.0.113.10") {
  return { ip, socket: { remoteAddress: ip }, header: () => undefined } as any;
}

function response() {
  const headers = new Map<string, string | number>();
  return {
    headers,
    setHeader(name: string, value: string | number) {
      headers.set(name, value);
    },
    statusCode: 200,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json: vi.fn(),
  } as any;
}

describe("observability", () => {
  it("does not log private status tokens or document keys", () => {
    expect(redactRequestPath('/sandbox/card/7.'+'a'.repeat(64))).toBe('/sandbox/card/[redacted]');
    expect(redactRequestPath('/card-order/7.'+'a'.repeat(64))).toBe('/card-order/[redacted]');
    expect(redactRequestPath('/api/riskpay-order/7.'+'a'.repeat(64)+'/refund')).toBe('/api/riskpay-order/[redacted]/refund');
    expect(redactRequestPath('/api/card-sandbox/7.'+'b'.repeat(64))).toBe('/api/card-sandbox/[redacted]');
    expect(redactRequestPath('/api/riskpay/callback?order=7&token=secret')).toBe('/api/riskpay/callback');
    expect(redactRequestPath("/status/private-token")).toBe(
      "/status/[redacted]"
    );
    expect(redactRequestPath("/api/client/report/private-token")).toBe(
      "/api/client/report/[redacted]"
    );
    expect(redactRequestPath("/manus-storage/reports/private.pdf")).toBe(
      "/manus-storage/[redacted]"
    );
    expect(redactRequestPath("/health")).toBe("/health");
    expect(redactRequestPath("/api/shop/orders/private-order-token/confirm?email=private")).toBe("/api/shop/orders/[redacted]/confirm");
    expect(redactRequestPath("/api/shop/download/private-grant-token/asset-id")).toBe("/api/shop/download/[redacted]/asset-id");
    expect(redactRequestPath("/shop/order/private-order-token")).toBe("/shop/order/[redacted]");
    expect(redactRequestPath("/shop/pay/private-payment-token")).not.toContain("private-payment-token");
  });
  it("redacts sensitive keys without changing safe metadata", () => {
    expect(
      sanitizeLogMeta({
        requestId: "req-1",
        bookingId: 12,
        email: "person@example.com",
        birthDate: "1990-01-01",
        nested: { token: "secret" },
      })
    ).toEqual({
      requestId: "req-1",
      bookingId: 12,
      email: "[REDACTED]",
      birthDate: "[REDACTED]",
      nested: { token: "[REDACTED]" },
    });
  });

  it("limits a scope per client key and returns retry metadata", () => {
    const limiter = createRateLimit({ name: "test", windowMs: 60_000, max: 2 });
    const next = vi.fn();
    const first = response();
    const second = response();
    const third = response();
    limiter(request(), first, next);
    limiter(request(), second, next);
    limiter(request(), third, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(third.statusCode).toBe(429);
    expect(third.headers.get("Retry-After")).toBeTypeOf("number");
    expect(third.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "rate_limited" })
    );
  });

  it("does not share buckets between client keys", () => {
    const limiter = createRateLimit({
      name: "test-isolated",
      windowMs: 60_000,
      max: 1,
    });
    const next = vi.fn();
    limiter(request("203.0.113.10"), response(), next);
    limiter(request("203.0.113.11"), response(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it("matches mounted tRPC procedures through originalUrl", () => {
    const next = vi.fn();
    for (let index = 0; index < 6; index += 1) {
      const req = {
        ...request("198.51.100.20"),
        originalUrl: "/api/trpc/booking.submit",
      };
      const res = response();
      trpcRateLimitMiddleware(req, res, next);
      if (index === 5) expect(res.statusCode).toBe(429);
    }
    expect(next).toHaveBeenCalledTimes(5);
  });
});
