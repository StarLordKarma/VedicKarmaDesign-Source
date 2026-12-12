import { expect, it } from "vitest";
import { renderShopCards } from "./shop-merchandising";
import { EUROPE_MARKET_POLICY_ID } from "../shared/shop-market-policy";
import { shopCheckoutCopy } from "../shared/shop-copy";
import { audienceEventSchema } from "./control-room";
it("leaves an empty released catalog invisible and offers edition language and price in four interfaces", () => {
  expect(renderShopCards([], "en")).toBe("");
  for (const l of ["ru", "en", "de", "es"] as const) {
    const html = renderShopCards(
      [
        {
          sku: "moon-2027-de",
          title: "Moon <test>",
          description: "A&B",
          contentLocale: "de",
          priceCents: 399,
          currency: "USD",
          format: "calendar",
          legal: { marketPolicy: { id: EUROPE_MARKET_POLICY_ID } },
        },
      ],
      l
    );
    expect(html).toContain("Deutsch");
    expect(html).toContain(shopCheckoutCopy[l].marketNotice);
    expect(html.indexOf(shopCheckoutCopy[l].marketNotice)).toBeLessThan(html.indexOf("data-shop-buy"));
    expect(html).toContain("Moon &lt;test&gt;");
    expect(html).toContain(`/shop/buy/moon-2027-de?lang=${l}`);
    expect(html).toMatch(/data-shop-product="s_[a-f0-9]{18}"/);
    expect(html).not.toContain("undefined");
    expect(html).toContain(`/shop/terms?lang=${l}`);
    expect(html).toContain(`/shop/privacy?lang=${l}`);
  }
});
it("rejects fabricated shop traffic and financial events while preserving the original audience contract", () => {
  const v = {
    consent: true,
    eventId: crypto.randomUUID(),
    visitor: crypto.randomUUID(),
    session: crypto.randomUUID(),
    event: "page_view",
    section: "western",
    product: "portrait",
    locale: "en",
    device: "desktop",
    source: "direct",
    medium: "none",
    campaign: "",
  };
  expect(audienceEventSchema.safeParse(v).success).toBe(true);
  for (const x of [
    { event: "purchase" },
    {
      event: "shop_product_view",
      section: "shop",
      product: "s_" + "a".repeat(18),
    },
    { event: "page_view", section: "shop" },
    { product: "s_" + "a".repeat(18) },
  ])
    expect(audienceEventSchema.safeParse({ ...v, ...x }).success).toBe(false);
});
