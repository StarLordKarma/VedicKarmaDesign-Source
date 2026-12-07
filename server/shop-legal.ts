import { createHash } from "node:crypto";
import type { Express } from "express";
import { shopLanguage, type ShopLanguage } from "../shared/shop-contract";
import { SHOP_MERCHANT, SHOP_TERMS_VERSION } from "../shared/shop-merchant";
import { shopLegalCopy } from "../shared/shop-legal-copy";
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );
const style =
  "body{margin:0;background:#142735;color:#fcfaf5;font:17px/1.7 system-ui}h1{font-size:clamp(26px,4vw,36px);line-height:1.2;overflow-wrap:anywhere}address{overflow-wrap:anywhere}main{max-width:80ch;margin:auto;padding:28px}a{color:#f1ce7b}nav{display:flex;gap:18px;flex-wrap:wrap}address{font-style:normal;border-left:3px solid #f1ce7b;padding:16px;margin:24px 0}:focus-visible{outline:3px solid #f1ce7b}";
export const shopLegalCsp = `default-src 'none'; style-src 'sha256-${createHash("sha256").update(style).digest("base64")}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export function renderShopLegal(
  kind: "terms" | "privacy",
  locale: ShopLanguage
) {
  const c = shopLegalCopy[locale];
  const title = kind === "terms" ? c.termsTitle : c.privacyTitle;
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Karma Life Design</title><style>${style}</style></head><body><main><nav>${["en", "ru", "de", "es"].map(l => `<a href="?lang=${l}" lang="${l}">${l.toUpperCase()}</a>`).join("")}</nav><h1>${esc(title)}</h1><p>${esc(c.version)}: ${SHOP_TERMS_VERSION}</p><address><strong>${esc(SHOP_MERCHANT.name)}</strong><br>${esc(SHOP_MERCHANT.address)}<br><a href="mailto:${SHOP_MERCHANT.email}">${SHOP_MERCHANT.email}</a></address>${c[kind].map(p => `<p>${esc(p)}</p>`).join("")}<nav><a href="/shop/${kind === "terms" ? "privacy" : "terms"}?lang=${locale}">${esc(kind === "terms" ? c.privacyTitle : c.termsTitle)}</a><a href="/shop?lang=${locale}">${esc(c.back)}</a></nav></main></body></html>`;
}
export function registerShopLegalRoutes(app: Express) {
  for (const kind of ["terms", "privacy"] as const)
    app.get("/shop/" + kind, (req, res) => {
      res.set({
        "Cache-Control": "no-store",
        "Content-Security-Policy": shopLegalCsp,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      });
      const locale = shopLanguage(req.query.lang);
      if (!locale) {
        res.status(400).end();
        return;
      }
      res
        .set("Content-Language", locale)
        .type("html")
        .send(renderShopLegal(kind, locale));
    });
}
