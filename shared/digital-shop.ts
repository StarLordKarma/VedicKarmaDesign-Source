export const SHOP_LOCALES = ["en", "es", "de", "ru"] as const;
export type ShopLocale = (typeof SHOP_LOCALES)[number];
export const SHOP_GATES = ["content", "license", "disclaimer", "translation", "payments", "fulfillment", "publication"] as const;
export type ShopGate = (typeof SHOP_GATES)[number];
export type GateReview = "pending" | "approved" | "rejected";
export const SHOP_TRADITIONS = ["western-tropical", "vedic-lahiri", "reflective-journal"] as const;
export type ShopTradition = (typeof SHOP_TRADITIONS)[number];
export type ProductCopy = Readonly<{ title: string; description: string; contents: readonly string[] }>;
export type DigitalProduct = Readonly<{
  id: string;
  tradition: ShopTradition;
  houseMethod: "whole-sign" | "declared-per-example" | "not-applicable";
  status: "draft" | "published";
  format: "PDF" | "PDF bundle";
  priceKind: "free" | "paid";
  copy: Readonly<Record<ShopLocale, ProductCopy>>;
  gates: Readonly<Record<ShopLocale, Readonly<Record<ShopGate, GateReview>>>>;
}>;

const russianProductCopy: Readonly<Record<string, ProductCopy>> = {
  "vedic-birth-chart-guide": { title: "Первое знакомство с ведической натальной картой", description: "Бесплатный гид по понятиям карты джйотиш находится в разработке. Он предложит вопросы для внимательного осмысления личного опыта.", contents: ["Как читать условные обозначения карты", "Знаки, дома и грахи: разные роли", "Вопросы для дальнейшего изучения"] },
  "jyotish-starter-guide": { title: "Введение в джйотиш", description: "Введение в ведическую астрологию как символическую традицию: основные термины и разобранные учебные примеры.", contents: ["Сидерический зодиак и выбранный способ расчёта", "Условные обозначения натальной карты", "Упражнения для размышления и словарь"] },
  "vedic-twelve-houses": { title: "12 домов в ведической астрологии", description: "Рабочая тетрадь для изучения двенадцати домов через традиционные темы, повседневные примеры и открытые вопросы.", contents: ["Двенадцать листов для изучения домов", "Как темы зависят от карты в целом", "Место для наблюдений и контрпримеров"] },
  "twenty-seven-nakshatras": { title: "27 накшатр", description: "Учебный материал о 27 лунных стоянках джйотиш с указанием источников и различий между традициями.", contents: ["Справочный лист для каждой накшатры", "Примечания к транслитерации и терминам", "Вопросы для размышления без жёстких характеристик личности"] },
  "grahas": { title: "Грахи: рабочая тетрадь", description: "Введение в девять грах традиции джйотиш с разграничением физических небесных тел и лунных узлов.", contents: ["Девять листов для изучения грах", "Традиционная символика в контексте", "Упражнения для сопоставления трактовок с опытом"] },
  "lunar-reflection-journal": { title: "Лунный дневник наблюдений", description: "Недатированный дневник для наблюдения за привычками и выбора небольших намерений находится в разработке. Он не утверждает, что Луна определяет личные результаты.", contents: ["Недатированные страницы наблюдений", "Вопросы для выбора и пересмотра намерений", "Заметки о наблюдении, интерпретации и неопределённости"] },
  "jyotish-study-bundle": { title: "Учебный комплект по джйотиш", description: "Планируемый комплект гидов и рабочих тетрадей. Окончательный состав будет указан после проверки каждого включённого материала.", contents: ["Планируемый комплект гидов и тетрадей", "Предлагаемая последовательность изучения", "Окончательный состав и редакции ещё проверяются"] },
  "western-birth-chart-guide": { title: "Первое знакомство с западной натальной картой", description: "Бесплатный гид по условным обозначениям западной натальной карты с тропическим зодиаком находится в разработке. Он дополнит существующий бесплатный мини-разбор, не заменяя его.", contents: ["Солнце, Луна и Асцендент", "Тропический зодиак", "Границы краткой интерпретации"] },
  "western-starter-guide": { title: "Введение в западную астрологию", description: "Введение в современную западную астрологию с тропическим зодиаком и чётким разграничением знаков, домов и аспектов.", contents: ["Тропический зодиак и устройство карты", "Планеты, дома и аспекты", "Разобранные учебные примеры и вопросы для размышления"] },
  "western-twelve-houses": { title: "12 домов в западной астрологии", description: "Рабочая тетрадь о темах домов в современной западной астрологии находится в разработке. Каждый пример будет указывать свою систему домов: разные системы не считаются взаимозаменяемыми.", contents: ["Двенадцать листов для изучения домов", "Выбранная система домов в каждом примере", "Наблюдения, контекст и контрпримеры"] },
  "western-planets": { title: "Планеты в западной астрологии", description: "Рабочая тетрадь о планетной символике современной западной астрологии с разграничением астрономических тел и символической интерпретации.", contents: ["Солнце и Луна как астрологические светила", "Листы для изучения планет, включая внешние", "Вопросы для сопоставления символики с опытом"] },
  "western-study-bundle": { title: "Учебный комплект по западной астрологии", description: "Планируемый комплект гидов и рабочих тетрадей по западной астрологии с тропическим зодиаком. Окончательные редакции и состав будут указаны после проверки.", contents: ["Гиды по западной астрологии", "Предлагаемая последовательность изучения", "Окончательный состав и редакции ещё проверяются"] },
};
const russianCopyFor = (id: string): ProductCopy => {
  const copy = russianProductCopy[id];
  if (!copy) throw new Error(`Missing Russian editorial copy: ${id}`);
  return copy;
};

const germanProductCopy: Readonly<Record<string, ProductCopy>> = {
  "vedic-birth-chart-guide": { title: "Ein erster Blick auf Ihr vedisches Geburtshoroskop", description: "Ein kostenloser Leitfaden zu den Begriffen einer Jyotish-Karte ist in Vorbereitung. Er enthält Fragen für eine sorgfältige persönliche Reflexion.", contents: ["Die Legende der Horoskopkarte lesen", "Zeichen, Häuser und Grahas: unterschiedliche Aufgaben", "Fragen für das weitere Studium"] },
  "jyotish-starter-guide": { title: "Einstieg in Jyotish", description: "Eine Einführung in die vedische Astrologie als symbolische Tradition, mit klaren Begriffen und erläuterten Lernbeispielen.", contents: ["Der siderische Tierkreis und die gewählte Berechnungskonvention", "Ein Leitfaden zu den Symbolen der Horoskopkarte", "Reflexionsübungen und ein Glossar"] },
  "vedic-twelve-houses": { title: "Die 12 Häuser in der vedischen Astrologie", description: "Ein Arbeitsheft zu den zwölf Häusern mit traditionellen Themen, Alltagsbeispielen und offenen Fragen.", contents: ["Zwölf Arbeitsblätter zu den Häusern", "Wie die Themen vom gesamten Horoskop abhängen", "Raum für Beobachtungen und Gegenbeispiele"] },
  "twenty-seven-nakshatras": { title: "Die 27 Nakshatras", description: "Ein Studienbegleiter zu den 27 Mondhäusern des Jyotish, mit Quellenhinweisen und Unterschieden zwischen den Traditionen.", contents: ["Ein Übersichtsblatt zu jedem Nakshatra", "Hinweise zu Umschrift und Begriffen", "Reflexionsfragen ohne feste Persönlichkeitsetiketten"] },
  "grahas": { title: "Grahas: ein Arbeitsheft", description: "Eine Einführung in die neun Grahas der Jyotish-Tradition, die zwischen Himmelskörpern und Mondknoten unterscheidet.", contents: ["Neun Arbeitsblätter zu den Grahas", "Traditionelle Symbolik in ihrem Zusammenhang", "Übungen zum Vergleich von Deutungen mit eigenen Erfahrungen"] },
  "lunar-reflection-journal": { title: "Reflexionstagebuch zum Mond", description: "Ein undatiertes Tagebuch zum Beobachten von Gewohnheiten und Formulieren kleiner Vorhaben ist in Vorbereitung. Es behauptet nicht, dass der Mond persönliche Ergebnisse verursacht.", contents: ["Undatierte Beobachtungsseiten", "Fragen zum Formulieren und Überprüfen von Vorhaben", "Notizen zu Beobachtung, Deutung und Unsicherheit"] },
  "jyotish-study-bundle": { title: "Jyotish-Lernsammlung", description: "Eine geplante Sammlung von Leitfäden und Arbeitsheften. Der endgültige Inhalt wird erst nach der Prüfung aller enthaltenen Materialien angegeben.", contents: ["Geplante Sammlung von Leitfäden und Arbeitsheften", "Ein Vorschlag für die Reihenfolge des Studiums", "Endgültige Inhalte und Ausgaben werden noch geprüft"] },
  "western-birth-chart-guide": { title: "Ihr erstes westliches Geburtshoroskop", description: "Ein kostenloser Leitfaden zur Legende einer westlichen Horoskopkarte mit tropischem Tierkreis ist in Vorbereitung. Er ergänzt die bestehende kostenlose Kurzdeutung und ersetzt sie nicht.", contents: ["Sonne, Mond und Aszendent", "Der tropische Tierkreis", "Die Grenzen einer kurzen Deutung"] },
  "western-starter-guide": { title: "Einstieg in die westliche Astrologie", description: "Eine Einführung in die moderne westliche Astrologie mit tropischem Tierkreis. Sie unterscheidet klar zwischen Zeichen, Häusern und Aspekten.", contents: ["Der tropische Tierkreis und die Orientierung auf der Horoskopkarte", "Planeten, Häuser und Aspekte", "Erläuterte Lernbeispiele und Reflexionsfragen"] },
  "western-twelve-houses": { title: "Die 12 Häuser in der westlichen Astrologie", description: "Ein Arbeitsheft zu den Häuserthemen der modernen westlichen Astrologie ist in Vorbereitung. Jedes Beispiel wird sein Häusersystem benennen, ohne unterschiedliche Systeme gleichzusetzen.", contents: ["Zwölf Arbeitsblätter zu den Häusern", "Das gewählte Häusersystem in jedem Beispiel", "Beobachtungen, Zusammenhänge und Gegenbeispiele"] },
  "western-planets": { title: "Die Planeten in der westlichen Astrologie", description: "Ein Arbeitsheft zur Planetensymbolik der modernen westlichen Astrologie. Es unterscheidet zwischen astronomischen Körpern und symbolischer Deutung.", contents: ["Sonne und Mond als astrologische Lichter", "Arbeitsblätter zu den Planeten, einschließlich der äußeren Planeten", "Fragen zum Vergleich von Symbolik und Erfahrung"] },
  "western-study-bundle": { title: "Lernsammlung zur westlichen Astrologie", description: "Eine geplante Sammlung von Leitfäden und Arbeitsheften zur westlichen Astrologie mit tropischem Tierkreis. Die endgültigen Ausgaben und Inhalte werden nach der Prüfung angegeben.", contents: ["Leitfäden zur westlichen Astrologie", "Ein Vorschlag für die Reihenfolge des Studiums", "Endgültige Inhalte und Ausgaben werden noch geprüft"] },
};
const germanCopyFor = (id: string): ProductCopy => {
  const copy = germanProductCopy[id];
  if (!copy) throw new Error(`Missing German editorial copy: ${id}`);
  return copy;
};
const pendingGates = () => Object.fromEntries(SHOP_GATES.map(gate => [gate, "pending"])) as Record<ShopGate, GateReview>;
const draft = (id: string, format: DigitalProduct["format"], priceKind: DigitalProduct["priceKind"], en: ProductCopy, es: ProductCopy, tradition: ShopTradition = "vedic-lahiri"): DigitalProduct => ({
  id, tradition, houseMethod: tradition === "vedic-lahiri" ? "whole-sign" : tradition === "western-tropical" ? "declared-per-example" : "not-applicable", status: "draft", format, priceKind, copy: { en, es, de: germanCopyFor(id), ru: russianCopyFor(id) }, gates: { en: pendingGates(), es: pendingGates(), de: pendingGates(), ru: pendingGates() },
});

/** Editorial proposals only. No files, prices or provider URLs are registered. */
export const DIGITAL_PRODUCTS: readonly DigitalProduct[] = [
  draft("vedic-birth-chart-guide", "PDF", "free",
    { title: "A First Look at Your Birth Chart", description: "A planned free guide to the vocabulary of a Jyotish chart, with prompts for careful personal reflection.", contents: ["How to read the chart key", "Signs, houses and grahas: different roles", "Questions to take to further study"] },
    { title: "Una primera mirada a tu carta natal", description: "Una guía gratuita en preparación sobre el vocabulario de una carta de Jyotish, con preguntas para la reflexión personal.", contents: ["Cómo leer la leyenda de la carta", "Signos, casas y grahas: funciones diferentes", "Preguntas para seguir estudiando"] }),
  draft("jyotish-starter-guide", "PDF", "paid",
    { title: "Jyotish Starter Guide", description: "An introduction to Vedic astrology as a symbolic tradition, with clear terminology and worked learning examples.", contents: ["The sidereal zodiac and the chosen calculation convention", "A guide to chart symbols", "Reflection exercises and a glossary"] },
    { title: "Guía inicial de Jyotish", description: "Una introducción a la astrología védica como tradición simbólica, con términos claros y ejemplos de aprendizaje.", contents: ["El zodiaco sideral y la convención de cálculo elegida", "Una guía de los símbolos de la carta", "Ejercicios de reflexión y un glosario"] }),
  draft("vedic-twelve-houses", "PDF", "paid",
    { title: "The 12 Houses in Vedic Astrology", description: "A workbook exploring the twelve houses through traditional themes, everyday examples and open questions.", contents: ["Twelve house study sheets", "How themes depend on the whole chart", "Space for observations and counterexamples"] },
    { title: "Las 12 casas en la astrología védica", description: "Un cuaderno para explorar las doce casas mediante temas tradicionales, ejemplos cotidianos y preguntas abiertas.", contents: ["Doce fichas de estudio", "Cómo dependen los temas del conjunto de la carta", "Espacio para observaciones y contraejemplos"] }),
  draft("twenty-seven-nakshatras", "PDF", "paid",
    { title: "The 27 Nakshatras", description: "A study companion to the 27 lunar mansions used in Jyotish, with source notes and distinctions between traditions.", contents: ["A reference sheet for each nakshatra", "Transliteration and terminology notes", "Reflective questions without fixed personality labels"] },
    { title: "Los 27 nakshatras", description: "Una guía de estudio de las 27 mansiones lunares de Jyotish, con fuentes y diferencias entre tradiciones.", contents: ["Una ficha de referencia por nakshatra", "Notas de transliteración y terminología", "Preguntas de reflexión sin etiquetas fijas de personalidad"] }),
  draft("grahas", "PDF", "paid",
    { title: "Grahas: A Study Workbook", description: "An introduction to the nine grahas in the Jyotish tradition, including the distinction between physical bodies and lunar nodes.", contents: ["Nine graha study sheets", "Traditional symbolism in context", "Exercises for comparing interpretations with experience"] },
    { title: "Grahas: cuaderno de estudio", description: "Una introducción a los nueve grahas de Jyotish, con la distinción entre cuerpos físicos y nodos lunares.", contents: ["Nueve fichas de estudio", "Simbolismo tradicional en contexto", "Ejercicios para contrastar interpretaciones con la experiencia"] }),
  draft("lunar-reflection-journal", "PDF", "paid",
    { title: "Lunar Reflection Journal", description: "A planned undated journal for observing habits and setting small intentions. It makes no claim that the Moon causes personal outcomes.", contents: ["Undated observation pages", "Intention and review prompts", "Notes on observation, interpretation and uncertainty"] },
    { title: "Diario de reflexión lunar", description: "Un diario sin fechas para observar hábitos y fijar pequeñas intenciones. No afirma que la Luna cause resultados personales.", contents: ["Páginas de observación sin fechas", "Preguntas para definir y revisar intenciones", "Notas sobre observación, interpretación e incertidumbre"] }, "reflective-journal"),
  draft("jyotish-study-bundle", "PDF bundle", "paid",
    { title: "Jyotish Study Bundle", description: "A proposed collection of the study guides and workbook. The final contents will be listed only after each included product is reviewed.", contents: ["Planned guide and workbook collection", "A suggested study sequence", "Final contents and editions still under review"] },
    { title: "Colección de estudio de Jyotish", description: "Una colección propuesta de guías y cuadernos. El contenido definitivo se indicará cuando cada producto incluido haya sido revisado.", contents: ["Colección prevista de guías y cuadernos", "Un orden de estudio sugerido", "Contenido y ediciones definitivos pendientes de revisión"] }),
  draft("western-birth-chart-guide", "PDF", "free",
    { title: "Your First Western Birth Chart", description: "A planned free guide to reading the key to a Western tropical birth chart. A companion to, rather than a replacement for, the existing free mini reading.", contents: ["Sun, Moon and Ascendant", "The tropical zodiac", "Where a short interpretation has limits"] },
    { title: "Tu primera carta natal occidental", description: "Una guía gratuita en preparación para leer la leyenda de una carta natal occidental tropical. Acompaña a la mini lectura gratuita existente, sin sustituirla.", contents: ["Sol, Luna y Ascendente", "El zodiaco tropical", "Los límites de una interpretación breve"] }, "western-tropical"),
  draft("western-starter-guide", "PDF", "paid",
    { title: "Western Astrology Starter Guide", description: "An introduction to modern Western astrology using the tropical zodiac, with clear distinctions between signs, houses and aspects.", contents: ["The tropical zodiac and chart orientation", "Planets, houses and aspects", "Worked learning examples and reflection prompts"] },
    { title: "Guía inicial de astrología occidental", description: "Una introducción a la astrología occidental moderna con el zodiaco tropical y distinciones claras entre signos, casas y aspectos.", contents: ["El zodiaco tropical y la orientación de la carta", "Planetas, casas y aspectos", "Ejemplos de aprendizaje y preguntas de reflexión"] }, "western-tropical"),
  draft("western-twelve-houses", "PDF", "paid",
    { title: "The 12 Houses in Western Astrology", description: "A planned workbook on house themes in modern Western astrology. Examples will identify their house system rather than treating different systems as interchangeable.", contents: ["Twelve house study sheets", "The chosen house system in each example", "Observations, context and counterexamples"] },
    { title: "Las 12 casas en la astrología occidental", description: "Un cuaderno sobre los temas de las casas en la astrología occidental moderna. Los ejemplos identificarán su sistema de casas, sin tratar los distintos sistemas como intercambiables.", contents: ["Doce fichas de estudio", "El sistema de casas elegido en cada ejemplo", "Observaciones, contexto y contraejemplos"] }, "western-tropical"),
  draft("western-planets", "PDF", "paid",
    { title: "Planets in Western Astrology", description: "A workbook on planetary symbolism in modern Western astrology, including the distinction between astronomical bodies and symbolic interpretation.", contents: ["Sun and Moon as astrological luminaries", "Planetary study sheets, including outer planets", "Questions to compare symbolism with experience"] },
    { title: "Los planetas en la astrología occidental", description: "Un cuaderno sobre el simbolismo planetario en la astrología occidental moderna, distinguiendo los cuerpos astronómicos de la interpretación simbólica.", contents: ["Sol y Luna como luminarias astrológicas", "Fichas de estudio, incluidos los planetas exteriores", "Preguntas para contrastar el simbolismo con la experiencia"] }, "western-tropical"),
  draft("western-study-bundle", "PDF bundle", "paid",
    { title: "Western Astrology Study Bundle", description: "A proposed collection of Western tropical astrology guides and workbooks. It will list its final editions and contents after review.", contents: ["Western astrology study guides", "A suggested study sequence", "Final contents and editions still under review"] },
    { title: "Colección de estudio de astrología occidental", description: "Una colección propuesta de guías y cuadernos de astrología occidental tropical. Las ediciones y el contenido definitivos se indicarán tras su revisión.", contents: ["Guías de astrología occidental", "Un orden de estudio sugerido", "Contenido y ediciones definitivos pendientes de revisión"] }, "western-tropical"),
];

/** This is a review predicate, never authority to create an order or release a file. */
export function passesEditorialGates(product: DigitalProduct, locale: ShopLocale): boolean {
  return product.status === "published" && SHOP_GATES.every(gate => product.gates?.[locale]?.[gate] === "approved");
}

// Checkout is deliberately absent in this preview release, including if gates are edited.
export function shopCheckoutAvailable(): false { return false; }
export function purchasableShopProducts(): readonly DigitalProduct[] { return []; }
export function shopLocale(value: unknown): ShopLocale | null {
  if (value === undefined) return "en";
  return typeof value === "string" && SHOP_LOCALES.includes(value as ShopLocale) ? value as ShopLocale : null;
}
