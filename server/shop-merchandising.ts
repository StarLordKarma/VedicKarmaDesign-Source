import type { ShopLanguage } from "../shared/shop-contract";
import { EUROPE_MARKET_POLICY_ID, type ShopMarketPolicy } from "../shared/shop-market-policy";
import { shopCheckoutCopy } from "../shared/shop-copy";
import { shopTrackingKey } from "./shop-tracking";
export type ShopCard = {
  sku: string;
  title: string;
  description: string;
  contentLocale: ShopLanguage;
  priceCents: number;
  currency: "USD";
  format: string;
  legal?: { marketPolicy?: ShopMarketPolicy };
};
const copy = {
  en: {
    title: "Digital downloads",
    buy: "View product and payment options",
    language: "Content language",
    note: "One downloadable edition. Check the content language before paying.",
    privacy: "Privacy choices",
    explain:
      "Optional analytics count product views and clicks only after consent. Analytics events do not include email addresses, payment or birth data.",
    allow: "Allow analytics",
    decline: "Continue without analytics",
  },
  ru: {
    title: "Цифровые издания",
    buy: "Товар и способы оплаты",
    language: "Язык материала",
    note: "Одно скачиваемое издание. Проверьте язык материала перед оплатой.",
    privacy: "Настройки конфиденциальности",
    explain:
      "Необязательная аналитика учитывает просмотры и переходы только с согласия. События аналитики не содержат email, платёжных данных и данных рождения.",
    allow: "Разрешить аналитику",
    decline: "Продолжить без аналитики",
  },
  de: {
    title: "Digitale Downloads",
    buy: "Produkt und Zahlungsoptionen ansehen",
    language: "Sprache des Inhalts",
    note: "Eine Ausgabe zum Herunterladen. Prüfen Sie vor der Zahlung die Sprache des Inhalts.",
    privacy: "Datenschutzeinstellungen",
    explain:
      "Optionale Analyse zählt Produktansichten und Klicks nur nach Einwilligung. Analyseereignisse enthalten keine E-Mail-Adressen, Zahlungs- oder Geburtsdaten.",
    allow: "Analyse erlauben",
    decline: "Ohne Analyse fortfahren",
  },
  es: {
    title: "Descargas digitales",
    buy: "Ver el producto y las opciones de pago",
    language: "Idioma del contenido",
    note: "Una edición descargable. Comprueba el idioma del contenido antes de pagar.",
    privacy: "Preferencias de privacidad",
    explain:
      "La analítica opcional cuenta las vistas de productos y los clics solo con consentimiento. Los eventos analíticos no incluyen direcciones de correo, datos de pago ni de nacimiento.",
    allow: "Permitir analítica",
    decline: "Continuar sin analítica",
  },
};
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );
export function renderShopCards(
  products: readonly ShopCard[],
  locale: ShopLanguage
) {
  if (!products.length) return "";
  const c = copy[locale];
  const marketNotice = products.some(p => p.legal?.marketPolicy?.id === EUROPE_MARKET_POLICY_ID)
    ? `<p class="shop-note">${esc(shopCheckoutCopy[locale].marketNotice)}</p>`
    : "";
  const languageName = (code: ShopLanguage) =>
    ({ en: "English", ru: "Русский", de: "Deutsch", es: "Español" })[code];
  return `<section aria-labelledby="downloads-title" class="shop-ready-section"><h2 id="downloads-title">${c.title}</h2><p>${c.note}</p>${marketNotice}${products.map(p => `<article class="shop-ready-guide" data-shop-product="${shopTrackingKey(p.sku)}"><div class="shop-book" aria-hidden="true"><span>KARMA LIFE DESIGN</span><div class="shop-book-symbol">☽</div><b>${esc(p.title)}</b><small>${esc(languageName(p.contentLocale))}</small></div><div class="shop-guide-copy"><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><p>${c.language}: <strong>${esc(languageName(p.contentLocale))}</strong> · ${esc(new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(p.priceCents / 100))}</p><a class="shop-action" data-shop-buy href="/shop/buy/${encodeURIComponent(p.sku)}?lang=${locale}">${c.buy}</a></div></article>`).join("")}</section><section id="shop-privacy-choice" aria-label="${c.privacy}" hidden><h2>${c.privacy}</h2><p>${c.explain}</p><button type="button" data-shop-allow>${c.allow}</button> <button type="button" data-shop-decline>${c.decline}</button></section><button type="button" id="shop-privacy-open">${c.privacy}</button><nav class="shop-footer-nav"><a href="/shop/terms?lang=${locale}">${esc({ en: "Digital purchase terms", ru: "Условия покупки цифровых товаров", de: "Kaufbedingungen für Downloads", es: "Condiciones de compra digital" }[locale])}</a><a href="/shop/privacy?lang=${locale}">${c.privacy}</a></nav>`;
}
