import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { SITE } from "../reading-core/locales/site-copy.mjs";
import { renderPage } from "../reading-core/site.mjs";
import { interpretTarotV3 } from "../reading-core/engine/interpretation-v3.mjs";
import { GUIDE_PATHS, guideUi } from "../shared/reading-guides";
import { renderReadingGuide } from "./reading-guides";
import { buildCuratedNarrative } from "./report-narrative-curated";
import { calculateVedicSnapshot } from "./vedic-astrology-calculator";

const locales = ["en", "ru", "es", "de"] as const;
const unsupportedExpert = /specialists?|специалист|especialistas?|Fachleute|Spezialisten/i;
const exclusivePayment = /cryptocurrency-only|only cryptocurrency|только криптовалют|exclusivamente con criptomonedas|ausschließlich mit Kryptowährung/i;
const importantPeriods = /important periods|важными периодами|periodos importantes|wichtigen Abschnitten/i;

describe("public content quality regressions", () => {
  it.each(locales)("does not imply an unsubstantiated specialist service in %s", locale => {
    const document = new JSDOM(renderPage(locale)).window.document;
    expect(document.body.textContent).not.toMatch(unsupportedExpert);
    // Exported alternatives can reappear through another renderer; they must agree too.
    const responsibility = [SITE[locale].faq[3][1], SITE[locale].launch.answer, ...SITE[locale].launch.expert].join(" ");
    expect(responsibility).not.toMatch(unsupportedExpert);
    expect(SITE[locale].faq[3][1]).toContain("Karma Life Design");
    expect(document.querySelector('a[href*="VedicKarmaDesign-Source"]')).not.toBeNull();
  });

  it.each(locales)("sets conditional payment expectations in all %s guides", locale => {
    for (const path of GUIDE_PATHS) {
      const document = new JSDOM(renderReadingGuide(path, locale)).window.document;
      expect(document.querySelector(".note")?.textContent).toBe(guideUi[locale].note);
      expect(document.body.textContent).not.toMatch(exclusivePayment);
    }
    const availability = { en: /available payment methods/i, ru: /доступные способы оплаты/i, es: /métodos de pago disponibles/i, de: /verfügbaren Zahlungsmethoden/i };
    const conditions = { en: /refund conditions/i, ru: /условия возврата/i, es: /condiciones de reembolso/i, de: /Erstattungsbedingungen/i };
    expect(guideUi[locale].note).toMatch(availability[locale]);
    expect(guideUi[locale].note).toMatch(conditions[locale]);
  });

  it.each(locales)("describes monthly windows as planning rather than guaranteed significance in %s", locale => {
    const document = new JSDOM(renderPage(locale)).window.document;
    const monthly = document.querySelectorAll("#offers-western .offer")[2]?.textContent || "";
    expect(monthly).not.toMatch(importantPeriods);
    expect(monthly).toMatch({ en: /four planning windows/i, ru: /четыр[ёе]х интервалах для планирования/i, es: /cuatro intervalos de planificación/i, de: /vier Planungsabschnitten/i }[locale]);
  });

  it.each(locales)("adds a distinct, usable Sun exercise to the assembled %s Tarot sample", locale => {
    const result = interpretTarotV3(["the_star", "the_moon", "the_sun"], locale);
    const sun = result.sections.find((section: { title: string }) => section.title.includes(result.cards[2].name));
    expect(sun).toBeDefined();
    const paragraphs: string[] = sun.paragraphs;
    expect(paragraphs[0]).not.toBe(paragraphs[1]);
    expect(paragraphs[1]).toMatch(/\?/);
    expect(paragraphs[1]).toMatch({ en: /someone who was not involved/i, ru: /который в ней не участвовал/i, es: /no haya participado/i, de: /unbeteiligten Person/i }[locale]);
    expect(sun.body).not.toMatch(/A good result deserves recognition|Хороший результат заслуживает признания|Reconoce un buen resultado|Erkennen Sie ein gutes Ergebnis/i);
  });
});

describe("curated period context", () => {
  const facts = calculateVedicSnapshot({ localDate: "2000-01-01", localTime: "12:00", timeZoneOffsetMinutes: 60, latitude: 52.52, longitude: 13.405 });
  it.each(locales)("never says a supplied first period is absent or swaps in a different concept (%s)", locale => {
    for (const lord of ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"]) {
      const candidate = structuredClone(facts);
      candidate.vimshottari.periods[0].lord = lord;
      const period = buildCuratedNarrative(candidate, locale).sections[4].paragraphs.join(" ");
      expect(period).not.toMatch(/No stored period covers|Ни один сохранённый период|Ningún periodo guardado|Keine gespeicherte Periode/i);
      expect(period).not.toMatch(/Rahu and Ketu are lunar nodes|Раху и Кету — лунные узлы|Rahu y Ketu son nodos lunares|Rahu und Ketu sind Mondknoten/i);
    }
  });
});
