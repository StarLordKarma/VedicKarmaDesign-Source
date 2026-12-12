import type { ShopLanguage } from "./shop-contract";

/** Owner-approved scope notice; does not exclude mandatory consumer remedies. */
export const shopDisclaimerCopy: Record<
  ShopLanguage,
  { purpose: string; rights: string }
> = {
  ru: {
    purpose:
      "Материалы предназначены для самостоятельного изучения и размышления. Они не являются медицинской, психологической, юридической или финансовой консультацией. Результаты не гарантируются; решения вы принимаете самостоятельно.",
    rights:
      "Это предупреждение не ограничивает обязательные права покупателя при непредоставлении материала, недостатках или несоответствии описанию, а также право на отказ от договора в применимых случаях.",
  },
  en: {
    purpose:
      "These materials are intended for independent study and reflection. They do not constitute medical, psychological, legal or financial advice. Results are not guaranteed; you make your own decisions.",
    rights:
      "This notice does not limit mandatory consumer rights relating to non-delivery, defects or content that differs from its description, or any applicable right of withdrawal.",
  },
  de: {
    purpose:
      "Diese Materialien dienen dem Selbststudium und der Reflexion. Sie stellen keine medizinische, psychologische, rechtliche oder finanzielle Beratung dar. Ergebnisse werden nicht garantiert; Sie treffen Ihre Entscheidungen selbst.",
    rights:
      "Dieser Hinweis schränkt zwingende Verbraucherrechte bei Nichtbereitstellung, Mängeln oder Abweichungen von der Beschreibung sowie ein gegebenenfalls bestehendes Widerrufsrecht nicht ein.",
  },
  es: {
    purpose:
      "Estos materiales están destinados al estudio autónomo y la reflexión. No constituyen asesoramiento médico, psicológico, jurídico ni financiero. No se garantizan resultados; tú tomas tus propias decisiones.",
    rights:
      "Este aviso no limita los derechos imperativos del consumidor por falta de entrega, defectos o contenido distinto de lo descrito, ni el derecho de desistimiento que resulte aplicable.",
  },
};
