export const AUDIO_LOCALES = ["en", "ru", "es", "de"] as const;
export type AudioLocale = typeof AUDIO_LOCALES[number];
export const AUDIO_CATEGORIES = ["night", "on-the-move"] as const;
export type AudioCategory = typeof AUDIO_CATEGORIES[number];
export const AUDIO_GATES = ["workRights", "recordingRights", "humanNarration", "audioQuality", "metadata", "consent", "payments", "fulfillment", "publication"] as const;
export type AudioGate = typeof AUDIO_GATES[number];
export type AudioFile = Readonly<{ filename: string; sha256: string; bytes: number }>;
export type AudioProduct = Readonly<{
  id: string;
  status: "draft" | "released";
  language: AudioLocale;
  categories: readonly AudioCategory[];
  title: string;
  author: string;
  narrator: string;
  description: Readonly<Record<AudioLocale, string>>;
  durationSeconds: number;
  priceCents?: number;
  currency: "USD";
  // Both the literary work and this particular human recording need evidence.
  rights: Readonly<{ workEvidenceUrl: string; recordingEvidenceUrl: string; license: string; attribution: string; approvedSalesTerritories: readonly string[] }>;
  sample: AudioFile;
  master: AudioFile;
  gates: Readonly<Record<AudioGate, "pending" | "approved" | "rejected">>;
}>;

/** No recorded works have completed the release gates. Never fill this with sample products. */
export const AUDIO_PRODUCTS: readonly AudioProduct[] = [];
export const audioCheckoutAvailable = (): false => false;
const fileIsNamed = (file: AudioFile | undefined) => !!file && /^[a-z0-9][a-z0-9._-]{0,150}\.mp3$/.test(file.filename) && !file.filename.includes("..") && /^[a-f0-9]{64}$/.test(file.sha256) && Number.isSafeInteger(file.bytes) && file.bytes > 0;
const evidenceUrl = (value: string) => { try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; } };

/** Necessary metadata checks; asset integrity and enabled checkout are separate mandatory gates. */
export function passesAudioReleaseGates(product: AudioProduct): boolean {
  if (!product || !product.rights || !product.description || !Array.isArray(product.categories) || !Array.isArray(product.rights.approvedSalesTerritories)) return false;
  return product.status === "released" && /^[a-z0-9][a-z0-9-]{0,80}$/.test(product.id) &&
    AUDIO_LOCALES.includes(product.language) && product.categories.length > 0 && product.categories.every(category => AUDIO_CATEGORIES.includes(category)) &&
    [product.title, product.author, product.narrator, product.rights.license, product.rights.attribution].every(value => typeof value === "string" && value.trim().length > 0) &&
    AUDIO_LOCALES.every(locale => typeof product.description[locale] === "string" && product.description[locale].trim().length > 0) &&
    Number.isSafeInteger(product.priceCents) && product.priceCents! >= 200 && product.priceCents! <= 500 && product.currency === "USD" &&
    Number.isSafeInteger(product.durationSeconds) && product.durationSeconds > 0 &&
    fileIsNamed(product.sample) && fileIsNamed(product.master) && product.sample.filename !== product.master.filename && product.sample.bytes < product.master.bytes &&
    evidenceUrl(product.rights.workEvidenceUrl) && evidenceUrl(product.rights.recordingEvidenceUrl) && product.rights.approvedSalesTerritories.length > 0 &&
    AUDIO_GATES.every(gate => product.gates?.[gate] === "approved");
}
export function audioLocale(value: unknown): AudioLocale | null {
  if (value === undefined) return "en";
  return typeof value === "string" && AUDIO_LOCALES.includes(value as AudioLocale) ? value as AudioLocale : null;
}
