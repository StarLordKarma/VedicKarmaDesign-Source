import type { ShopLanguage } from "./shop-contract";
const en = {
  trafficGap:
    "Traffic events are retained for 90 days. This selection cannot provide two full traffic periods: current views are partial and the previous period is unavailable, not zero. Sales counts remain separate.",
  title: "Shop sales review",
  intro: "Compare complete periods before changing the assortment.",
  days: "days",
  endExclusive: "end date excluded",
  basis:
    "Purchases are counted when file access is issued after payment approval. USD value is the quoted product price, not the card debit, net proceeds or profit. Revoked access is not proof of a refund.",
  product: "Product",
  started: "Orders started",
  paid: "Approved purchases",
  value: "Quoted USD value",
  views: "Consenting sessions",
  previousViews: "Previous sessions",
  decision: "Next step",
  previous: "Previous period",
  refundStatus: "Marked refunded (both periods)",
  revoked: "Access revoked (both periods)",
  decisions: {
    collect_data: "Collect more evidence",
    fix_checkout: "Investigate payment or delivery",
    keep: "Keep and monitor",
    replacement_candidate: "Review a replacement",
    unlisted: "Currently unavailable",
  },
  empty: "No released products or purchases in this period.",
  policy:
    "A replacement candidate needs at least 100 consenting sessions in each of two complete periods, no purchases in either period and no recorded payment or delivery problems. This is a working review threshold, not an industry benchmark. Nothing is removed automatically. Replacements must pass the release checks; existing buyers retain their files and access terms.",
  privacy:
    "Traffic covers consenting sessions only. Sales and traffic have different coverage, so no conversion percentage is calculated. No customer addresses, emails or payment tokens appear here.",
  store: "Store",
  control: "Control room",
};
type Copy = typeof en;
export const shopSalesCopy: Record<ShopLanguage, Copy> = {
  en,
  ru: {
    trafficGap:
      "События посещений хранятся 90 дней. Для этого интервала нет двух полных периодов посещений: текущие данные частичны, предыдущие недоступны, а не равны нулю. Покупки учитываются отдельно.",
    title: "Анализ продаж магазина",
    intro: "Сравнивайте полные периоды перед изменением ассортимента.",
    days: "дней",
    endExclusive: "конечная дата не включена",
    basis:
      "Покупка учитывается при выдаче доступа после подтверждения оплаты. Сумма в USD — цена товара, а не списание с карты, чистая выручка или прибыль. Отзыв доступа не доказывает возврат денег.",
    product: "Товар",
    started: "Начатые заказы",
    paid: "Подтверждённые покупки",
    value: "Стоимость в USD",
    views: "Сессии с согласием",
    previousViews: "Предыдущие сессии",
    decision: "Следующий шаг",
    previous: "Предыдущий период",
    refundStatus: "Отмечено как возврат (оба периода)",
    revoked: "Доступ отозван (оба периода)",
    decisions: {
      collect_data: "Собрать больше данных",
      fix_checkout: "Проверить оплату и выдачу",
      keep: "Сохранить и наблюдать",
      replacement_candidate: "Рассмотреть замену",
      unlisted: "Сейчас недоступен",
    },
    empty: "В этом периоде нет выпущенных товаров или покупок.",
    policy:
      "Кандидат на замену: минимум 100 сессий с согласием в каждом из двух полных периодов, ни одной покупки в обоих периодах и отсутствие зарегистрированных проблем оплаты и выдачи. Это рабочий порог проверки, а не отраслевой норматив. Автоматического удаления нет. Новые товары проходят проверки выпуска; файлы и условия доступа прежних покупателей сохраняются.",
    privacy:
      "Учитываются только сессии с согласием. Охват продаж и посещений различается, поэтому процент конверсии не рассчитывается. Здесь нет адресов, email покупателей и платёжных токенов.",
    store: "Магазин",
    control: "Панель управления",
  },
  de: {
    trafficGap:
      "Besuchsereignisse werden 90 Tage aufbewahrt. Für diese Auswahl fehlen zwei vollständige Besuchszeiträume: aktuelle Werte sind unvollständig, der vorherige Zeitraum ist nicht verfügbar statt null. Käufe werden getrennt gezählt.",
    title: "Verkaufsanalyse des Shops",
    intro:
      "Vergleichen Sie vollständige Zeiträume, bevor Sie das Sortiment ändern.",
    days: "Tage",
    endExclusive: "Enddatum nicht eingeschlossen",
    basis:
      "Käufe werden gezählt, sobald nach Zahlungsfreigabe der Dateizugriff erteilt wird. Der USD-Wert ist der Angebotspreis, nicht die Kartenbelastung, der Nettoerlös oder der Gewinn. Ein entzogener Zugriff belegt keine Erstattung.",
    product: "Produkt",
    started: "Begonnene Bestellungen",
    paid: "Bestätigte Käufe",
    value: "Angebotswert in USD",
    views: "Sitzungen mit Einwilligung",
    previousViews: "Vorherige Sitzungen",
    decision: "Nächster Schritt",
    previous: "Vorheriger Zeitraum",
    refundStatus: "Als erstattet markiert (beide Zeiträume)",
    revoked: "Zugriff entzogen (beide Zeiträume)",
    decisions: {
      collect_data: "Weitere Daten sammeln",
      fix_checkout: "Zahlung und Auslieferung prüfen",
      keep: "Beibehalten und beobachten",
      replacement_candidate: "Ersatz prüfen",
      unlisted: "Derzeit nicht verfügbar",
    },
    empty: "Keine freigegebenen Produkte oder Käufe in diesem Zeitraum.",
    policy:
      "Ein Ersatz wird erst geprüft, wenn in jedem von zwei vollständigen Zeiträumen mindestens 100 Sitzungen mit Einwilligung, in beiden Zeiträumen keine Käufe und keine erfassten Zahlungs- oder Auslieferungsprobleme vorliegen. Das ist eine interne Prüfschwelle, kein Branchenstandard. Es wird nichts automatisch entfernt. Ersatzprodukte müssen alle Freigaben erhalten; Dateien und Zugangsbedingungen bisheriger Käufer bleiben erhalten.",
    privacy:
      "Die Besuchszahlen umfassen nur Sitzungen mit Einwilligung. Verkäufe und Besuche haben unterschiedliche Abdeckung; daher wird keine Konversionsrate berechnet. Kundenadressen, E-Mails und Zahlungstoken werden nicht angezeigt.",
    store: "Shop",
    control: "Verwaltung",
  },
  es: {
    trafficGap:
      "Los eventos de visitas se conservan 90 días. Esta selección no dispone de dos períodos completos: las visitas actuales son parciales y el período anterior no está disponible, no equivale a cero. Las compras se cuentan por separado.",
    title: "Análisis de ventas de la tienda",
    intro: "Compare períodos completos antes de cambiar el catálogo.",
    days: "días",
    endExclusive: "fecha final excluida",
    basis:
      "La compra se cuenta al conceder acceso a los archivos tras aprobar el pago. El valor en USD es el precio del producto, no el cargo en la tarjeta, el ingreso neto ni el beneficio. Revocar el acceso no demuestra un reembolso.",
    product: "Producto",
    started: "Pedidos iniciados",
    paid: "Compras aprobadas",
    value: "Valor indicado en USD",
    views: "Sesiones con consentimiento",
    previousViews: "Sesiones anteriores",
    decision: "Próximo paso",
    previous: "Período anterior",
    refundStatus: "Marcado como reembolsado (ambos períodos)",
    revoked: "Acceso revocado (ambos períodos)",
    decisions: {
      collect_data: "Recopilar más datos",
      fix_checkout: "Revisar el pago o la entrega",
      keep: "Mantener y observar",
      replacement_candidate: "Evaluar un reemplazo",
      unlisted: "No disponible actualmente",
    },
    empty: "No hay productos publicados ni compras en este período.",
    policy:
      "Un candidato a reemplazo necesita al menos 100 sesiones con consentimiento en cada uno de dos períodos completos, ninguna compra en ambos y ningún problema registrado de pago o entrega. Es un umbral de revisión interno, no una referencia del sector. No se elimina nada automáticamente. Los reemplazos deben superar los controles de publicación; se conservan los archivos y las condiciones de acceso de quienes ya compraron.",
    privacy:
      "Las visitas incluyen solo sesiones con consentimiento. Las ventas y las visitas tienen distinta cobertura, por lo que no se calcula un porcentaje de conversión. No se muestran direcciones, correos de clientes ni tokens de pago.",
    store: "Tienda",
    control: "Panel de control",
  },
};
