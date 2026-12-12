import { SHOP_CALENDAR_PRODUCTS } from "./shop-calendar-products";
import {
  SHOP_COUNTRY_CODES,
  validShopMarketPolicy,
  type ShopMarketPolicy,
} from "./shop-market-policy";
import { z } from "zod";
export const SHOP_LANGUAGES = ["en", "ru", "es", "de"] as const;
export type ShopLanguage = (typeof SHOP_LANGUAGES)[number];
export const SHOP_FORMATS = [
  "audio",
  "pdf",
  "ebook",
  "journal",
  "calendar",
  "bundle",
] as const;
export const SHOP_RELEASE_GATES = [
  "content",
  "rights",
  "translation",
  "files",
  "legal",
  "payments",
  "publication",
] as const;
export type ShopAsset = Readonly<{
  id: string;
  storageKey: string;
  sha256: string;
  bytes: number;
  mime: "audio/mpeg" | "application/pdf" | "application/epub+zip";
  filename: string;
}>;
export type ShopOffer = Readonly<{
  sellerName: string;
  sellerContact: string;
  termsUrl: string;
  privacyUrl: string;
  conditions: Readonly<Record<ShopLanguage, string>>;
  downloadHours: number;
  immediateDeliveryEligible: boolean;
  consentProfile: "standard" | "early-digital-content";
  marketPolicy?: ShopMarketPolicy;
}>;
export type ReleasedShopProduct = Readonly<{
  sku: string;
  edition: string;
  format: (typeof SHOP_FORMATS)[number];
  contentLocale: ShopLanguage;
  priceCents: number;
  currency: "USD";
  copy: Readonly<
    Record<ShopLanguage, Readonly<{ title: string; description: string }>>
  >;
  assets: readonly ShopAsset[];
  termsVersion: string;
  privacyVersion: string;
  legal: ShopOffer;
  gates: Readonly<
    Record<
      (typeof SHOP_RELEASE_GATES)[number],
      "pending" | "approved" | "rejected"
    >
  >;
}>;
/** Only release-reviewed products; free guides retain their existing route. */
export const SHOP_PAID_PRODUCTS: readonly ReleasedShopProduct[] = SHOP_CALENDAR_PRODUCTS;
export const shopLanguage = (value: unknown): ShopLanguage | null =>
  value === undefined
    ? "en"
    : typeof value === "string" &&
        SHOP_LANGUAGES.includes(value as ShopLanguage)
      ? (value as ShopLanguage)
      : null;
const slug = /^[a-z0-9][a-z0-9-]{0,95}$/;
export function validShopAsset(asset: ShopAsset): boolean {
  return (
    !!asset &&
    [
      asset.id,
      asset.storageKey,
      asset.sha256,
      asset.mime,
      asset.filename,
    ].every(value => typeof value === "string") &&
    slug.test(asset.id) &&
    /^[a-f0-9]{64}$/.test(asset.sha256) &&
    Number.isSafeInteger(asset.bytes) &&
    asset.bytes > 0 &&
    asset.bytes <= 512 * 1024 * 1024 &&
    ["audio/mpeg", "application/pdf", "application/epub+zip"].includes(
      asset.mime
    ) &&
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,110}$/.test(asset.filename) &&
    !asset.filename.includes("..") &&
    asset.storageKey === `shop-assets/${asset.sha256}/${asset.filename}` &&
    {
      "audio/mpeg": /\.mp3$/i,
      "application/pdf": /\.pdf$/i,
      "application/epub+zip": /\.epub$/i,
    }[asset.mime].test(asset.filename)
  );
}
export function isReleasedShopProduct(product: ReleasedShopProduct): boolean {
  const legal = product?.legal;
  if (
    !legal ||
    typeof legal.sellerName !== "string" ||
    !legal.sellerName.trim() ||
    typeof legal.sellerContact !== "string" ||
    !legal.sellerContact.trim() ||
    legal.immediateDeliveryEligible !== true ||
    !Number.isSafeInteger(legal.downloadHours) ||
    legal.downloadHours < 1 ||
    legal.downloadHours > 87600 ||
    !["standard", "early-digital-content"].includes(legal.consentProfile) ||
    (legal.marketPolicy !== undefined &&
      !validShopMarketPolicy(legal.marketPolicy)) ||
    ![legal.termsUrl, legal.privacyUrl].every(
      url =>
        typeof url === "string" &&
        /^\/[A-Za-z0-9][A-Za-z0-9/_-]*(?:\?lang=(?:en|ru|es|de))?$/.test(url)
    ) ||
    !SHOP_LANGUAGES.every(
      locale =>
        typeof legal.conditions?.[locale] === "string" &&
        !!legal.conditions[locale].trim()
    )
  )
    return false;
  return (
    !!product &&
    slug.test(product.sku) &&
    /^[A-Za-z0-9._-]{1,40}$/.test(product.edition) &&
    SHOP_FORMATS.includes(product.format) &&
    SHOP_LANGUAGES.includes(product.contentLocale) &&
    product.currency === "USD" &&
    Number.isSafeInteger(product.priceCents) &&
    product.priceCents > 0 &&
    product.priceCents <= 100_000_000 &&
    (product.format !== "audio" ||
      (product.priceCents >= 200 && product.priceCents <= 500)) &&
    Array.isArray(product.assets) &&
    product.assets.length > 0 &&
    product.assets.length <= 50 &&
    product.assets.every(validShopAsset) &&
    new Set(product.assets.map(asset => asset.id)).size ===
      product.assets.length &&
    new Set(product.assets.map(asset => asset.sha256)).size ===
      product.assets.length &&
    (product.format === "bundle"
      ? product.assets.length >= 2
      : product.assets.every(asset =>
          product.format === "audio"
            ? asset.mime === "audio/mpeg"
            : product.format === "ebook"
              ? ["application/pdf", "application/epub+zip"].includes(asset.mime)
              : asset.mime === "application/pdf"
        )) &&
    !!product.copy &&
    SHOP_LANGUAGES.every(
      locale =>
        typeof product.copy[locale]?.title === "string" &&
        !!product.copy[locale].title.trim() &&
        typeof product.copy[locale]?.description === "string" &&
        !!product.copy[locale].description.trim()
    ) &&
    /^[A-Za-z0-9._-]{1,80}$/.test(product.termsVersion) &&
    /^[A-Za-z0-9._-]{1,80}$/.test(product.privacyVersion) &&
    SHOP_RELEASE_GATES.every(gate => product.gates?.[gate] === "approved")
  );
}
export const shopCreateSchema = z
  .object({
    requestKey: z.string().uuid(),
    sku: z.string().regex(slug),
    edition: z.string().max(40),
    locale: z.enum(SHOP_LANGUAGES),
    buyerEmail: z.string().trim().email().max(320),
    buyerCountry: z
      .string()
      .length(2)
      .refine(value => SHOP_COUNTRY_CODES.includes(value))
      .optional(),
    expectedPriceCents: z.number().int().positive().max(100_000_000),
    method: z.enum(["crypto", "card", "apple_pay", "google_pay"]),
    consents: z
      .object({
        termsVersion: z.string().max(80),
        privacyVersion: z.string().max(80),
        termsAccepted: z.literal(true),
        privacyAccepted: z.literal(true),
        cardViaCryptoAccepted: z.boolean().default(false),
        marketDeclaration: z.boolean().optional(),
        immediateDelivery: z.boolean().default(false),
        withdrawalAcknowledged: z.boolean().default(false),
      })
      .strict(),
  })
  .strict();
export type ShopCreateInput = z.infer<typeof shopCreateSchema>;
export type ShopState =
  | "preparing"
  | "waiting"
  | "paid"
  | "manual_review"
  | "failed"
  | "expired"
  | "revoked"
  | "refunded";
