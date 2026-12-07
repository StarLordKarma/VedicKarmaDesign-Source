import { expect, it } from "vitest";
import { renderShopLegal, shopLegalCsp } from "./shop-legal";
import { SHOP_MERCHANT } from "../shared/shop-merchant";
import { createHash } from "node:crypto";
it("provides readable seller details and both legal notices in all four languages without optional scripts", () => {
  for (const locale of ["en", "ru", "de", "es"] as const)
    for (const kind of ["terms", "privacy"] as const) {
      const html = renderShopLegal(kind, locale);
      expect(html).toContain(`<html lang="${locale}">`);
      expect(html).toContain(SHOP_MERCHANT.address);
      expect(html).toContain(SHOP_MERCHANT.email);
      expect(html).not.toContain("<script");
      expect(html).not.toMatch(/undefined|insert here|TODO/);
      expect(shopLegalCsp).toContain(
        createHash("sha256")
          .update(html.match(/<style>(.*?)<\/style>/)![1])
          .digest("base64")
      );
    }
});
