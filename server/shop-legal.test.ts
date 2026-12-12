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
import { shopDisclaimerCopy } from "../shared/shop-disclaimer";
import { shopCheckoutCopy } from "../shared/shop-copy";

it("versions the changed contract and preserves the standard/conditional-early distinction in every published notice", () => {
  expect(SHOP_TERMS_VERSION).toBe("digital-2026-12-12-no-country");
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
  }
});

it("removes current country restrictions and data demands while retaining the approved notice and mandatory rights in all four languages", () => {
  const forbidden =
    /European countries|country of residence|current location|GPS|европейских странах|Страна проживания|местоположение|Wohnsitz|europäischen Ländern|GPS-Position|país de residencia|países europeos|ubicación/i;
  expect(Object.keys(SHOP_MERCHANT).sort()).toEqual([
    "address",
    "email",
    "name",
  ]);
  expect(SHOP_MERCHANT.name).toBe("Vedic Guru");
  for (const locale of SHOP_LANGUAGES) {
    expect(shopLegalCopy[locale].terms.slice(0, 2)).toEqual([
      shopDisclaimerCopy[locale].purpose,
      shopDisclaimerCopy[locale].rights,
    ]);
    expect(shopCheckoutCopy[locale].marketCountry).toBeTruthy(); // historical private receipts still have their label
    for (const kind of ["terms", "privacy"] as const) {
      const html = renderShopLegal(kind, locale);
      expect(html).not.toMatch(forbidden);
      for (const paragraph of shopLegalCopy[locale][kind])
        expect(html).toContain(paragraph);
      expect(html).not.toMatch(/<script|type="hidden"|type="checkbox"|tel:/i);
    }
  }
});
