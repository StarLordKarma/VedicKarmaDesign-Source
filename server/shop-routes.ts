import type { Express, Request, Response } from "express";
import { sdk } from "./_core/sdk";
import { ENV } from "./_core/env";
import { ShopRiskPayError } from "./shop-riskpay";
import { z } from "zod";
import { createShopService, ShopError, type ShopService } from "./shop-orders";
import { shopLanguage } from "../shared/shop-contract";
import { createRateLimit } from "./observability";

export async function shopRequestOwner(req: Request) {
  try {
    const user = await sdk.authenticateRequest(req);
    return user?.role === "admin" &&
      ENV.ownerOpenId &&
      user.openId === ENV.ownerOpenId
      ? user
      : null;
  } catch {
    return null;
  }
}
/** No customer-supplied catalog, provider, paid flag, file path or server configuration. */
export function registerShopRoutes(
  app: Express,
  service: ShopService = createShopService()
) {
  app.use(
    "/api/shop",
    createRateLimit({ name: "shop-checkout", windowMs: 60_000, max: 60 }),
    (_req, res, next) => {
      res.set({
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      });
      next();
    }
  );
  const action =
    (fn: (req: Request, res: Response) => Promise<unknown> | unknown) =>
    async (req: Request, res: Response) => {
      try {
        const result = await fn(req, res);
        if (!res.headersSent) res.json(result);
      } catch (error) {
        const code =
          error instanceof ShopError
            ? error.code
            : error instanceof ShopRiskPayError
              ? error.code
              : error instanceof z.ZodError
                ? "SHOP_INVALID_REQUEST"
                : "SHOP_UNAVAILABLE";
        const status =
          error instanceof ShopError
            ? error.status
            : error instanceof ShopRiskPayError
              ? 409
              : error instanceof z.ZodError
                ? 400
                : 503;
        res.status(status).json({ error: code });
      }
    };
  app.get(
    "/api/shop/riskpay/callback",
    action(req => service.cardCallback(req.query))
  );
  app.get(
    "/api/shop/owner/reviews",
    action(async req => {
      if (!(await shopRequestOwner(req)))
        throw new ShopError("SHOP_OWNER_REQUIRED", 403);
      return service.ownerReviews();
    })
  );
  app.post(
    "/api/shop/owner/orders/:id/accept",
    action(async req => {
      const user = await shopRequestOwner(req);
      if (!user) throw new ShopError("SHOP_OWNER_REQUIRED", 403);
      return service.acceptCard(
        z.string().uuid().parse(req.params.id),
        req.body,
        user.openId
      );
    })
  );
  app.get(
    "/api/shop/owner/orders/:id",
    action(async req => {
      if (!(await shopRequestOwner(req)))
        throw new ShopError("SHOP_OWNER_REQUIRED", 403);
      return service.ownerOrder(z.string().uuid().parse(req.params.id));
    })
  );
  app.post(
    "/api/shop/owner/orders/:id/revoke",
    action(async req => {
      const user = await shopRequestOwner(req);
      if (!user) throw new ShopError("SHOP_OWNER_REQUIRED", 403);
      return service.ownerRevoke(
        z.string().uuid().parse(req.params.id),
        req.body,
        user.openId
      );
    })
  );
  app.post(
    "/api/shop/owner/orders/:id/recheck",
    action(async req => {
      const user = await shopRequestOwner(req);
      if (!user) throw new ShopError("SHOP_OWNER_REQUIRED", 403);
      return service.ownerRecheckCard(
        z.string().uuid().parse(req.params.id),
        req.body,
        user.openId
      );
    })
  );
  app.get(
    "/api/shop/catalog",
    action(req => {
      const locale = shopLanguage(req.query.lang);
      if (!locale) throw new ShopError("SHOP_INVALID_REQUEST");
      return service.catalog(locale);
    })
  );
  app.post(
    "/api/shop/orders",
    action(req => service.create(req.body))
  );
  app.get(
    "/api/shop/orders/:token",
    action(req => service.status(req.params.token))
  );
  app.post(
    "/api/shop/orders/:token/challenge",
    action(req => {
      const value = z
        .object({ network: z.string().max(24), payer: z.string().max(128) })
        .strict()
        .parse(req.body);
      return service.challenge(req.params.token, value.network, value.payer);
    })
  );
  app.post(
    "/api/shop/orders/:token/bind",
    action(req => {
      const value = z
        .object({
          challengeToken: z.string().max(8192),
          signature: z.string().max(1024),
        })
        .strict()
        .parse(req.body);
      return service.bind(
        req.params.token,
        value.challengeToken,
        value.signature
      );
    })
  );
  app.post(
    "/api/shop/orders/:token/transaction",
    action(req => {
      const value = z
        .object({ network: z.string().max(24) })
        .strict()
        .parse(req.body);
      return service.transaction(req.params.token, value.network);
    })
  );
  app.post(
    "/api/shop/orders/:token/confirm",
    action(req => {
      const value = z
        .object({ network: z.string().max(24), hash: z.string().max(128) })
        .strict()
        .parse(req.body);
      return service.confirm(req.params.token, value.network, value.hash);
    })
  );
  app.get(
    "/api/shop/download/:token/:asset",
    action(async (req, res) => {
      const asset = z
        .string()
        .regex(/^[a-z0-9][a-z0-9-]{0,95}$/)
        .parse(req.params.asset);
      const result = await service.download(req.params.token, asset);
      res.redirect(307, result.url);
    })
  );
}
