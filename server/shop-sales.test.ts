import { beforeEach, describe, expect, it, vi } from "vitest";
const owner = vi.hoisted(() => vi.fn());
vi.mock("./shop-routes", () => ({ shopRequestOwner: owner }));
import {
  assembleShopSales,
  registerShopSalesRoutes,
  renderShopSales,
  shopSalesDecision,
  shopSalesWindow,
  shopTrackingKey,
  type ShopSalesRow,
} from "./shop-sales";
const row = (extra: Partial<ShopSalesRow> = {}): ShopSalesRow => ({
  sku: "calendar-en",
  format: "calendar",
  contentLocale: "en",
  currency: "USD",
  started: 0,
  previousStarted: 0,
  paid: 0,
  previousPaid: 0,
  paidValueCents: 0,
  markedRefunds: 0,
  revokedAccess: 0,
  paymentIssues: 0,
  deliveryIssues: 0,
  views: 100,
  previousViews: 100,
  buyClicks: 0,
  firstObservedAt: "2026-10-01T00:00:00Z",
  listed: true,
  title: "Calendar",
  decision: "collect_data",
  ...extra,
});
const now = new Date("2026-12-05T13:40:00Z"),
  previousStart = new Date("2026-11-07T00:00:00Z");
const syntheticProduct = () =>
  ({
    sku: "synthetic-calendar",
    edition: "test",
    format: "calendar",
    contentLocale: "en",
    priceCents: 399,
    currency: "USD",
    copy: Object.fromEntries(
      ["en", "ru", "es", "de"].map(l => [
        l,
        { title: "Synthetic test calendar", description: "Test fixture only" },
      ])
    ),
    assets: [
      {
        id: "test-pdf",
        filename: "test.pdf",
        sha256: "a".repeat(64),
        bytes: 10,
        mime: "application/pdf",
        storageKey: `shop-assets/${"a".repeat(64)}/test.pdf`,
      },
    ],
    termsVersion: "test",
    privacyVersion: "test",
    legal: {
      sellerName: "Synthetic fixture",
      sellerContact: "test@sandbox.invalid",
      termsUrl: "/shop/terms",
      privacyUrl: "/shop/privacy",
      conditions: { en: "test", ru: "test", es: "test", de: "test" },
      downloadHours: 24,
      immediateDeliveryEligible: true,
      consentProfile: "standard",
    },
    gates: Object.fromEntries(
      [
        "content",
        "rights",
        "translation",
        "files",
        "legal",
        "payments",
        "publication",
      ].map(k => [k, "approved"])
    ),
  }) as any;
describe("shop sales evidence and decisions", () => {
  it("uses full UTC days across month boundaries and rejects invalid periods", () => {
    const w = shopSalesWindow(14, now);
    expect(w.end.toISOString()).toBe("2026-12-05T00:00:00.000Z");
    expect(w.start.toISOString()).toBe("2026-11-21T00:00:00.000Z");
    expect(w.previousStart).toEqual(previousStart);
    expect(() => shopSalesWindow(7, now)).toThrow();
  });
  it("never recommends replacement on sparse or newly observed traffic", () => {
    for (const x of [
      { views: 99 },
      { previousViews: 99 },
      { firstObservedAt: null },
      { firstObservedAt: "2026-11-08T00:00:00Z" },
    ])
      expect(shopSalesDecision(row(x), previousStart)).toBe("collect_data");
    expect(shopSalesDecision(row(), previousStart)).toBe(
      "replacement_candidate"
    );
  });
  it("keeps actual sales and distinguishes payment friction from missing demand", () => {
    expect(shopSalesDecision(row({ previousPaid: 1 }), previousStart)).toBe(
      "keep"
    );
    for (const x of [
      { paymentIssues: 1 },
      { deliveryIssues: 1 },
      { markedRefunds: 1 },
      { started: 3, previousStarted: 2 },
    ])
      expect(shopSalesDecision(row(x), previousStart)).toBe("fix_checkout");
    expect(shopSalesDecision(row({ listed: false }), previousStart)).toBe(
      "unlisted"
    );
  });
  it("preserves historical purchases after retirement and access revocation without inferring refunds", () => {
    const report = assembleShopSales({
      days: 14,
      now,
      locale: "en",
      products: [],
      orders: [row({ paid: 2, paidValueCents: 798, revokedAccess: 1 })],
      audience: [
        {
          trackingKey: shopTrackingKey("calendar-en"),
          views: 120,
          previousViews: 101,
          buyClicks: 2,
          firstObservedAt: "2026-10-01",
        },
      ],
    });
    expect(report.products[0]).toMatchObject({
      listed: false,
      decision: "unlisted",
      paid: 2,
      revokedAccess: 1,
      markedRefunds: 0,
      views: 120,
    });
    expect(report.conversionRate).toBeNull();
    expect(report.threshold.automaticRemoval).toBe(false);
    expect(shopTrackingKey("calendar-en")).toHaveLength(20);
  });
  it("does not suggest replacing products while checkout is unavailable", () => {
    const product = syntheticProduct();
    const report = assembleShopSales({
      days: 14,
      now,
      locale: "en",
      products: [product],
      purchasableSkus: [],
      orders: [],
      audience: [
        {
          trackingKey: shopTrackingKey(product.sku),
          views: 200,
          previousViews: 200,
          firstObservedAt: "2026-10-01",
        },
      ],
    });
    expect(report.products).toHaveLength(1);
    expect(report.products[0]).toMatchObject({
      listed: false,
      decision: "unlisted",
    });
  });
  it("marks90-day traffic incomplete and never treats unavailable history as zero demand", () => {
    expect(shopSalesDecision(row(), previousStart, false)).toBe("collect_data");
    const report = assembleShopSales({
      days: 90,
      now,
      locale: "en",
      products: [syntheticProduct()],
      orders: [],
      audience: [],
    });
    expect(report.trafficCompletePeriodsAvailable).toBe(false);
    for (const l of ["en", "ru", "de", "es"] as const) {
      const html = renderShopSales(report, l);
      expect(html).toContain("<td>—</td>");
      expect(html).toContain("90");
      expect(html).not.toContain("undefined");
    }
  });
  it("fails closed on inconsistent SKU identity and unsafe aggregate values", () => {
    for (const orders of [
      [row({ paid: -1 })],
      [row({ paid: 1.5 })],
      [row(), row({ format: "audio" })],
      [row({ currency: "EUR" })],
    ])
      expect(() =>
        assembleShopSales({
          days: 14,
          now,
          locale: "en",
          products: [],
          orders,
          audience: [],
        })
      ).toThrow();
  });
  it("escapes product metadata and localizes the complete report in four languages", () => {
    const report = assembleShopSales({
      days: 14,
      now,
      locale: "en",
      products: [],
      orders: [row()],
      audience: [],
    });
    report.products[0].title = "<script>bad()</script>";
    for (const locale of ["ru", "en", "de", "es"] as const) {
      const html = renderShopSales(report, locale);
      expect(html).toContain(`<html lang="${locale}">`);
      expect(html).not.toContain("<script>");
      expect(html).toContain("&lt;script&gt;");
      expect(html).not.toContain("undefined");
    }
  });
});
describe("private sales routes", () => {
  beforeEach(() => {
    owner.mockReset();
    owner.mockResolvedValue(false);
  });
  async function invoke(
    path: string,
    query: Record<string, string> = {},
    report = vi.fn().mockResolvedValue(
      assembleShopSales({
        days: 14,
        now,
        locale: "en",
        products: [],
        orders: [],
        audience: [],
      })
    )
  ) {
    const handlers = new Map<string, any>();
    registerShopSalesRoutes(
      { use: vi.fn(), get: (p: string, h: any) => handlers.set(p, h) } as any,
      report
    );
    const res: any = {
      set: vi.fn(),
      status: vi.fn(),
      json: vi.fn(),
      type: vi.fn(),
      send: vi.fn(),
    };
    for (const key of ["set", "status", "type"]) res[key].mockReturnValue(res);
    await handlers.get(path)({ query }, res);
    return { res, report };
  }
  it("rejects unauthorized requests before any sales query", async () => {
    const { res, report } = await invoke("/api/shop/owner/sales");
    expect(res.status).toHaveBeenCalledWith(403);
    expect(report).not.toHaveBeenCalled();
  });
  it("rejects invalid filters for the owner", async () => {
    owner.mockResolvedValue(true);
    for (const q of [{ days: "7" }, { lang: "fr" }]) {
      const { res, report } = await invoke("/api/shop/owner/sales", q);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(report).not.toHaveBeenCalled();
    }
  });
  it("sets strict private HTML headers and exposes no sensitive errors", async () => {
    owner.mockResolvedValue(true);
    const { res } = await invoke("/shop/owner/sales", { lang: "de" });
    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      })
    );
    expect(res.set).toHaveBeenCalledWith(
      "Content-Security-Policy",
      expect.stringContaining("style-src 'sha256-")
    );
    const bad = await invoke(
      "/api/shop/owner/sales",
      {},
      vi.fn().mockRejectedValue(Error("secret host"))
    );
    expect(bad.res.json).toHaveBeenCalledWith({
      error: "SHOP_SALES_UNAVAILABLE",
    });
  });
});
