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

import { SHOP_TERMS_VERSION } from "../shared/shop-merchant";
import { shopLegalCopy } from "../shared/shop-legal-copy";
import { SHOP_LANGUAGES } from "../shared/shop-contract";

it("versions the changed contract and preserves the standard/conditional-early distinction in every published notice", () => {
  expect(SHOP_TERMS_VERSION).toBe("digital-2026-12-11");
  const requirements = {
    en: [
      /standard purchase/i,
      /does not itself remove/i,
      /Only where a specific offer/i,
      /all legal requirements/i,
      /durable medium/i,
      /non-delivery, defective or misdescribed/i,
      /no blanket exclusion/i,
      /Revoking download access is not a refund/i,
    ],
    ru: [
      /обычной покупке/i,
      /сам по себе не отменяет/i,
      /Только если конкретное предложение/i,
      /все требования закона/i,
      /долговременном носителе/i,
      /невыдаче, недостатках или несоответствии/i,
      /Общего запрета возвратов нет/i,
      /не является возвратом денег/i,
    ],
    de: [
      /regulären Kauf/i,
      /nicht allein/i,
      /Nur wenn ein konkretes Angebot/i,
      /sämtliche.*Voraussetzungen/i,
      /dauerhaften Datenträger/i,
      /Nichtbereitstellung, Mängeln/i,
      /nicht pauschal ausgeschlossen/i,
      /keine Rückzahlung/i,
    ],
    es: [
      /compra ordinaria/i,
      /no elimina por sí solo/i,
      /Solo cuando una oferta concreta/i,
      /todos los requisitos legales/i,
      /soporte duradero/i,
      /falta de entrega, defectos/i,
      /No hay una exclusión general/i,
      /no equivale a devolver el dinero/i,
    ],
  };
  for (const locale of SHOP_LANGUAGES) {
    const html = renderShopLegal("terms", locale);
    expect(html).toContain(SHOP_TERMS_VERSION);
    for (const requirement of requirements[locale])
      expect(html).toMatch(requirement);
    // The global terms do not invent one worldwide statutory withdrawal period.
    expect(shopLegalCopy[locale].terms.join(" ")).not.toMatch(/\b14\b/);
    expect(shopLegalCopy[locale].terms).toHaveLength(7);
  }
});

it("states the European residence restriction for new PDF purchases and limits residence processing without publishing extra personal contact fields", () => {
  const requirements = {
    en: {
      terms: [
        /New PDF purchases/i,
        /residing in European countries/i,
        /existing purchase/i,
      ],
      privacy: [
        /country of residence/i,
        /do not request GPS/i,
        /do not use the residence country for optional audience analytics/i,
      ],
    },
    ru: {
      terms: [
        /Новые покупки PDF/i,
        /проживающим в европейских странах/i,
        /уже совершённой покупке/i,
      ],
      privacy: [
        /Страна проживания/i,
        /не запрашиваем GPS/i,
        /не используем страну проживания в необязательной аналитике/i,
      ],
    },
    de: {
      terms: [
        /Neue PDF-Käufe/i,
        /Wohnsitz in europäischen Ländern/i,
        /bereits geschlossenen Kaufvertrag/i,
      ],
      privacy: [
        /Wohnsitzland erforderlich/i,
        /keine GPS-Position/i,
        /Wohnsitzland nicht für optionale Reichweitenanalysen/i,
      ],
    },
    es: {
      terms: [
        /nuevas compras de PDF/i,
        /residen en países europeos/i,
        /compra ya realizada/i,
      ],
      privacy: [
        /país de residencia/i,
        /No solicitamos la ubicación GPS/i,
        /ni utilizamos el país de residencia para la analítica opcional/i,
      ],
    },
  };
  expect(Object.keys(SHOP_MERCHANT).sort()).toEqual([
    "address",
    "email",
    "name",
  ]);
  expect(SHOP_MERCHANT.name).toBe("Vedic Guru");
  for (const locale of SHOP_LANGUAGES) {
    for (const kind of ["terms", "privacy"] as const) {
      const html = renderShopLegal(kind, locale);
      for (const requirement of requirements[locale][kind])
        expect(html).toMatch(requirement);
      // All authored paragraphs must reach the readable legal page, without locale fallback.
      for (const paragraph of shopLegalCopy[locale][kind])
        expect(html).toContain(paragraph);
      expect(html).not.toMatch(/<script|type="hidden"|type="checkbox"|tel:/i);
    }
  }
});
