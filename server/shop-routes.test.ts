import { beforeEach, describe, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => ({
  authenticate: vi.fn(),
  ownerOpenId: "owner-test",
}));
vi.mock("./_core/sdk", () => ({
  sdk: { authenticateRequest: auth.authenticate },
}));
vi.mock("./_core/env", () => ({ ENV: { ownerOpenId: auth.ownerOpenId } }));
import { registerShopRoutes } from "./shop-routes";
import { ShopError, createShopService } from "./shop-orders";
const orderId = "11111111-1111-4111-8111-111111111111";
const handlers = new Map<string, any>();
const service = {
  catalog: vi.fn(),
  create: vi.fn(),
  status: vi.fn(),
  challenge: vi.fn(),
  bind: vi.fn(),
  transaction: vi.fn(),
  confirm: vi.fn(),
  download: vi.fn(),
  cardCallback: vi.fn(),
  ownerReviews: vi.fn(),
  acceptCard: vi.fn(),
  ownerOrder: vi.fn(),
  ownerRevoke: vi.fn(),
  ownerRecheckCard: vi.fn(),
};
function response() {
  const res: any = { json: vi.fn(), status: vi.fn(), redirect: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}
async function call(method: string, route: string, req: any = {}) {
  const res = response();
  await handlers.get(`${method} ${route}`)(
    { params: {}, query: {}, body: {}, ...req },
    res
  );
  return res;
}
beforeEach(() => {
  vi.clearAllMocks();
  auth.authenticate.mockResolvedValue(null);
  handlers.clear();
  registerShopRoutes(
    {
      use: vi.fn(),
      get: (path: string, h: any) => handlers.set(`GET ${path}`, h),
      post: (path: string, h: any) => handlers.set(`POST ${path}`, h),
    } as any,
    service as any
  );
});
describe("shop owner authorization and public error boundaries", () => {
  it("rejects anonymous, normal user, and another administrator before owner queue lookup", async () => {
    for (const user of [
      null,
      { role: "user", openId: "owner-test" },
      { role: "admin", openId: "another-admin" },
    ]) {
      auth.authenticate.mockResolvedValue(user);
      expect(
        (await call("GET", "/api/shop/owner/reviews")).status
      ).toHaveBeenCalledWith(403);
    }
    expect(service.ownerReviews).not.toHaveBeenCalled();
  });
  it("only authenticated configured owner can send an explicit acceptance to service", async () => {
    const body = {
      typedOrderId: orderId,
      reviewHash: "a".repeat(64),
      checked: true,
      note: "Reviewed the actual net receipt",
    };
    await call("POST", "/api/shop/owner/orders/:id/accept", {
      params: { id: orderId },
      body,
    });
    expect(service.acceptCard).not.toHaveBeenCalled();
    auth.authenticate.mockResolvedValue({
      role: "admin",
      openId: "owner-test",
    });
    service.acceptCard.mockResolvedValue({ state: "paid", confirmed: true });
    const res = await call("POST", "/api/shop/owner/orders/:id/accept", {
      params: { id: orderId },
      body,
    });
    expect(service.acceptCard).toHaveBeenCalledWith(
      orderId,
      body,
      "owner-test"
    );
    expect(res.json).toHaveBeenCalledWith({ state: "paid", confirmed: true });
  });
  it("protects lookup, access revocation and receipt recheck before any service lookup", async () => {
    for (const [method, route] of [
      ["GET", "/api/shop/owner/orders/:id"],
      ["POST", "/api/shop/owner/orders/:id/revoke"],
      ["POST", "/api/shop/owner/orders/:id/recheck"],
    ]) {
      const res = await call(method, route, { params: { id: orderId } });
      expect(res.status).toHaveBeenCalledWith(403);
    }
    expect(service.ownerOrder).not.toHaveBeenCalled();
    expect(service.ownerRevoke).not.toHaveBeenCalled();
    expect(service.ownerRecheckCard).not.toHaveBeenCalled();
  });
  it("binds access-revoke and recovery requests to the configured owner, never a financial refund", async () => {
    auth.authenticate.mockResolvedValue({
      role: "admin",
      openId: "owner-test",
    });
    const body = {
      typedOrderId: orderId,
      reviewHash: "a".repeat(64),
      checked: true,
      note: "Reviewed the operational access request",
    };
    service.ownerRevoke.mockResolvedValue({
      state: "revoked",
      moneyReturned: false,
    });
    const res = await call("POST", "/api/shop/owner/orders/:id/revoke", {
      params: { id: orderId },
      body,
    });
    expect(service.ownerRevoke).toHaveBeenCalledWith(
      orderId,
      body,
      "owner-test"
    );
    expect(res.json).toHaveBeenCalledWith({
      state: "revoked",
      moneyReturned: false,
    });
    await call("POST", "/api/shop/owner/orders/:id/recheck", {
      params: { id: orderId },
      body,
    });
    expect(service.ownerRecheckCard).toHaveBeenCalledWith(
      orderId,
      body,
      "owner-test"
    );
    await call("GET", "/api/shop/owner/orders/:id", { params: { id: "17" } });
    expect(service.ownerOrder).not.toHaveBeenCalled();
  });
  it("never turns a provider callback into owner acceptance or download", async () => {
    service.cardCallback.mockResolvedValue({
      accepted: true,
      confirmed: false,
    });
    const query = { order: orderId, payment: orderId, token: "a".repeat(64) };
    const res = await call("GET", "/api/shop/riskpay/callback", { query });
    expect(service.cardCallback).toHaveBeenCalledWith(query);
    expect(res.json).toHaveBeenCalledWith({ accepted: true, confirmed: false });
    expect(service.acceptCard).not.toHaveBeenCalled();
    expect(service.download).not.toHaveBeenCalled();
  });
  it("redacts arbitrary provider errors and secrets, retaining only stable application codes", async () => {
    service.create.mockRejectedValue(
      new Error("secret callback email buyer@example.test")
    );
    const res = await call("POST", "/api/shop/orders");
    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({ error: "SHOP_UNAVAILABLE" });
    service.create.mockRejectedValue(new ShopError("SHOP_PRICE_CHANGED", 409));
    expect((await call("POST", "/api/shop/orders")).json).toHaveBeenCalledWith({
      error: "SHOP_PRICE_CHANGED",
    });
  });
});
describe("closed paid product boundaries before any database or provider operation", () => {
  it("does not invent a paid production SKU when infrastructure is configured", async () => {
    const database = vi.fn(),
      prepare = vi.fn();
    const s = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      database,
      prepareIntent: prepare,
      riskpay: { available: () => false } as any,
    });
    const value = {
      requestKey: orderId,
      sku: "unreleased",
      edition: "1",
      locale: "ru",
      buyerEmail: "fixture@example.test",
      expectedPriceCents: 299,
      method: "crypto",
      consents: {
        termsVersion: "1",
        privacyVersion: "1",
        termsAccepted: true,
        privacyAccepted: true,
      },
    };
    await expect(s.create(value)).rejects.toMatchObject({
      code: "SHOP_PRODUCT_UNAVAILABLE",
    });
    expect(database).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });
  it("rejects absent card-specific acknowledgment before database and provider provisioning", async () => {
    const database = vi.fn(),
      prepare = vi.fn();
    const s = createShopService({
      enabled: () => true,
      paymentAvailable: () => true,
      database,
      riskpay: { available: () => true, prepare } as any,
    });
    await expect(
      s.create({
        requestKey: orderId,
        sku: "unreleased",
        edition: "1",
        locale: "en",
        buyerEmail: "fixture@example.test",
        expectedPriceCents: 299,
        method: "card",
        consents: {
          termsVersion: "1",
          privacyVersion: "1",
          termsAccepted: true,
          privacyAccepted: true,
        },
      })
    ).rejects.toMatchObject({ code: "SHOP_CONSENT_REQUIRED" });
    expect(database).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
  });
});
