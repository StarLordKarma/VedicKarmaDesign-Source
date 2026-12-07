import { renderShopCards, type ShopCard } from "./shop-merchandising";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AUDIO_LOCALES, audioLocale, type AudioLocale } from "../shared/audio-catalog";
import { audioShopNavigation } from "./digital-shop-audio";
export const PUBLIC_SHOP_LOCALES = AUDIO_LOCALES;
export type PublicShopLocale = AudioLocale;
export const publicShopLocale = audioLocale;
import { SITE_ORIGIN } from "../shared/seo";

export const digitalShopEnabled = () => process.env.DIGITAL_SHOP_ENABLED !== "false";
export const GUIDE_ID = "birth-chart-foundations";
const MAX_GUIDE_BYTES = 12 * 1024 * 1024;
export type ReleasedShopGuide = Readonly<{ bytes: Buffer; filename: string; sha256: string; version: string }>;

/** Fixed release files only: this is not a storage proxy or an order download API. */
export function releasedShopGuide(locale: PublicShopLocale, directory = resolve("reading-core/public/shop")): ReleasedShopGuide | null {
  try {
    const root = directory;
    const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));
    if (manifest.id !== GUIDE_ID || manifest.releaseStatus !== "approved" || typeof manifest.version !== "string" || !/^[a-zA-Z0-9._-]{1,40}$/.test(manifest.version)) return null;
    const entry = manifest.files?.[locale];
    const filename = `${GUIDE_ID}-${locale}.pdf`;
    if (!entry || entry.filename !== filename || typeof entry.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(entry.sha256)) return null;
    const bytes = readFileSync(resolve(root, filename));
    if (bytes.length < 100 || bytes.length > MAX_GUIDE_BYTES || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") return null;
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== entry.sha256) return null;
    return { bytes, filename, sha256, version: manifest.version };
  } catch { return null; }
}

export function publicShopUrl(locale: PublicShopLocale): string {
  return `${SITE_ORIGIN}/shop${locale === "en" ? "" : `?lang=${locale}`}`;
}
const esc = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
export const publicShopCopy = {
  en: {
    title: "Astrology guides & personal readings", description: "Explore a free educational PDF about Western and Vedic birth charts, or compare the site's personal astrology readings. Two traditions, clearly explained.",
    eyebrow: "THE KARMA LIFE DESIGN LIBRARY", intro: "Learn the language of a birth chart, then choose your next step. Our reusable study materials and personal readings serve different purposes.",
    language: "Language", home: "Karma Life Design home", skip: "Skip to content", education: "Learn at your own pace", guideTitle: "Birth Chart Foundations", guideBody: "A free educational guide with separate introductions to Western tropical astrology and Vedic Jyotish. Learn the basic terms, compare the systems and use questions for personal reflection.",
    guideNote: "Reusable educational PDF · No personal chart calculation · No email or registration", guideAction: "Download the free guide", free: "FREE PDF", guideTopics: ["Western astrology: the tropical zodiac", "Vedic Jyotish: the sidereal zodiac and Lahiri convention", "Symbols, questions and the limits of interpretation"],
    personal: "Looking for a reading of your own chart?", personalIntro: "These existing services use your information to prepare a personal reading. Review the examples, current prices and payment conditions on the main site before ordering.",
    western: "Western astrology", westernBody: "Explore personal portraits and daily or monthly readings using the tropical zodiac.", westernAction: "Compare Western readings", vedic: "Vedic Jyotish", vedicBody: "Explore personal Vedic reading packages using the sidereal zodiac and Lahiri convention.", vedicAction: "Compare Vedic readings",
    miniTitle: "Start with a free personal mini reading", miniBody: "The existing mini reading uses Western astrology and the tropical zodiac. It shows a personal result on the website, separate from the educational guide.", miniAction: "Try the free Western mini reading", miniNote: "No email or registration", privacy: "Privacy", refunds: "Payment and refund terms", source: "Source code (AGPL)",
    disclaimer: "Astrology is a symbolic tradition for reflection, not a scientifically established method of prediction. These materials and readings do not provide medical, mental health, legal or financial advice. Interpretations vary between schools and should be considered alongside lived experience.",
  },
  es: {
    title: "Guías de astrología y lecturas personales", description: "Explora una guía PDF gratuita sobre cartas natales occidentales y védicas, o compara las lecturas astrológicas personales del sitio. Dos tradiciones claramente explicadas.",
    eyebrow: "LA BIBLIOTECA DE KARMA LIFE DESIGN", intro: "Aprende el lenguaje de una carta natal y elige tu siguiente paso. Los materiales de estudio reutilizables y las lecturas personales tienen propósitos diferentes.",
    language: "Idioma", home: "Inicio de Karma Life Design", skip: "Ir al contenido", education: "Aprende a tu ritmo", guideTitle: "Fundamentos de la carta natal", guideBody: "Una guía educativa gratuita con introducciones separadas a la astrología occidental tropical y al Jyotish védico. Aprende los términos básicos, compara los sistemas y utiliza preguntas para la reflexión personal.",
    guideNote: "PDF educativo reutilizable · Sin cálculo de una carta personal · Sin correo ni registro", guideAction: "Descargar la guía gratuita", free: "PDF GRATUITO", guideTopics: ["Astrología occidental: el zodiaco tropical", "Jyotish védico: el zodiaco sideral y la convención Lahiri", "Símbolos, preguntas y límites de la interpretación"],
    personal: "¿Buscas una lectura de tu propia carta?", personalIntro: "Estos servicios existentes utilizan tus datos para preparar una lectura personal. Revisa los ejemplos, los precios actuales y las condiciones de pago en el sitio principal antes de hacer un pedido.",
    western: "Astrología occidental", westernBody: "Explora retratos personales y lecturas diarias o mensuales con el zodiaco tropical.", westernAction: "Comparar lecturas occidentales", vedic: "Jyotish védico", vedicBody: "Explora los paquetes de lecturas védicas personales con el zodiaco sideral y la convención Lahiri.", vedicAction: "Comparar lecturas védicas",
    miniTitle: "Empieza con una mini lectura personal gratuita", miniBody: "La mini lectura existente utiliza astrología occidental y el zodiaco tropical. Muestra un resultado personal en el sitio web, independiente de la guía educativa.", miniAction: "Probar la mini lectura occidental gratuita", miniNote: "Sin correo ni registro", privacy: "Privacidad", refunds: "Condiciones de pago y reembolso", source: "Código fuente (AGPL)",
    disclaimer: "La astrología es una tradición simbólica para la reflexión, no un método de predicción científicamente demostrado. Estos materiales y lecturas no ofrecen asesoramiento médico, psicológico, jurídico ni financiero. Las interpretaciones varían entre escuelas y deben contrastarse con la experiencia personal.",
  },
  de: {
    title: "Astrologie-Leitfäden und persönliche Deutungen", description: "Entdecken Sie einen kostenlosen PDF-Leitfaden zu westlichen und vedischen Geburtshoroskopen oder vergleichen Sie die persönlichen Deutungen der Website. Zwei klar erklärte Traditionen.",
    eyebrow: "DIE BIBLIOTHEK VON KARMA LIFE DESIGN", intro: "Lernen Sie die Sprache eines Geburtshoroskops kennen und wählen Sie Ihren nächsten Schritt. Unsere wiederverwendbaren Lernmaterialien und persönlichen Deutungen erfüllen unterschiedliche Aufgaben.",
    language: "Sprache", home: "Zur Startseite von Karma Life Design", skip: "Zum Inhalt springen", education: "Im eigenen Tempo lernen", guideTitle: "Grundlagen des Geburtshoroskops", guideBody: "Ein kostenloser Leitfaden mit getrennten Einführungen in die westliche Astrologie mit tropischem Tierkreis und das vedische Jyotish. Lernen Sie Grundbegriffe kennen, vergleichen Sie die Systeme und nutzen Sie Fragen zur persönlichen Reflexion.",
    guideNote: "Wiederverwendbares Lernmaterial als PDF · Keine persönliche Horoskopberechnung · Ohne E-Mail oder Registrierung", guideAction: "Kostenlosen Leitfaden herunterladen", free: "KOSTENLOSES PDF", guideTopics: ["Westliche Astrologie: der tropische Tierkreis", "Vedisches Jyotish: der siderische Tierkreis und die Lahiri-Konvention", "Symbole, Fragen und Grenzen der Deutung"],
    personal: "Suchen Sie eine Deutung Ihres eigenen Horoskops?", personalIntro: "Diese bestehenden Angebote verwenden Ihre Angaben für eine persönliche Deutung. Sehen Sie sich vor einer Bestellung die Beispiele, aktuellen Preise und Zahlungsbedingungen auf der Hauptseite an.",
    western: "Westliche Astrologie", westernBody: "Entdecken Sie persönliche Porträts sowie Tages- und Monatsdeutungen mit dem tropischen Tierkreis.", westernAction: "Westliche Deutungen vergleichen", vedic: "Vedisches Jyotish", vedicBody: "Entdecken Sie persönliche vedische Deutungspakete mit siderischem Tierkreis und Lahiri-Konvention.", vedicAction: "Vedische Deutungen vergleichen",
    miniTitle: "Mit einer kostenlosen persönlichen Kurzdeutung beginnen", miniBody: "Die bestehende Kurzdeutung nutzt westliche Astrologie und den tropischen Tierkreis. Sie zeigt ein persönliches Ergebnis auf der Website und ist vom Lernleitfaden getrennt.", miniAction: "Kostenlose westliche Kurzdeutung ausprobieren", miniNote: "Ohne E-Mail oder Registrierung", privacy: "Datenschutz", refunds: "Zahlungs- und Erstattungsbedingungen", source: "Quellcode (AGPL)",
    disclaimer: "Astrologie ist eine symbolische Tradition zur Reflexion und keine wissenschaftlich belegte Vorhersagemethode. Diese Materialien und Deutungen bieten keine medizinische, psychologische, rechtliche oder finanzielle Beratung. Deutungen unterscheiden sich zwischen Schulen und sollten mit eigenen Erfahrungen verglichen werden.",
  },
  ru: {
    title: "Астрологические руководства и персональные разборы", description: "Бесплатное PDF-руководство по западным и ведическим картам рождения и персональные астрологические разборы. Две традиции с ясным объяснением различий.",
    eyebrow: "БИБЛИОТЕКА KARMA LIFE DESIGN", intro: "Познакомьтесь с языком карты рождения и выберите следующий шаг. Учебные материалы для самостоятельной работы и персональные разборы решают разные задачи.",
    language: "Язык", home: "На главную Karma Life Design", skip: "Перейти к содержимому", education: "Изучайте в своём темпе", guideTitle: "Основы карты рождения", guideBody: "Бесплатное учебное руководство с отдельными введениями в западную тропическую астрологию и ведический джйотиш. Основные понятия, сравнение систем и вопросы для самостоятельного размышления.",
    guideNote: "Учебный PDF для повторного использования · Без расчёта персональной карты · Без email и регистрации", guideAction: "Скачать бесплатное руководство", free: "БЕСПЛАТНЫЙ PDF", guideTopics: ["Западная астрология: тропический зодиак", "Ведический джйотиш: сидерический зодиак и конвенция Лахири", "Символы, вопросы и ограничения интерпретации"],
    personal: "Ищете разбор собственной карты?", personalIntro: "Эти действующие услуги используют ваши данные для подготовки персонального разбора. Перед заказом изучите примеры, актуальные цены и условия оплаты на главной странице.",
    western: "Западная астрология", westernBody: "Персональные портреты и разборы на день или месяц с использованием тропического зодиака.", westernAction: "Сравнить западные разборы", vedic: "Ведический джйотиш", vedicBody: "Пакеты персональных ведических разборов с использованием сидерического зодиака и конвенции Лахири.", vedicAction: "Сравнить ведические разборы",
    miniTitle: "Начните с бесплатного персонального мини-разбора", miniBody: "Действующий мини-разбор использует западную астрологию и тропический зодиак. Персональный результат показывается на сайте отдельно от учебного руководства.", miniAction: "Попробовать бесплатный западный мини-разбор", miniNote: "Без email и регистрации", privacy: "Конфиденциальность", refunds: "Условия оплаты и возврата", source: "Исходный код (AGPL)",
    disclaimer: "Астрология — символическая традиция для размышления, а не научно подтверждённый метод предсказания. Эти материалы и разборы не заменяют медицинскую, психологическую, юридическую или финансовую консультацию. Интерпретации различаются между школами; сопоставляйте их с собственным опытом.",
  },
} as const;

export function renderPublicDigitalShop(locale: PublicShopLocale, guide: ReleasedShopGuide | null, products: readonly ShopCard[] = []): string {
  const c = publicShopCopy[locale];
  const languages = { en: "English", ru: "Русский", es: "Español", de: "Deutsch" };
  const alternate = PUBLIC_SHOP_LOCALES.map(language => `<link rel="alternate" hreflang="${language}" href="${esc(publicShopUrl(language))}">`).join("");
  const navigation = PUBLIC_SHOP_LOCALES.map(language => `<a href="/shop?lang=${language}" lang="${language}" hreflang="${language}"${language === locale ? ' aria-current="page"' : ""}>${languages[language]}</a>`).join("");
  const guideMarkup = guide ? `<section class="shop-ready-section" aria-labelledby="study-heading"><div class="shop-section-title"><p class="shop-eyebrow">01</p><h2 id="study-heading">${esc(c.education)}</h2></div><article class="shop-ready-guide"><div class="shop-book" aria-hidden="true"><span>KARMA LIFE DESIGN</span><div class="shop-book-symbol">☉<span>☽</span></div><b>${esc(c.guideTitle)}</b><small>PDF · ${locale.toUpperCase()}</small></div><div class="shop-guide-copy"><p class="shop-status">${esc(c.free)}</p><h3>${esc(c.guideTitle)}</h3><p>${esc(c.guideBody)}</p><ul>${c.guideTopics.map(topic => `<li>${esc(topic)}</li>`).join("")}</ul><a class="shop-action" href="/shop/download/${GUIDE_ID}?lang=${locale}">${esc(c.guideAction)} <span aria-hidden="true">↓</span></a><p class="shop-note">${esc(c.guideNote)}</p></div></article></section>` : "";
  const guideAlternatives = !guide && locale === "ru" ? `<section class="shop-free"><div><h2>Учебное руководство на других языках</h2><p>Русское издание пока недоступно. Можно выбрать опубликованную версию на английском, испанском или немецком языке.</p><nav aria-label="Язык руководства"><a href="/shop?lang=en">English</a> · <a href="/shop?lang=es">Español</a> · <a href="/shop?lang=de">Deutsch</a></nav></div></section>` : "";
  const audioNavigation = audioShopNavigation(locale);
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.title)} · Karma Life Design</title><meta name="description" content="${esc(guide ? c.description : c.personalIntro)}"><meta name="robots" content="index,follow"><link rel="canonical" href="${esc(publicShopUrl(locale))}">${alternate}<link rel="alternate" hreflang="x-default" href="${esc(publicShopUrl("en"))}"><meta property="og:type" content="website"><meta property="og:site_name" content="Karma Life Design"><meta property="og:title" content="${esc(c.title)}"><meta property="og:description" content="${esc(guide ? c.description : c.personalIntro)}"><meta property="og:url" content="${esc(publicShopUrl(locale))}"><link rel="stylesheet" href="/shop/assets/shop.css">${products.length ? '<script type="module" src="/shop/assets/shop-audience.mjs"></script>' : ""}</head><body data-shop-public="true"><a class="shop-skip" href="#main">${esc(c.skip)}</a><header class="shop-header"><a class="shop-brand" href="/?lang=${locale}" aria-label="${esc(c.home)}">Karma Life Design<span>${esc(c.eyebrow)}</span></a><nav aria-label="${esc(c.language)}">${navigation}</nav></header><main id="main"><section class="shop-hero"><div class="shop-hero-copy"><p class="shop-eyebrow">${esc(c.eyebrow)}</p><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p></div><div class="shop-orbit" aria-hidden="true"><span>☉</span><i>☽</i></div></section><div class="shop-public-content">${audioNavigation ? `<nav class="shop-sections">${audioNavigation}</nav>` : ""}${guideMarkup}${guideAlternatives}${renderShopCards(products,locale)}<section class="shop-personal" aria-labelledby="personal-heading"><div class="shop-section-title"><p class="shop-eyebrow">${guide ? "02" : "01"}</p><h2 id="personal-heading">${esc(c.personal)}</h2><p>${esc(c.personalIntro)}</p></div><div class="shop-grid"><article class="shop-card"><p class="shop-tradition">${esc(c.western)}</p><h3>${esc(c.western)}</h3><p>${esc(c.westernBody)}</p><a class="shop-text-link" href="/?lang=${locale}#offers-western">${esc(c.westernAction)} <span aria-hidden="true">→</span></a></article><article class="shop-card"><p class="shop-tradition">${esc(c.vedic)}</p><h3>${esc(c.vedic)}</h3><p>${esc(c.vedicBody)}</p><a class="shop-text-link" href="/?lang=${locale}#offers-vedic">${esc(c.vedicAction)} <span aria-hidden="true">→</span></a></article></div></section><aside class="shop-free"><div><p class="shop-eyebrow">${esc(c.miniNote)}</p><h2>${esc(c.miniTitle)}</h2><p>${esc(c.miniBody)}</p></div><a class="shop-action shop-action-secondary" href="/free-reading?lang=${locale}">${esc(c.miniAction)} <span aria-hidden="true">→</span></a></aside></div></main><footer><p>${esc(c.disclaimer)}</p><nav class="shop-footer-nav"><a href="/?lang=${locale}">${esc(c.home)}</a><a href="/privacy?lang=${locale}">${esc(c.privacy)}</a><a href="/refunds?lang=${locale}">${esc(c.refunds)}</a><a href="https://github.com/StarLordKarma/VedicKarmaDesign-Source" rel="noopener">${esc(c.source)}</a></nav></footer></body></html>`;
}

export function shopHomeNavigation(locale: string): string {
  if (!digitalShopEnabled() || !PUBLIC_SHOP_LOCALES.includes(locale as PublicShopLocale)) return "";
  const label = { en: "Guides & readings", ru: "Руководства и разборы", es: "Guías y lecturas", de: "Leitfäden und Deutungen" }[locale as PublicShopLocale];
  return `<a class="shop-home-link" href="/shop?lang=${locale}">${esc(label)}</a>`;
}
