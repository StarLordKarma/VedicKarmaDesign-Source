import type { Express } from "express";
import { createHash } from "node:crypto";
import { readFileSync, statSync, openSync, readSync, closeSync, fstatSync } from "node:fs";
import { resolve } from "node:path";
import { AUDIO_PRODUCTS, AUDIO_LOCALES, AUDIO_CATEGORIES, audioLocale, audioCheckoutAvailable, passesAudioReleaseGates, type AudioProduct, type AudioLocale, type AudioCategory } from "../shared/audio-catalog";

const esc = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const labels = {
  en: { title: "Audiobooks", night: "Night listening", move: "On the move", all: "All categories", languages: "Recording language", allLanguages: "All languages", filter: "Filter", author: "Author", narrator: "Human narrator", duration: "Duration", sample: "Listen to an excerpt", fallback: "Your browser cannot play this audio excerpt.", back: "Guides and readings", language: "Language", minutes: "min", noMatch: "No released recordings match these filters." },
  ru: { title: "Аудиокниги", night: "Слушать перед сном", move: "В пути", all: "Все категории", languages: "Язык записи", allLanguages: "Все языки", filter: "Показать", author: "Автор", narrator: "Чтец", duration: "Продолжительность", sample: "Послушать фрагмент", fallback: "Ваш браузер не воспроизводит этот аудиофрагмент.", back: "Руководства и разборы", language: "Язык", minutes: "мин", noMatch: "Среди опубликованных записей нет подходящих под эти фильтры." },
  es: { title: "Audiolibros", night: "Para escuchar de noche", move: "En movimiento", all: "Todas las categorías", languages: "Idioma de la grabación", allLanguages: "Todos los idiomas", filter: "Filtrar", author: "Autor", narrator: "Narrador humano", duration: "Duración", sample: "Escuchar un fragmento", fallback: "Tu navegador no puede reproducir este fragmento.", back: "Guías y lecturas", language: "Idioma", minutes: "min", noMatch: "No hay grabaciones publicadas que coincidan con estos filtros." },
  de: { title: "Hörbücher", night: "Zum Hören am Abend", move: "Unterwegs", all: "Alle Kategorien", languages: "Sprache der Aufnahme", allLanguages: "Alle Sprachen", filter: "Filtern", author: "Autor", narrator: "Menschlicher Sprecher", duration: "Dauer", sample: "Hörprobe abspielen", fallback: "Ihr Browser kann diese Hörprobe nicht abspielen.", back: "Leitfäden und Deutungen", language: "Sprache", minutes: "Min.", noMatch: "Keine veröffentlichten Aufnahmen entsprechen diesen Filtern." },
} as const;
const footerCopy = {
  en: { privacy: "Privacy", refunds: "Payment and refund terms for existing readings", source: "Source code (AGPL)", notice: "Astrology is a symbolic tradition for reflection, not a scientifically established method of prediction or a substitute for medical, mental health, legal or financial advice. Terms for a paid audiobook must be shown before it can be ordered. Mandatory consumer rights are preserved." },
  ru: { privacy: "Конфиденциальность", refunds: "Условия оплаты и возврата действующих разборов", source: "Исходный код (AGPL)", notice: "Астрология — символическая традиция для размышления, а не научно подтверждённый метод предсказания или замена медицинской, психологической, юридической либо финансовой консультации. Условия платной аудиокниги должны быть раскрыты до возможности заказа. Обязательные права потребителя сохраняются." },
  es: { privacy: "Privacidad", refunds: "Condiciones de pago y reembolso de las lecturas existentes", source: "Código fuente (AGPL)", notice: "La astrología es una tradición simbólica para la reflexión, no un método de predicción científicamente demostrado ni un sustituto del asesoramiento médico, psicológico, jurídico o financiero. Las condiciones de un audiolibro de pago deben mostrarse antes de que pueda pedirse. Se conservan los derechos imperativos del consumidor." },
  de: { privacy: "Datenschutz", refunds: "Zahlungs- und Erstattungsbedingungen der bestehenden Deutungen", source: "Quellcode (AGPL)", notice: "Astrologie ist eine symbolische Tradition zur Reflexion, keine wissenschaftlich belegte Vorhersagemethode und kein Ersatz für medizinische, psychologische, rechtliche oder finanzielle Beratung. Bedingungen für ein kostenpflichtiges Hörbuch müssen vor einer möglichen Bestellung angezeigt werden. Zwingende Verbraucherrechte bleiben erhalten." },
} as const;
const languageNames = { en: "English", ru: "Русский", es: "Español", de: "Deutsch" };

/** Fully closed until the audio payment and private delivery implementation is reviewed. */
export function releasedAudioProducts(): readonly AudioProduct[] {
  if (!audioCheckoutAvailable()) return [];
  return AUDIO_PRODUCTS.filter(product => passesAudioReleaseGates(product) && audioPreviewBytes(product) !== null && audioMasterVerified(product));
}
const masterVerificationCache = new Map<string, string>();
/** Hash private masters in bounded chunks; the bytes never enter an HTTP response. */
export function audioMasterVerified(product: AudioProduct, directory = resolve("reading-core/audio/masters")): boolean {
  if (!passesAudioReleaseGates(product)) return false;
  let descriptor: number | undefined;
  try {
    const path = resolve(directory, product.master.filename), info = statSync(path);
    if (info.size !== product.master.bytes || info.size > 512 * 1024 * 1024) return false;
    const key = `${path}:${info.dev}:${info.ino}:${info.size}:${info.mtimeMs}:${product.master.sha256}`;
    if (masterVerificationCache.get(path) === key) return true;
    descriptor = openSync(path, "r");
    const hash = createHash("sha256"), chunk = Buffer.alloc(128 * 1024);
    let read = 0;
    while ((read = readSync(descriptor, chunk, 0, chunk.length, null)) > 0) hash.update(chunk.subarray(0, read));
    const after = fstatSync(descriptor);
    if (after.dev !== info.dev || after.ino !== info.ino || after.size !== info.size || after.mtimeMs !== info.mtimeMs || hash.digest("hex") !== product.master.sha256) return false;
    masterVerificationCache.set(path, key);
    return true;
  } catch { return false; }
  finally { if (descriptor !== undefined) closeSync(descriptor); }
}
export function audioShopNavigation(locale: AudioLocale, products: readonly AudioProduct[] = releasedAudioProducts()): string {
  return products.some(passesAudioReleaseGates) ? `<a href="/shop/audiobooks?lang=${locale}">${esc(labels[locale].title)}</a>` : "";
}
export function renderAudioShop(locale: AudioLocale, products: readonly AudioProduct[], category?: AudioCategory, recordingLanguage?: AudioLocale): string {
  const c = labels[locale], legal = footerCopy[locale];
  const filtered = products.filter(product => passesAudioReleaseGates(product) && (!category || product.categories.includes(category)) && (!recordingLanguage || product.language === recordingLanguage));
  const cards = filtered.map(product => `<article class="shop-card"><p class="shop-tradition">${esc(languageNames[product.language])}</p><h2>${esc(product.title)}</h2><p>${esc(product.description[locale])}</p><dl><div><dt>${c.author}</dt><dd>${esc(product.author)}</dd></div><div><dt>${c.narrator}</dt><dd>${esc(product.narrator)}</dd></div><div><dt>${c.duration}</dt><dd>${Math.ceil(product.durationSeconds / 60)} ${c.minutes}</dd></div></dl><p>${new Intl.NumberFormat(locale, { style: "currency", currency: product.currency }).format(product.priceCents! / 100)}</p><p id="audio-label-${esc(product.id)}">${c.sample}</p><audio id="audio-${esc(product.id)}" controls preload="none" aria-labelledby="audio-label-${esc(product.id)}" aria-label="${esc(c.sample + ': ' + product.title)}"><source src="/shop/audiobooks/preview/${encodeURIComponent(product.id)}" type="audio/mpeg">${c.fallback}</audio><p class="shop-note">${esc(product.rights.attribution)}</p></article>`).join("");
  const nav = AUDIO_LOCALES.map(language => `<a href="/shop/audiobooks?lang=${language}" lang="${language}"${language === locale ? ' aria-current="page"' : ""}>${languageNames[language]}</a>`).join("");
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.title)} · Karma Life Design</title><meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/shop/assets/shop.css"></head><body data-shop-public="true"><header class="shop-header"><a class="shop-brand" href="/shop?lang=${locale}">Karma Life Design</a><nav aria-label="${c.language}">${nav}</nav></header><main><div class="shop-public-content"><section class="shop-personal"><a href="/shop?lang=${locale}">← ${c.back}</a><h1>${c.title}</h1><form action="/shop/audiobooks" method="get" class="shop-audio-filters"><input type="hidden" name="lang" value="${locale}"><label>${c.all}<select name="category"><option value="">${c.all}</option>${AUDIO_CATEGORIES.map(value => `<option value="${value}"${category === value ? " selected" : ""}>${value === "night" ? c.night : c.move}</option>`).join("")}</select></label><label>${c.languages}<select name="audioLang"><option value="">${c.allLanguages}</option>${AUDIO_LOCALES.map(value => `<option value="${value}"${recordingLanguage === value ? " selected" : ""}>${languageNames[value]}</option>`).join("")}</select></label><button class="shop-action" type="submit">${c.filter}</button></form><div class="shop-grid">${cards || `<p>${c.noMatch}</p>`}</div></section></div></main><footer><p>${esc(legal.notice)}</p><nav class="shop-footer-nav"><a href="/shop?lang=${locale}">${c.back}</a><a href="/privacy?lang=${locale}">${legal.privacy}</a><a href="/refunds?lang=${locale}">${legal.refunds}</a><a href="https://github.com/StarLordKarma/VedicKarmaDesign-Source" rel="noopener">${legal.source}</a></nav></footer></body></html>`;
}

/** Preview assets are distinct from the private full recording. No master download exists. */
export function audioPreviewBytes(product: AudioProduct, directory = resolve("reading-core/audio/samples")): Buffer | null {
  if (!passesAudioReleaseGates(product)) return null;
  try {
    const info = statSync(resolve(directory, product.sample.filename));
    if (info.size !== product.sample.bytes || info.size > 12 * 1024 * 1024) return null;
    const bytes = readFileSync(resolve(directory, product.sample.filename));
    if (createHash("sha256").update(bytes).digest("hex") !== product.sample.sha256) return null;
    if (!(bytes.subarray(0, 3).toString("ascii") === "ID3" || (bytes[0] === 255 && (bytes[1] & 224) === 224))) return null;
    return bytes;
  } catch { return null; }
}
export function registerAudioShop(app: Express): void {
  const notFound = (res: import("express").Response) => res.status(404).set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }).type("text").send("Not found");
  app.get("/shop/audiobooks", (req, res) => {
    const products = releasedAudioProducts();
    if (!products.length || process.env.DIGITAL_SHOP_ENABLED === "false") { notFound(res); return; }
    const locale = audioLocale(req.query.lang);
    const category = req.query.category || undefined, language = req.query.audioLang || undefined;
    if (!locale || (category && !AUDIO_CATEGORIES.includes(category as AudioCategory)) || (language && !AUDIO_LOCALES.includes(language as AudioLocale))) { res.status(400).send("Invalid filters"); return; }
    res.set({ "Content-Language": locale, "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Content-Security-Policy": "default-src 'none'; style-src 'self'; media-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" }).type("html").send(renderAudioShop(locale, products, category as AudioCategory, language as AudioLocale));
  });
  app.get("/shop/audiobooks/preview/:id", (req, res) => {
    const product = releasedAudioProducts().find(item => item.id === req.params.id);
    if (!product || process.env.DIGITAL_SHOP_ENABLED === "false") { notFound(res); return; }
    const bytes = audioPreviewBytes(product);
    if (!bytes) { notFound(res); return; }
    res.set({ "Content-Type": "audio/mpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", "Accept-Ranges": "bytes", "X-Robots-Tag": "noindex, nofollow" });
    if (!req.headers.range) { res.send(bytes); return; }
    const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    const start = match ? Number(match[1]) : NaN, end = match?.[2] ? Number(match[2]) : bytes.length - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= bytes.length || end >= bytes.length) { res.status(416).set("Content-Range", `bytes */${bytes.length}`).end(); return; }
    res.status(206).set("Content-Range", `bytes ${start}-${end}/${bytes.length}`).send(bytes.subarray(start, end + 1));
  });
}
