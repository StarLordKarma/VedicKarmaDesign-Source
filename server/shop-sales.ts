import { createHash } from "node:crypto";
import type { Express } from "express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./db";
import { createShopService } from "./shop-orders";
import { createRateLimit } from "./observability";
import { shopRequestOwner } from "./shop-routes";
import {
  isReleasedShopProduct,
  SHOP_PAID_PRODUCTS,
  shopLanguage,
  type ReleasedShopProduct,
  type ShopLanguage,
} from "../shared/shop-contract";
import { shopSalesCopy } from "../shared/shop-sales-copy";

export const shopSalesDays = z.enum(["14", "28", "90"]).default("14");
export { shopTrackingKey, shopAudienceProductAllowed } from "./shop-tracking";
import { shopTrackingKey } from "./shop-tracking";
export type ShopSalesDecision =
  | "collect_data"
  | "fix_checkout"
  | "keep"
  | "replacement_candidate"
  | "unlisted";
export type ShopSalesRow = {
  sku: string;
  format: string;
  contentLocale: string;
  currency: string;
  started: number;
  previousStarted: number;
  paid: number;
  previousPaid: number;
  paidValueCents: number;
  markedRefunds: number;
  revokedAccess: number;
  paymentIssues: number;
  deliveryIssues: number;
  views: number;
  previousViews: number;
  buyClicks: number;
  firstObservedAt: string | null;
  listed: boolean;
  title: string;
  decision: ShopSalesDecision;
};
export function shopSalesDecision(
  row: ShopSalesRow,
  previousStart: Date,
  completeTraffic = true
): ShopSalesDecision {
  if (!row.listed) return "unlisted";
  if (row.paymentIssues > 0 || row.deliveryIssues > 0 || row.markedRefunds > 0)
    return "fix_checkout";
  if (row.paid > 0 || row.previousPaid > 0) return "keep";
  const first = row.firstObservedAt ? Date.parse(row.firstObservedAt) : NaN;
  if (
    !completeTraffic ||
    !Number.isFinite(first) ||
    first > previousStart.getTime() ||
    row.views < 100 ||
    row.previousViews < 100
  )
    return "collect_data";
  if (row.started + row.previousStarted >= 5) return "fix_checkout";
  return "replacement_candidate";
}
export function shopSalesWindow(days: number, now: Date) {
  if (![14, 28, 90].includes(days) || !Number.isFinite(now.getTime()))
    throw Error("Invalid sales window");
  // Complete UTC days only: partial current days cannot look like a sales decline.
  const end = new Date(now);
  end.setUTCHours(0, 0, 0, 0);
  return {
    end,
    start: new Date(end.getTime() - days * 86400000),
    previousStart: new Date(end.getTime() - days * 2 * 86400000),
  };
}
const count = (value: unknown) => {
  const n = Number(value ?? 0);
  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid aggregate");
  return n;
};
export function assembleShopSales(input: {
  days: number;
  now: Date;
  locale: ShopLanguage;
  products: readonly ReleasedShopProduct[];
  purchasableSkus?: readonly string[];
  orders: Record<string, any>[];
  audience: Record<string, any>[];
}) {
  const window = shopSalesWindow(input.days, input.now);
  const products = input.products.filter(isReleasedShopProduct);
  const bySku = new Map<string, ShopSalesRow>();
  const base = (
    sku: string,
    format: string,
    contentLocale: string,
    currency: string
  ): ShopSalesRow => ({
    sku,
    format,
    contentLocale,
    currency,
    started: 0,
    previousStarted: 0,
    paid: 0,
    previousPaid: 0,
    paidValueCents: 0,
    markedRefunds: 0,
    revokedAccess: 0,
    paymentIssues: 0,
    deliveryIssues: 0,
    views: 0,
    previousViews: 0,
    buyClicks: 0,
    firstObservedAt: null,
    listed: false,
    title: sku,
    decision: "collect_data",
  });
  for (const p of products) {
    const row = base(p.sku, p.format, p.contentLocale, p.currency);
    row.title = p.copy[input.locale].title;
    row.listed = input.purchasableSkus
      ? input.purchasableSkus.includes(p.sku)
      : true;
    bySku.set(p.sku, row);
  }
  for (const data of input.orders) {
    if (!/^[a-z0-9][a-z0-9-]{0,95}$/.test(data.sku) || data.currency !== "USD")
      throw Error("Unsupported sales aggregate");
    const row =
      bySku.get(data.sku) ??
      base(data.sku, data.format, data.contentLocale, data.currency);
    if (row.format !== data.format || row.contentLocale !== data.contentLocale)
      throw Error("SKU identity changed");
    for (const key of [
      "started",
      "previousStarted",
      "paid",
      "previousPaid",
      "paidValueCents",
      "markedRefunds",
      "revokedAccess",
      "paymentIssues",
      "deliveryIssues",
    ] as const)
      row[key] += count(data[key]);
    bySku.set(row.sku, row);
  }
  const keys = new Map<string, ShopSalesRow>();
  for (const row of Array.from(bySku.values())) {
    const key = shopTrackingKey(row.sku);
    if (keys.has(key)) throw Error("Tracking collision");
    keys.set(key, row);
  }
  for (const data of input.audience) {
    const row = keys.get(data.trackingKey);
    if (!row) continue;
    row.views = count(data.views);
    row.previousViews = count(data.previousViews);
    row.buyClicks = count(data.buyClicks);
    if (data.firstObservedAt) {
      const date = new Date(data.firstObservedAt);
      if (Number.isFinite(date.getTime()))
        row.firstObservedAt = date.toISOString();
    }
  }
  for (const row of Array.from(bySku.values()))
    row.decision = shopSalesDecision(
      row,
      window.previousStart,
      input.days * 2 <= 90
    );
  return {
    generatedAt: input.now.toISOString(),
    days: input.days,
    start: window.start.toISOString(),
    endExclusive: window.end.toISOString(),
    previousStart: window.previousStart.toISOString(),
    currency: "USD",
    trafficCoverage: "consenting_sessions_only",
    trafficCompletePeriodsAvailable: input.days * 2 <= 90,
    trafficRetentionDays: 90,
    conversionRate: null,
    issueWindowStart: window.previousStart.toISOString(),
    threshold: {
      minimumSessionsEachPeriod: 100,
      consecutivePeriods: 2,
      automaticRemoval: false,
    },
    products: Array.from(bySku.values()).sort((a, b) =>
      a.sku.localeCompare(b.sku)
    ),
  };
}
export async function shopSalesReport(
  days: number,
  locale: ShopLanguage,
  now = new Date()
) {
  const db = await getDb();
  if (!db) throw Error("Sales unavailable");
  const { end, start, previousStart } = shopSalesWindow(days, now);
  const [orders, audience] = await Promise.all([
    db.execute(sql`SELECT o.sku,o.format,o.contentLocale,o.currency,
      SUM(o.createdAt>=${start} AND o.createdAt<${end}) AS started,
      SUM(o.createdAt>=${previousStart} AND o.createdAt<${start}) AS previousStarted,
      SUM(e.createdAt>=${start} AND e.createdAt<${end}) AS paid,
      SUM(e.createdAt>=${previousStart} AND e.createdAt<${start}) AS previousPaid,
      SUM(CASE WHEN e.createdAt>=${start} AND e.createdAt<${end} THEN o.priceCents ELSE 0 END) AS paidValueCents,
      SUM(o.updatedAt>=${previousStart} AND o.updatedAt<${end} AND o.state='refunded') AS markedRefunds,
      SUM(e.revokedAt>=${previousStart} AND e.revokedAt<${end} AND e.state='revoked' AND o.state<>'refunded') AS revokedAccess,
      SUM(CASE WHEN (o.updatedAt>=${previousStart} AND o.updatedAt<${end} AND o.state IN ('failed','manual_review')) OR (p.updatedAt>=${previousStart} AND p.updatedAt<${end} AND p.state IN ('failed','manual_review','received_review')) THEN 1 ELSE 0 END) AS paymentIssues,
      SUM(d.updatedAt>=${previousStart} AND d.updatedAt<${end} AND d.state='failed') AS deliveryIssues
      FROM shop_orders o LEFT JOIN shop_payments p ON p.orderId=o.id LEFT JOIN shop_entitlements e ON e.orderId=o.id LEFT JOIN shop_delivery_outbox d ON d.orderId=o.id
      WHERE (o.createdAt>=${previousStart} AND o.createdAt<${end}) OR (e.createdAt>=${previousStart} AND e.createdAt<${end}) OR (o.updatedAt>=${previousStart} AND o.updatedAt<${end}) OR (e.revokedAt>=${previousStart} AND e.revokedAt<${end}) OR (d.updatedAt>=${previousStart} AND d.updatedAt<${end}) OR (p.updatedAt>=${previousStart} AND p.updatedAt<${end})
      GROUP BY o.sku,o.format,o.contentLocale,o.currency`),
    db.execute(sql`SELECT product AS trackingKey,
      COUNT(DISTINCT CASE WHEN event='shop_product_view' AND createdAt>=${start} AND createdAt<${end} THEN sessionKey END) AS views,
      COUNT(DISTINCT CASE WHEN event='shop_product_view' AND createdAt>=${previousStart} AND createdAt<${start} THEN sessionKey END) AS previousViews,
      COUNT(DISTINCT CASE WHEN event='shop_buy_click' AND createdAt>=${start} AND createdAt<${end} THEN sessionKey END) AS buyClicks,
      MIN(CASE WHEN event='shop_product_view' THEN createdAt END) AS firstObservedAt
      FROM audience_events WHERE section='shop' AND event IN ('shop_product_view','shop_buy_click') AND createdAt<${end} GROUP BY product`),
  ]);
  return assembleShopSales({
    days,
    locale,
    now,
    products: SHOP_PAID_PRODUCTS,
    purchasableSkus: createShopService()
      .catalog(locale)
      .products.map(p => p.sku),
    orders: orders[0] as unknown as Record<string, any>[],
    audience: audience[0] as unknown as Record<string, any>[],
  });
}
const esc = (v: unknown) =>
  String(v).replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );
export function renderShopSales(
  report: ReturnType<typeof assembleShopSales>,
  locale: ShopLanguage
) {
  const c = shopSalesCopy[locale];
  const money = (n: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(c.title)}</title><style>body{margin:0;background:#142735;color:#fcfaf5;font:16px/1.6 system-ui}main{max-width:1150px;margin:auto;padding:24px}a{color:#f1ce7b}nav{display:flex;gap:18px;flex-wrap:wrap}table{border-collapse:collapse;min-width:850px;width:100%;margin:24px 0}th,td{text-align:left;padding:12px;border-bottom:1px solid #6b777d}small{display:block;color:#cad0d1}.scroll{overflow:auto}p{max-width:85ch}.note{border-left:3px solid #f1ce7b;padding-left:16px}:focus-visible{outline:3px solid #f1ce7b}</style></head><body><main><nav><a href="/admin/control">${esc(c.control)}</a>${["ru", "en", "es", "de"].map(l => `<a href="?lang=${l}&days=${report.days}" lang="${l}">${l.toUpperCase()}</a>`).join("")}</nav><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p><nav>${[14, 28, 90].map(days => `<a href="?lang=${locale}&days=${days}">${days} ${esc(c.days)}</a>`).join("")}</nav><p>${esc(report.start.slice(0, 10))} - ${esc(report.endExclusive.slice(0, 10))} UTC (${esc(c.endExclusive)})</p><p class="note">${esc(c.basis)}</p>${report.trafficCompletePeriodsAvailable ? "" : `<p class="note">${esc(c.trafficGap)}</p>`}<div class="scroll"><table><thead><tr>${[c.product, c.started, c.paid, c.value, c.views, c.previousViews, c.decision].map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${report.products.map(r => `<tr><td>${esc(r.title)}<small>${esc(r.sku)} · ${esc(r.contentLocale.toUpperCase())}</small></td><td>${r.started}</td><td>${r.paid}<small>${esc(c.previous)}: ${r.previousPaid}</small></td><td>${esc(money(r.paidValueCents))}<small>${esc(c.refundStatus)}: ${r.markedRefunds} · ${esc(c.revoked)}: ${r.revokedAccess}</small></td><td>${report.trafficCompletePeriodsAvailable ? r.views : "≥ " + r.views}</td><td>${report.trafficCompletePeriodsAvailable ? r.previousViews : "—"}</td><td>${esc(c.decisions[r.decision])}</td></tr>`).join("")}</tbody></table></div>${report.products.length ? "" : `<p>${esc(c.empty)}</p>`}<p>${esc(c.policy)}</p><p>${esc(c.privacy)}</p><p><a href="/shop?lang=${locale}">${esc(c.store)}</a></p></main></body></html>`;
}
export function registerShopSalesRoutes(
  app: Express,
  report = shopSalesReport
) {
  app.use(
    "/shop/owner/sales",
    createRateLimit({ name: "shop-sales-html", windowMs: 60_000, max: 30 })
  );
  const handler = (html: boolean) => async (req: any, res: any) => {
    res.set({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex,nofollow",
      "X-Content-Type-Options": "nosniff",
    });
    if (!(await shopRequestOwner(req))) {
      res.status(403).json({ error: "SHOP_FORBIDDEN" });
      return;
    }
    const days = shopSalesDays.safeParse(req.query.days),
      locale = shopLanguage(req.query.lang);
    if (!days.success || !locale) {
      res.status(400).json({ error: "SHOP_INVALID_REQUEST" });
      return;
    }
    try {
      const data = await report(Number(days.data), locale);
      if (!html) {
        res.json(data);
        return;
      }
      // Fixed style only, never interpolate database content into CSS.
      const page = renderShopSales(data, locale);
      const style = page.match(/<style>([\s\S]*?)<\/style>/)![1];
      res
        .set(
          "Content-Security-Policy",
          `default-src 'none'; style-src 'sha256-${createHash("sha256").update(style).digest("base64")}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
        )
        .type("html")
        .send(page);
    } catch {
      res.status(503).json({ error: "SHOP_SALES_UNAVAILABLE" });
    }
  };
  app.get("/api/shop/owner/sales", handler(false));
  app.get("/shop/owner/sales", handler(true));
}
