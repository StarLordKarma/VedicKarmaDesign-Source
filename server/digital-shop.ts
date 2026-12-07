import { createShopService } from "./shop-orders";
import { registerShopPages } from "./shop-page";
import { registerAudioShop } from "./digital-shop-audio";
import type { Express, Request, Response } from "express";
import { digitalShopEnabled, GUIDE_ID, releasedShopGuide, renderPublicDigitalShop, publicShopLocale, type PublicShopLocale } from "./digital-shop-public";
import { resolve } from "node:path";
import { DIGITAL_PRODUCTS, shopLocale, type DigitalProduct, type ShopLocale, SHOP_TRADITIONS, SHOP_LOCALES } from "../shared/digital-shop";

export const digitalShopPreviewEnabled = () => process.env.DIGITAL_SHOP_PREVIEW_ENABLED === "true";
export const escapeShopHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const copy = {
  ru: { title: "Учебная библиотека по астрологии", label: "РЕДАКЦИОННЫЙ ПРЕДПРОСМОТР", intro: "Гиды и рабочие тетради для внимательного изучения западной и ведической астрологии находятся в разработке. Каждый материал указывает свою традицию. Это планы: заказать или скачать эти товары пока нельзя.", status: "В разработке", detail: "Посмотреть план", outline: "Планируемое содержание", back: "Все планируемые гиды", language: "Язык", home: "Главная Karma Life Design", freeTitle: "Попробуйте существующий бесплатный мини-разбор", freeBody: "Бесплатный мини-разбор использует западную астрологию и тропический зодиак. Это персональный результат на сайте, отдельный от планируемых учебных PDF-гидов.", freeAction: "Открыть бесплатный западный мини-разбор", disclaimer: "Астрология — символическая традиция для размышления, а не научно подтверждённый метод прогнозирования. Эти материалы не предоставляют медицинских, психологических, юридических или финансовых рекомендаций. Трактовки различаются между школами; их следует сопоставлять с личным опытом.", note: "Названия, содержание и форматы могут измениться при редакционной проверке. Бесплатные PDF-гиды в этом черновом каталоге также находятся в разработке.", format: "Планируемый формат", freePlan: "Планируемый бесплатный гид", paidPlan: "Планируемый учебный материал", detailNote: "Этот план описывает редакционное предложение. Готовый файл, окончательный состав, редакция и доступность ещё не одобрены." },
  en: { title: "The astrology study shelf", label: "EDITORIAL PREVIEW", intro: "Guides and workbooks in preparation for thoughtful study of Western and Vedic astrology, with each tradition clearly identified. These are planned materials; no product is available to order or download yet.", status: "In preparation", detail: "Explore the outline", outline: "Planned contents", back: "All planned guides", language: "Language", home: "Karma Life Design home", freeTitle: "Try the existing free mini reading", freeBody: "The free mini reading uses Western astrology and the tropical zodiac. It is a personal result on the website, separate from the planned educational PDF guides.", freeAction: "Open the free Western mini reading", disclaimer: "Astrology is a symbolic tradition for reflection, not a scientifically established method of prediction. These materials do not provide medical, mental health, legal or financial advice. Interpretations vary between schools and should be considered alongside lived experience.", note: "Titles, contents and formats may change during editorial review. The free PDF guides are also still in preparation.", format: "Planned format", freePlan: "Planned free guide", paidPlan: "Planned study product", detailNote: "This outline describes an editorial proposal. The finished file, final contents, edition and availability have not been approved." },
  es: { title: "La biblioteca de estudio astrológico", label: "VISTA PREVIA EDITORIAL", intro: "Guías y cuadernos en preparación para estudiar la astrología occidental y la védica, con cada tradición claramente identificada. Son materiales previstos; todavía no se pueden pedir ni descargar.", status: "En preparación", detail: "Explorar el esquema", outline: "Contenido previsto", back: "Todas las guías previstas", language: "Idioma", home: "Inicio de Karma Life Design", freeTitle: "Prueba la mini lectura gratuita existente", freeBody: "La mini lectura gratuita utiliza astrología occidental y el zodiaco tropical. Es un resultado personal en el sitio web, independiente de las guías PDF educativas en preparación.", freeAction: "Abrir la mini lectura occidental gratuita", disclaimer: "La astrología es una tradición simbólica para la reflexión, no un método de predicción científicamente demostrado. Estos materiales no ofrecen asesoramiento médico, psicológico, jurídico ni financiero. Las interpretaciones varían entre escuelas y deben contrastarse con la experiencia personal.", note: "Los títulos, contenidos y formatos pueden cambiar durante la revisión editorial. Las guías PDF gratuitas también siguen en preparación.", format: "Formato previsto", freePlan: "Guía gratuita prevista", paidPlan: "Material de estudio previsto", detailNote: "Este esquema describe una propuesta editorial. El archivo terminado, el contenido definitivo, la edición y la disponibilidad aún no han sido aprobados." },
  de: { title: "Die Bibliothek für Astrologiestudien", label: "REDAKTIONELLE VORSCHAU", intro: "Leitfäden und Arbeitshefte zum sorgfältigen Studium der westlichen und vedischen Astrologie sind in Vorbereitung. Jede Tradition wird klar benannt. Diese Materialien sind geplant; derzeit kann kein Produkt bestellt oder heruntergeladen werden.", status: "In Vorbereitung", detail: "Inhaltsentwurf ansehen", outline: "Geplanter Inhalt", back: "Alle geplanten Leitfäden", language: "Sprache", home: "Zur Startseite von Karma Life Design", freeTitle: "Die bestehende kostenlose Kurzdeutung ausprobieren", freeBody: "Die kostenlose Kurzdeutung nutzt westliche Astrologie und den tropischen Tierkreis. Sie liefert ein persönliches Ergebnis auf der Website und ist von den geplanten PDF-Lernmaterialien getrennt.", freeAction: "Kostenlose westliche Kurzdeutung öffnen", disclaimer: "Astrologie ist eine symbolische Tradition zur Reflexion und keine wissenschaftlich belegte Vorhersagemethode. Diese Materialien bieten keine medizinische, psychologische, rechtliche oder finanzielle Beratung. Deutungen unterscheiden sich zwischen Schulen und sollten mit eigenen Erfahrungen verglichen werden.", note: "Titel, Inhalte und Formate können sich während der redaktionellen Prüfung ändern. Auch die kostenlosen PDF-Leitfäden sind noch in Vorbereitung.", format: "Geplantes Format", freePlan: "Geplanter kostenloser Leitfaden", paidPlan: "Geplantes Lernmaterial", detailNote: "Dieser Inhaltsentwurf beschreibt ein redaktionelles Vorhaben. Die fertige Datei, die endgültigen Inhalte, die Ausgabe und die Verfügbarkeit sind noch nicht freigegeben." },
} as const;

export function renderDigitalShop(locale: ShopLocale, product?: DigitalProduct): string {
  const c = copy[locale];
  const esc = escapeShopHtml;
  const path = product ? `/shop/preview/${encodeURIComponent(product.id)}` : "/shop/preview";
  const traditions = {
    ru: { "western-tropical": "Западная астрология · Тропический зодиак", "vedic-lahiri": "Ведический джйотиш · Сидерический зодиак · Лахири", "reflective-journal": "Личные наблюдения · Недатированный дневник без расчётов" },
    en: { "western-tropical": "Western astrology · Tropical zodiac", "vedic-lahiri": "Vedic Jyotish · Sidereal zodiac · Lahiri", "reflective-journal": "Personal reflection · Undated journal without calculations" },
    es: { "western-tropical": "Astrología occidental · Zodiaco tropical", "vedic-lahiri": "Jyotish védico · Zodiaco sideral · Lahiri", "reflective-journal": "Reflexión personal · Diario sin fechas ni cálculos" },
    de: { "western-tropical": "Westliche Astrologie · Tropischer Tierkreis", "vedic-lahiri": "Vedisches Jyotish · Siderischer Tierkreis · Lahiri", "reflective-journal": "Persönliche Reflexion · Undatiertes Tagebuch ohne Berechnungen" },
  }[locale];
  const houseMethods = {
    ru: { "whole-sign": "Планируемая система: целые знаки", "declared-per-example": "Система домов: будет указана в каждом примере; проверка ещё не завершена", "not-applicable": "Без системы домов" },
    en: { "whole-sign": "Planned convention: whole sign houses", "declared-per-example": "House system: to be stated in each example; pending review", "not-applicable": "No house system" },
    es: { "whole-sign": "Convención prevista: casas de signo entero", "declared-per-example": "Sistema de casas: se indicará en cada ejemplo; pendiente de revisión", "not-applicable": "Sin sistema de casas" },
    de: { "whole-sign": "Geplante Konvention: Ganzzeichenhäuser", "declared-per-example": "Häusersystem: wird in jedem Beispiel benannt; Prüfung noch offen", "not-applicable": "Kein Häusersystem" },
  }[locale];
  const formatLabel = (format: DigitalProduct["format"]) => format === "PDF bundle" ? { en: "PDF bundle", es: "Colección PDF", de: "PDF-Sammlung", ru: "Комплект PDF" }[locale] : format;
  const languageNames = { en: "English", es: "Español", de: "Deutsch", ru: "Русский" };
  const skipLabel = { en: "Skip to content", es: "Ir al contenido", de: "Zum Inhalt springen", ru: "Перейти к содержанию" }[locale];
  const sectionsLabel = { en: "Traditions", es: "Tradiciones", de: "Traditionen", ru: "Традиции" }[locale];
  const card = (item: DigitalProduct) => `<article class="shop-card"><p class="shop-status">${c.status}</p><p class="shop-tradition">${traditions[item.tradition]}</p><h3><a href="/shop/preview/${encodeURIComponent(item.id)}?lang=${locale}">${esc(item.copy[locale].title)}</a></h3><p>${esc(item.copy[locale].description)}</p><p class="shop-format">${houseMethods[item.houseMethod]}</p><p class="shop-format">${c.format}: ${esc(formatLabel(item.format))} · ${item.priceKind === "free" ? c.freePlan : c.paidPlan}</p><a class="shop-text-link" href="/shop/preview/${encodeURIComponent(item.id)}?lang=${locale}">${c.detail}<span class="sr-only">: ${esc(item.copy[locale].title)}</span> <span aria-hidden="true">→</span></a></article>`;
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(product ? product.copy[locale].description : c.intro)}"><title>${esc(product ? product.copy[locale].title : c.title)} · Karma Life Design</title><link rel="stylesheet" href="/shop/assets/shop.css"></head><body><a class="shop-skip" href="#main">${skipLabel}</a><header class="shop-header"><a class="shop-brand" href="/?lang=${locale}" aria-label="${c.home}">KARMA LIFE DESIGN</a><nav aria-label="${c.language}">${SHOP_LOCALES.map(language => `<a href="${path}?lang=${language}" lang="${language}"${locale === language ? ' aria-current="page"' : ""}>${languageNames[language]}</a>`).join("")}</nav></header><main id="main"><section class="shop-intro"><p class="shop-eyebrow">${c.label}</p><h1>${esc(product ? product.copy[locale].title : c.title)}</h1><p>${esc(product ? product.copy[locale].description : c.intro)}</p></section>${product ? `<section class="shop-detail" aria-labelledby="outline"><p class="shop-status">${c.status}</p><p class="shop-tradition">${traditions[product.tradition]}</p><p class="shop-format">${houseMethods[product.houseMethod]}</p><h2 id="outline">${c.outline}</h2><ul>${product.copy[locale].contents.map(item => `<li>${esc(item)}</li>`).join("")}</ul><p>${c.format}: ${esc(formatLabel(product.format))}</p><p>${c.detailNote}</p><a class="shop-text-link" href="/shop/preview?lang=${locale}">← ${c.back}</a></section>` : `<nav class="shop-sections" aria-label="${sectionsLabel}">${SHOP_TRADITIONS.map(tradition => `<a href="#${tradition}">${traditions[tradition]}</a>`).join("")}</nav>${SHOP_TRADITIONS.map(tradition => `<section class="shop-collection" id="${tradition}" aria-labelledby="heading-${tradition}"><h2 id="heading-${tradition}">${traditions[tradition]}</h2><div class="shop-grid">${DIGITAL_PRODUCTS.filter(item => item.tradition === tradition).map(card).join("")}</div></section>`).join("")}`}<aside class="shop-free"><h2>${c.freeTitle}</h2><p>${c.freeBody}</p><a class="shop-action" href="/free-reading?lang=${locale}">${c.freeAction}</a></aside><p class="shop-note">${c.note}</p></main><footer><p>${c.disclaimer}</p><a href="/?lang=${locale}">${c.home}</a></footer></body></html>`;
}

export function registerDigitalShop(app: Express, options: { loadGuide?: typeof releasedShopGuide } = {}): void {
  const loadGuide = options.loadGuide ?? releasedShopGuide;
  const notFound = (res: Response) => res.status(404).set("X-Robots-Tag", "noindex, nofollow").type("text").send("Not found");
  const publicGuard = (_req: Request, res: Response, next: () => void) => {
    res.set("Cache-Control", "no-store");
    if (!digitalShopEnabled()) { notFound(res); return; }
    next();
  };
  const previewGuard = (_req: Request, res: Response, next: () => void) => {
    res.set({ "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" });
    if (!digitalShopPreviewEnabled()) { notFound(res); return; }
    next();
  };
  const localeOf = (req: Request, res: Response, preview = false) => {
    const locale = preview ? shopLocale(req.query.lang) : publicShopLocale(req.query.lang);
    if (!locale) res.status(400).set("X-Robots-Tag", "noindex, nofollow").type("text").send("Supported languages: en, ru, es, de");
    return locale;
  };
  const htmlHeaders = (res: Response, locale: PublicShopLocale) => res.set({ "Content-Language": locale, "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
  app.get("/shop/assets/shop.css", (_req, res) => {
    if (!digitalShopEnabled() && !digitalShopPreviewEnabled()) { notFound(res); return; }
    res.type("css").set("X-Content-Type-Options", "nosniff").sendFile(resolve("reading-core/shop.css"));
  });
  app.get("/shop/assets/shop-audience.mjs", (_req, res) => {
    if (!digitalShopEnabled() || process.env.SHOP_CHECKOUT_ENABLED !== "true") { notFound(res); return; }
    res.type("application/javascript").set("X-Content-Type-Options", "nosniff").sendFile(resolve("reading-core/shop-audience.mjs"));
  });
  app.get("/shop", publicGuard, (req, res) => {
    const locale = localeOf(req, res);
    if (!locale) return;
    const products = createShopService().catalog(locale).products;
    htmlHeaders(res, locale);
    if (products.length) res.set("Content-Security-Policy", "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    res.type("html").send(renderPublicDigitalShop(locale, loadGuide(locale), products));
  });
  app.get(`/shop/download/${GUIDE_ID}`, publicGuard, (req, res) => {
    const locale = localeOf(req, res);
    if (!locale) return;
    const guide = loadGuide(locale);
    if (!guide) { notFound(res); return; }
    res.set({ "Content-Language": locale, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${guide.filename}"`, "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" }).send(guide.bytes);
  });
  const previewPage = (req: Request, res: Response) => {
    const locale = localeOf(req, res, true) as ShopLocale | null;
    if (!locale) return;
    const product = req.params.slug ? DIGITAL_PRODUCTS.find(item => item.id === req.params.slug) : undefined;
    if (req.params.slug && !product) { notFound(res); return; }
    htmlHeaders(res, locale).type("html").send(renderDigitalShop(locale, product));
  };
  app.get("/shop/preview", previewGuard, previewPage);
  app.get("/shop/preview/:slug", previewGuard, previewPage);
  registerAudioShop(app);
  registerShopPages(app);
  // Unknown products, draft slugs, private files and writes never reach the legacy SPA.
  app.use("/shop", (_req, res) => { res.set("Cache-Control", "no-store"); notFound(res); });
}
