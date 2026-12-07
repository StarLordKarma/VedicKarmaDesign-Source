import { createHash } from "node:crypto";
import {
  isReleasedShopProduct,
  SHOP_PAID_PRODUCTS,
} from "../shared/shop-contract";
/** Product code only; fits audience_events.product without storing customer data. */
export const shopTrackingKey = (sku: string) =>
  "s_" + createHash("sha256").update(sku).digest("hex").slice(0, 18);
export const shopAudienceProductAllowed = (key: string) =>
  process.env.SHOP_CHECKOUT_ENABLED === "true" &&
  SHOP_PAID_PRODUCTS.some(
    p => isReleasedShopProduct(p) && shopTrackingKey(p.sku) === key
  );
