import express, { type Express, type Request } from "express";
import { shopRequestOwner } from "./shop-routes";
import { shopLanguage } from "../shared/shop-contract";
import { createRateLimit } from "./observability";
import {
  createShopAssetUpload,
  ShopAssetError,
  SHOP_PDF_MAX_BYTES,
} from "./shop-assets-store";
import {
  renderShopAssets,
  shopAssetsClient,
  shopAssetsCsp,
} from "./shop-assets-page";
export function shopAssetsOrigin(
  req: Pick<Request, "headers">,
  base = process.env.PUBLIC_BASE_URL
) {
  try {
    const expected = new URL(base || "");
    return (
      expected.protocol === "https:" &&
      !expected.username &&
      !expected.password &&
      req.headers.origin === expected.origin &&
      (!req.headers["sec-fetch-site"] ||
        req.headers["sec-fetch-site"] === "same-origin")
    );
  } catch {
    return false;
  }
}
export function registerShopAssets(
  app: Express,
  options: {
    owner?: typeof shopRequestOwner;
    upload?: ReturnType<typeof createShopAssetUpload>;
    baseUrl?: string;
  } = {}
) {
  const owner = options.owner ?? shopRequestOwner,
    upload = options.upload ?? createShopAssetUpload();
  const headers = (_req: any, res: any, next: any) => {
    res.set({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex,nofollow",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": shopAssetsCsp,
    });
    next();
  };
  app.use(
    ["/shop/owner/assets", "/api/shop/owner/assets"],
    headers,
    createRateLimit({ name: "shop-assets", windowMs: 60_000, max: 12 })
  );
  const authorized = async (req: any, res: any, next: any) => {
    try {
      if (await owner(req)) return next();
    } catch {}
    res.status(403).json({ error: "SHOP_OWNER_REQUIRED" });
  };
  app.get("/shop/owner/assets/client.js", authorized, (_req, res) =>
    res.type("application/javascript").send(shopAssetsClient)
  );
  app.get("/shop/owner/assets", authorized, (req, res) => {
    const locale = shopLanguage(req.query.lang);
    if (!locale) {
      res.status(400).json({ error: "SHOP_INVALID_REQUEST" });
      return;
    }
    res
      .set("Content-Language", locale)
      .type("html")
      .send(renderShopAssets(locale));
  });
  let receiving: symbol | null = null;
  const raw = express.raw({
    type: "application/pdf",
    limit: SHOP_PDF_MAX_BYTES,
    inflate: false,
  });
  app.post("/api/shop/owner/assets", authorized, (req, res) => {
    if (!shopAssetsOrigin(req, options.baseUrl)) {
      res.status(403).json({ error: "SHOP_ASSET_ORIGIN_REQUIRED" });
      return;
    }
    if (req.query && Object.keys(req.query).length) {
      res.status(400).json({ error: "SHOP_INVALID_REQUEST" });
      return;
    }
    if (
      req.headers["content-type"] !== "application/pdf" ||
      req.headers["content-encoding"]
    ) {
      res.status(415).json({ error: "SHOP_ASSET_PDF_REQUIRED" });
      return;
    }
    if (receiving) {
      res.status(429).json({ error: "SHOP_ASSET_BUSY" });
      return;
    }
    const lease = Symbol("upload");
    receiving = lease;
    res.once("close", () => {
      if (receiving === lease) receiving = null;
    });
    raw(req, res, async error => {
      try {
        if (error) throw new ShopAssetError("SHOP_ASSET_SIZE", 413);
        const result = await upload(
          req.body,
          req.headers["x-shop-filename"],
          req.headers["x-shop-sha256"]
        );
        if (!res.headersSent) res.json(result);
      } catch (error) {
        if (!res.headersSent)
          res
            .status(error instanceof ShopAssetError ? error.status : 503)
            .json({
              error:
                error instanceof ShopAssetError
                  ? error.code
                  : "SHOP_ASSET_UNAVAILABLE",
            });
      } finally {
        if (receiving === lease) receiving = null;
      }
    });
  });
}
