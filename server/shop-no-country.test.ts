import { describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";
import { SHOP_CALENDAR_PRODUCTS } from "../shared/shop-calendar-products";
import { SHOP_LANGUAGES } from "../shared/shop-contract";
import { shopCheckoutCopy } from "../shared/shop-copy";
import { renderShopCheckoutPage, shopCheckoutScript } from "./shop-page";
vi.mock("./shop-routes", () => ({ shopRequestOwner: vi.fn(async () => null) }));

// Real catalog metadata with a fully isolated transport. No service/provider call.
describe("new purchases select language/edition without collecting residence or location", () => {
  it.each(SHOP_LANGUAGES)(
    "keeps all four purchased editions independent of the %s interface and summarizes the binding price next to the button",
    async locale => {
      for (const product of SHOP_CALENDAR_PRODUCTS) {
        const offer = {
          ...product,
          ...product.copy[locale],
          legal: {
            ...product.legal,
            conditions: product.legal.conditions[locale],
          },
        };
        expect(offer.legal.marketPolicy).toBeUndefined();
        const dom = new JSDOM(
          renderShopCheckoutPage(locale, "buy", offer.sku),
          {
            url: "https://checkout.invalid/shop/buy/test",
            runScripts: "outside-only",
          }
        );
        try {
          const captured: unknown[] = [];
          const fetch = vi.fn(
            async (path: string, options?: { body?: string }) => {
              if (path === `/api/shop/catalog?lang=${locale}` && !options?.body)
                return {
                  ok: true,
                  json: async () => ({
                    products: [offer],
                    capabilities: { crypto: true },
                  }),
                };
              if (path === "/api/shop/orders" && options?.body) {
                captured.push(JSON.parse(options.body));
                throw Error(
                  "Stop at isolated browser transport; no actual order or provider"
                );
              }
              throw Error("Unexpected request");
            }
          );
          Object.defineProperty(dom.window, "fetch", { value: fetch });
          Object.defineProperty(dom.window, "TextEncoder", {
            value: TextEncoder,
          });
          dom.window.eval(shopCheckoutScript);
          await new Promise(resolve => setTimeout(resolve, 0));
          const doc = dom.window.document;
          expect(doc.querySelectorAll("select").length).toBe(1); // only hidden order network control
          expect(doc.querySelectorAll("#purchase select")).toHaveLength(0);
          expect(
            doc.querySelector(
              '[name="buyerCountry"], [name="marketDeclaration"], #market'
            )
          ).toBeNull();
          expect(doc.documentElement.lang).toBe(locale);
          const summary = doc.getElementById("final-summary")!;
          expect(summary.nextElementSibling?.id).toBe("place-order");
          expect(doc.getElementById("final-product-title")?.textContent).toBe(
            offer.title
          );
          expect(summary.textContent).toContain(
            shopCheckoutCopy[locale].languages[offer.contentLocale]
          );
          expect(summary.textContent).toContain(
            new Intl.NumberFormat(locale, {
              style: "currency",
              currency: "USD",
            }).format(3.99)
          );
          expect(summary.textContent).toContain("8760");
          expect(doc.getElementById("place-order")?.textContent).toBe(
            shopCheckoutCopy[locale].place
          );
          const form = doc.getElementById("purchase") as HTMLFormElement;
          (form.elements.namedItem("buyerEmail") as HTMLInputElement).value =
            "fixture@sandbox.invalid";
          const method = form.querySelector<HTMLInputElement>(
            '[name="paymentMethod"][value="crypto"]'
          )!;
          method.checked = true;
          method.dispatchEvent(
            new dom.window.Event("change", { bubbles: true })
          );
          for (const input of form.querySelectorAll<HTMLInputElement>(
            'input[type="checkbox"]:not(:disabled)'
          ))
            input.checked = true;
          form.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
          expect(
            (doc.getElementById("place-order") as HTMLButtonElement).disabled
          ).toBe(false);
          // Display tampering cannot change the actual edition or server quote sent.
          doc.getElementById("final-snapshot")!.textContent = "$0.00";
          form.dispatchEvent(
            new dom.window.Event("submit", { cancelable: true })
          );
          await new Promise(resolve => setTimeout(resolve, 0));
          expect(captured).toHaveLength(1);
          const sent = captured[0] as Record<string, any>;
          expect(sent).toMatchObject({
            locale,
            sku: offer.sku,
            edition: offer.edition,
            expectedPriceCents: 399,
            method: "crypto",
          });
          expect(Object.keys(sent).sort()).toEqual([
            "buyerEmail",
            "consents",
            "edition",
            "expectedPriceCents",
            "locale",
            "method",
            "requestKey",
            "sku",
          ]);
          expect(Object.keys(sent.consents).sort()).toEqual([
            "cardViaCryptoAccepted",
            "immediateDelivery",
            "privacyAccepted",
            "privacyVersion",
            "termsAccepted",
            "termsVersion",
            "withdrawalAcknowledged",
          ]);
          expect(JSON.stringify(sent)).not.toMatch(
            /buyerCountry|marketDeclaration|currentLocation|latitude|longitude|residence/
          );
          expect(fetch.mock.calls.map(([path]) => path)).toEqual([
            `/api/shop/catalog?lang=${locale}`,
            "/api/shop/orders",
          ]);
        } finally {
          dom.window.close();
        }
      }
    }
  );
});
