import { describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { bookingSchema, PRIVACY_NOTICE_VERSION } from "../../shared/booking";
import { cardMethodMarkup, paypalPendingMarkup } from "../../reading-core/payments/markup.mjs";
import { CARD_COPY } from "../../reading-core/payments/copy.mjs";

const calls = vi.hoisted(() => ({ createBooking: vi.fn(), createCheckout: vi.fn() }));
vi.mock("../db", async () => ({ ...await vi.importActual<typeof import("../db")>("../db"), createBookingRequest: calls.createBooking }));
vi.mock("../payment-flow", () => ({ createCheckoutForBooking: calls.createCheckout }));
import { appRouter } from "../routers";

describe("disabled PayPal setup placeholder", () => {
  it.each(["en", "ru", "es", "de"] as const)("is unavailable and cannot be submitted or selected in %s", locale => {
    for (const markup of [paypalPendingMarkup(locale), cardMethodMarkup(locale, { live: true, manual: true })]) {
      const dom = new JSDOM(`<form>${markup}<button>Continue</button></form>`);
      const document = dom.window.document;
      const input = document.querySelector('input[value="paypal"]') as HTMLInputElement;
      expect(input.disabled).toBe(true);
      expect(input.name).toBe("");
      input.click();
      expect(input.checked).toBe(false);
      expect(input.getAttribute("aria-describedby")).toBe("paypal-setup-pending");
      expect(document.querySelector("#paypal-setup-pending")?.textContent).toBe(CARD_COPY[locale].paypalPending);
      expect([...new dom.window.FormData(document.querySelector("form")!).values()]).not.toContain("paypal");
      expect(document.querySelector('input[name="payment-method"][value="paypal"]')).toBeNull();
      expect(document.querySelector('#paypal-payment-unavailable a, #paypal-payment-unavailable button, script, iframe')).toBeNull();
      if (markup.includes("card-payment-options")) expect(document.querySelector('input[name="payment-method"]:checked')?.getAttribute("value")).toBe("crypto");
      dom.window.close();
    }
  });
  it("rejects an injected PayPal booking before creating an order or invoice", async () => {
    const request = { name: "Fixture Buyer", email: "buyer@sandbox.invalid", product: "tarot", addon: false, language: "English", currency: "USD", privacyAcknowledged: true, privacyNoticeVersion: PRIVACY_NOTICE_VERSION, privacyLocale: "en", paymentMethod: "paypal" };
    const parsed = bookingSchema.safeParse(request);
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues.some(issue => issue.path.includes("paymentMethod"))).toBe(true);
    const caller = appRouter.createCaller({ user: null, req: { protocol: "https", get: () => "example.test" } as never, res: {} as never });
    await expect(caller.booking.submit(request as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(calls.createBooking).not.toHaveBeenCalled();
    expect(calls.createCheckout).not.toHaveBeenCalled();
  });
  it("does not silently turn a tampered PayPal selection into a crypto invoice", async () => {
    const dom = new JSDOM('<form id="order-form" data-product="tarot"><input type="radio" name="payment-method" value="paypal" checked><button type="submit">Continue</button><p id="order-status"></p></form>', { url: "https://example.test", runScripts: "outside-only" });
    const window = dom.window as any;
    window.fetch = vi.fn();
    window.trackAudience = vi.fn();
    const source = readFileSync("reading-core/app.mjs", "utf8");
    const start = source.indexOf("$('#order-form').onsubmit=");
    const handler = source.slice(start, source.indexOf("\n", start));
    window.eval("const $=s=>document.querySelector(s),lang='en',t={working:'Preparing',error:'Unavailable'};const validateLocalizedForm=()=>null;" + handler);
    await window.document.querySelector("form").onsubmit(new window.Event("submit", { cancelable: true }));
    expect(window.fetch).not.toHaveBeenCalled();
    expect(window.document.querySelector("#order-status").textContent).toBe("Unavailable");
    expect(window.document.querySelector("button").disabled).toBe(false);
    dom.window.close();
  });
});
