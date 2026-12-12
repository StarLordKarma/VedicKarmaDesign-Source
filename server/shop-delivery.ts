import { and, eq, inArray, lt } from "drizzle-orm";
import { getDb } from "./db";
import {
  shopOrders,
  shopEntitlements,
  shopDeliveryOutbox,
} from "../drizzle/schema";
import {
  createShopService,
  shopGrantToken,
  shopOrderToken,
  shopDigest,
  shopOrderIdentity,
} from "./shop-orders";
import { ENV } from "./_core/env";
import { shopCheckoutCopy } from "../shared/shop-copy";
import type { ShopLanguage } from "../shared/shop-contract";
import { SHOP_COUNTRY_CODES } from "../shared/shop-market-policy";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );
const deliveryCopy = {
  en: {
    subject: "Your digital purchase is ready",
    body: "Your payment has been verified. Open your protected order page to download the purchased files.",
    action: "Open your purchase",
  },
  ru: {
    subject: "Ваша цифровая покупка готова",
    body: "Оплата проверена. Откройте защищённую страницу заказа, чтобы скачать приобретённые файлы.",
    action: "Открыть покупку",
  },
  es: {
    subject: "Tu compra digital está lista",
    body: "El pago ha sido verificado. Abre la página protegida del pedido para descargar los archivos adquiridos.",
    action: "Abrir tu compra",
  },
  de: {
    subject: "Ihr digitaler Kauf steht bereit",
    body: "Die Zahlung wurde geprüft. Öffnen Sie Ihre geschützte Bestellseite, um die gekauften Dateien herunterzuladen.",
    action: "Kauf öffnen",
  },
};
const receiptCopy = {
  en: {
    order: "Order",
    edition: "Edition",
    seller: "Seller",
    contact: "Seller contact",
    total: "Order total",
    language: "Content language",
    accepted: "Agreement recorded at",
    until: "Download access until",
    conditions: "Purchase conditions",
    declarations: "Your recorded declarations",
    terms: "Terms version",
    privacy: "Privacy notice version",
  },
  ru: {
    order: "Заказ",
    edition: "Издание",
    seller: "Продавец",
    contact: "Контакт продавца",
    total: "Итого по заказу",
    language: "Язык материала",
    accepted: "Согласие зафиксировано",
    until: "Доступ к скачиванию до",
    conditions: "Условия покупки",
    declarations: "Ваши зафиксированные заявления",
    terms: "Версия условий",
    privacy: "Версия уведомления о конфиденциальности",
  },
  es: {
    order: "Pedido",
    edition: "Edición",
    seller: "Vendedor",
    contact: "Contacto del vendedor",
    total: "Total del pedido",
    language: "Idioma del contenido",
    accepted: "Acuerdo registrado el",
    until: "Acceso a la descarga hasta",
    conditions: "Condiciones de compra",
    declarations: "Tus declaraciones registradas",
    terms: "Versión de las condiciones",
    privacy: "Versión del aviso de privacidad",
  },
  de: {
    order: "Bestellung",
    edition: "Ausgabe",
    seller: "Verkäufer",
    contact: "Verkäuferkontakt",
    total: "Gesamtbetrag der Bestellung",
    language: "Sprache des Inhalts",
    accepted: "Zustimmung erfasst am",
    until: "Downloadzugang bis",
    conditions: "Kaufbedingungen",
    declarations: "Ihre erfassten Erklärungen",
    terms: "Fassung der Bedingungen",
    privacy: "Fassung des Datenschutzhinweises",
  },
};

/** Durable confirmation contains the purchase-time terms, not only a mutable link. */
export function renderShopReceipt(order: any, link: string) {
  const locale = order.locale as ShopLanguage,
    c = deliveryCopy[locale],
    r = receiptCopy[locale];
  const terms = JSON.parse(order.termsSnapshotJson),
    legal = terms.legal;
  if (
    !c ||
    !r ||
    !legal ||
    typeof legal.conditions?.[locale] !== "string" ||
    (terms.buyerCountry !== undefined &&
      (typeof terms.buyerCountry !== "string" ||
        !SHOP_COUNTRY_CODES.includes(terms.buyerCountry))) ||
    !terms.declarations ||
    typeof terms.declarations !== "object"
  )
    throw Error("SHOP_RECEIPT_INVALID");
  const declarations = Object.values(terms.declarations);
  if (
    !declarations.length ||
    declarations.some(value => typeof value !== "string" || !value.trim())
  )
    throw Error("SHOP_RECEIPT_INVALID");
  const total = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: order.currency,
  }).format(order.priceCents / 100);
  const rows = [
    [r.order, order.id],
    [r.edition, order.edition],
    [r.seller, legal.sellerName],
    [r.contact, legal.sellerContact],
    [r.total, total],
    [r.language, order.contentLocale],
    ...(terms.buyerCountry
      ? [[shopCheckoutCopy[locale].marketCountry, terms.buyerCountry]]
      : []),
    [r.accepted, terms.acceptedAt],
    [r.until, order.expiresAt.toISOString()],
    [r.terms, terms.termsVersion],
    [r.privacy, terms.privacyVersion],
  ];
  const text = [
    c.body,
    terms.title,
    `${c.action}: ${link}`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    r.conditions,
    legal.conditions[locale],
    r.declarations,
    ...declarations,
    shopCheckoutCopy[locale].rights,
  ].join("\n\n");
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.subject)}</title></head><body style="font-family:Arial,sans-serif;font-size:16px;line-height:1.55;color:#253952"><main style="max-width:640px;margin:auto;padding:20px"><h1>${esc(c.subject)}</h1><p>${esc(c.body)}</p><h2>${esc(terms.title)}</h2><p><a style="display:inline-block;padding:12px 18px;background:#253952;color:#fff" href="${esc(link)}">${esc(c.action)}</a></p><dl>${rows.map(([label, value]) => `<dt><strong>${esc(String(label))}</strong></dt><dd style="margin:0 0 12px">${esc(String(value))}</dd>`).join("")}</dl><h2>${esc(r.conditions)}</h2><p style="white-space:pre-wrap">${esc(legal.conditions[locale])}</p><h2>${esc(r.declarations)}</h2><ul>${declarations.map(value => `<li>${esc(String(value))}</li>`).join("")}</ul><p>${esc(shopCheckoutCopy[locale].rights)}</p></main></body></html>`;
  return { subject: c.subject, text, html };
}
export async function deliverShopOrder(
  orderId: string,
  options: {
    database?: typeof getDb;
    fetcher?: typeof fetch;
    now?: () => Date;
  } = {}
) {
  if (process.env.SHOP_CHECKOUT_ENABLED !== "true") return false;
  const db = await (options.database ?? getDb)();
  if (!db) return false;
  const now = options.now ?? (() => new Date()),
    fetcher = options.fetcher ?? fetch;
  if (!ENV.resendApiKey || !ENV.resendFromEmail) return false;
  // Persist the attempt BEFORE the external call. A process crash leaves 'sending'
  // for reconciliation instead of rolling it back into an unsent-looking row.
  const claim = await db.transaction(async tx => {
    const order = (
      await tx
        .select()
        .from(shopOrders)
        .where(eq(shopOrders.id, orderId))
        .for("update")
    )[0];
    const grant = (
      await tx
        .select()
        .from(shopEntitlements)
        .where(eq(shopEntitlements.orderId, orderId))
        .for("update")
    )[0];
    const outbox = (
      await tx
        .select()
        .from(shopDeliveryOutbox)
        .where(eq(shopDeliveryOutbox.orderId, orderId))
        .for("update")
    )[0];
    const recovering =
      outbox?.state === "sending" &&
      outbox.updatedAt &&
      outbox.updatedAt.getTime() < now().getTime() - 120_000;
    if (
      !order ||
      order.state !== "paid" ||
      order.identityHash !== shopOrderIdentity(order) ||
      !grant ||
      grant.state !== "active" ||
      grant.expiresAt <= now() ||
      grant.assetManifestJson !== order.assetManifestJson ||
      !outbox ||
      (outbox.state !== "pending" && !recovering) ||
      outbox.attempts >= 5 ||
      (outbox.nextAttemptAt && outbox.nextAttemptAt > now()) ||
      outbox.recipient !== order.buyerEmail
    )
      return null;
    if (
      outbox.startedAt &&
      now().getTime() - outbox.startedAt.getTime() >= 23 * 3600_000
    ) {
      await tx
        .update(shopDeliveryOutbox)
        .set({ state: "failed" })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return null;
    }
    // MySQL timestamp columns store whole seconds; keep the returned claim identical.
    const startedAt =
      outbox.startedAt ?? new Date(Math.floor(now().getTime() / 1000) * 1000);
    await tx
      .update(shopDeliveryOutbox)
      .set({ state: "sending", startedAt, attempts: outbox.attempts + 1 })
      .where(eq(shopDeliveryOutbox.orderId, orderId));
    return { startedAt, attempt: outbox.attempts + 1 };
  });
  if (!claim) return false;
  // Recheck the paid order under the same lock used by revocation, then make the
  // bounded provider call. The preceding durable claim survives a process crash.
  return db.transaction(async tx => {
    const order = (
      await tx
        .select()
        .from(shopOrders)
        .where(eq(shopOrders.id, orderId))
        .for("update")
    )[0];
    const grant = (
      await tx
        .select()
        .from(shopEntitlements)
        .where(eq(shopEntitlements.orderId, orderId))
        .for("update")
    )[0];
    const outbox = (
      await tx
        .select()
        .from(shopDeliveryOutbox)
        .where(eq(shopDeliveryOutbox.orderId, orderId))
        .for("update")
    )[0];
    if (
      !outbox ||
      outbox.state !== "sending" ||
      outbox.attempts !== claim.attempt ||
      outbox.startedAt?.getTime() !== claim.startedAt.getTime()
    )
      return false;
    if (now().getTime() - claim.startedAt.getTime() >= 23 * 3600_000) {
      await tx
        .update(shopDeliveryOutbox)
        .set({ state: "failed" })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return false;
    }
    if (
      !order ||
      order.state !== "paid" ||
      order.identityHash !== shopOrderIdentity(order) ||
      !grant ||
      grant.state !== "active" ||
      grant.expiresAt <= now() ||
      grant.assetManifestJson !== order.assetManifestJson ||
      outbox.recipient !== order.buyerEmail
    ) {
      await tx
        .update(shopDeliveryOutbox)
        .set({ state: "cancelled" })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return false;
    }
    const token = shopGrantToken(order);
    if (shopDigest(token) !== grant.tokenHash) return false;
    const terms = JSON.parse(order.termsSnapshotJson),
      locale = order.locale as ShopLanguage,
      c = deliveryCopy[locale];
    if (!c) return false;
    const link = new URL(
      `/shop/order/${shopOrderToken(order)}`,
      process.env.PUBLIC_BASE_URL || "https://karmalifedesign.com"
    ).href;
    const payload = JSON.parse(outbox.payloadJson);
    if (
      payload.orderId !== order.id ||
      payload.sku !== order.sku ||
      payload.edition !== order.edition ||
      payload.title !== terms.title
    )
      return false;
    let receipt: ReturnType<typeof renderShopReceipt>;
    try {
      receipt = renderShopReceipt(order, link);
    } catch {
      await tx
        .update(shopDeliveryOutbox)
        .set({ state: "failed" })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return false;
    }
    try {
      const endpoint =
        process.env.RESEND_BASE_URL || "https://api.resend.com/emails";
      const response = await fetcher(endpoint, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
        headers: {
          Authorization: `Bearer ${ENV.resendApiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": outbox.idempotencyKey,
        },
        body: JSON.stringify({
          from: ENV.resendFromEmail,
          to: [outbox.recipient],
          ...receipt,
        }),
      });
      if (!response.ok) {
        // The durable first-attempt time limits all same-key retries to 23h.
        await tx
          .update(shopDeliveryOutbox)
          .set({
            state:
              response.status === 429 || response.status >= 500
                ? "pending"
                : "failed",
            nextAttemptAt: new Date(now().getTime() + 60_000),
          })
          .where(eq(shopDeliveryOutbox.orderId, orderId));
        return false;
      }
      const result = (await response.json()) as { id?: unknown };
      if (
        typeof result.id !== "string" ||
        !/^[A-Za-z0-9_-]{1,256}$/.test(result.id)
      ) {
        await tx
          .update(shopDeliveryOutbox)
          .set({ state: "failed" })
          .where(eq(shopDeliveryOutbox.orderId, orderId));
        return false;
      }
      await tx
        .update(shopDeliveryOutbox)
        .set({
          state: "accepted",
          acceptedAt: now(),
          providerMessageId: result.id,
        })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return true;
    } catch {
      // Reusing the exact payload/key is safe only within the durable 23h window.
      await tx
        .update(shopDeliveryOutbox)
        .set({
          state: "pending",
          nextAttemptAt: new Date(now().getTime() + 60_000),
        })
        .where(eq(shopDeliveryOutbox.orderId, orderId));
      return false;
    }
  });
}
let running = false;
export async function runShopWorker() {
  if (running || process.env.SHOP_CHECKOUT_ENABLED !== "true") return;
  running = true;
  try {
    await createShopService().reconcile();
    const db = await getDb();
    if (!db) return;
    const outboxes = await db
      .select({ orderId: shopDeliveryOutbox.orderId })
      .from(shopDeliveryOutbox)
      .where(
        and(
          inArray(shopDeliveryOutbox.state, ["pending", "sending"]),
          lt(shopDeliveryOutbox.attempts, 5)
        )
      )
      .limit(10);
    for (const row of outboxes) await deliverShopOrder(row.orderId);
  } finally {
    running = false;
  }
}
export function startShopWorker() {
  if (process.env.SHOP_CHECKOUT_ENABLED !== "true") return;
  const run = () => {
    void runShopWorker().catch(() => undefined);
  };
  run();
  setInterval(run, 30_000).unref();
}
