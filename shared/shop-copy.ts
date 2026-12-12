export const SHOP_CHECKOUT_LOCALES = ["en", "ru", "es", "de"] as const;
export type ShopCheckoutLocale = (typeof SHOP_CHECKOUT_LOCALES)[number];
export const shopCheckoutCopy = {
  en: {
    marketExcluded: "not available",
    marketTitle: "Country and sales availability",
    marketCountry: "Country of residence",
    marketChoose: "Choose your actual country",
    marketNotice:
      "This edition is not sold to residents of Europe or buyers currently there, including the EU/EEA, UK, Switzerland, and the additional territories and Europe/Asia boundary countries excluded in the list. Your country is self-declared; physical location is not verified.",
    marketDeclaration:
      "I confirm that the selected country is my country of residence and that I am currently outside all excluded markets.",
    marketBlocked:
      "This edition is unavailable for the selected country. No order or payment will be created.",
    languages: { en: "English", ru: "Russian", es: "Spanish", de: "German" },
    method: "Payment method",
    methods: {
      crypto: "Cryptocurrency",
      card: "Card via cryptocurrency",
      apple_pay: "Apple Pay via cryptocurrency",
      google_pay: "Google Pay via cryptocurrency",
    },
    cardNotice:
      "This hosted payment flow uses your selected payment method to acquire cryptocurrency. Provider fees and availability are shown by the provider. The seller reviews verified net USDC settlement before releasing files; access may be delayed. A successful provider page alone does not confirm your purchase.",
    cardConsent:
      "I understand the cryptocurrency settlement, provider fees and seller review before file delivery.",
    providerAvailability:
      "The hosted provider determines availability for your device and region. PayPal is unavailable.",
    openProvider: "Continue to the payment provider",
    settlementReview:
      "Your payment requires the seller’s settlement review. Files remain unavailable until the order is approved.",
    downloadWindow: "Download access after confirmed payment (hours)",
    accessUntil: "Download access until",
    termsLink: "Purchase terms",
    privacyLink: "Privacy notice",
    payWallet: "Send the displayed payment with your wallet",
    transferNote:
      "Use the prepared wallet transaction for this order. A normal transfer without the order marker cannot be matched automatically. Approve only the exact network, asset, recipient and amount shown here.",
    formats: {
      audio: "Audiobook",
      pdf: "PDF guide",
      ebook: "Ebook",
      journal: "Workbook or journal",
      calendar: "Calendar",
      bundle: "Digital bundle",
    },
    title: "Your digital purchase",
    back: "Back to the shop",
    loading: "Loading the order…",
    unavailable:
      "This purchase is not available. If you have already sent a payment, check the order status or contact the seller.",
    error:
      "The request could not be completed. Check the order status before trying again.",
    product: "Product",
    edition: "Edition",
    format: "Format",
    contentLanguage: "Language of the material",
    total: "Order total",
    email: "Email for the order",
    conditions: "Conditions before purchase",
    terms: "I accept the purchase terms shown for this edition.",
    privacy: "I have read the privacy notice for processing this order.",
    early:
      "I expressly request supply of the digital content before the withdrawal period ends.",
    withdrawal:
      "I understand that I lose the applicable right to withdraw without giving a reason once supply of the digital content begins.",
    rights:
      "Your mandatory rights for content that is not supplied, defective or not as described remain. The payment method does not remove the seller’s duties.",
    sellerPending:
      "Seller details and complete purchase conditions must be available before an order can be placed.",
    place: "Order with an obligation to pay",
    crypto: "Cryptocurrency payment",
    unsupported:
      "Card, Apple Pay, Google Pay and PayPal are not available for this purchase.",
    status: "Order status",
    refresh: "Check status",
    invoice: "Payment instructions",
    recipient: "Recipient address",
    amount: "Exact amount",
    network: "Network",
    expires: "Payment deadline",
    invoiceNote:
      "Use the exact asset, amount and network shown in this order. A transfer on another network may not be recoverable. Network fees are separate. Do not send after the deadline.",
    connect: "Connect wallet and verify ownership",
    signNote:
      "This signature verifies wallet ownership for this order. It does not send a payment. Review the message in your wallet before signing.",
    walletMissing:
      "A compatible wallet is not available in this browser. You can reopen this private order page in a supported wallet browser.",
    payer: "Payer wallet address",
    bound: "Wallet verified",
    tx: "Transaction hash",
    verify: "Check payment",
    pending:
      "Payment is not confirmed yet. A transaction hash or wallet signature alone does not confirm payment.",
    files: "Your files",
    download: "Download",
    private:
      "This page contains private order access. Keep its address private.",
    paymentReceived: "Payment confirmed",
    noFiles: "Files are not available yet. Check the order status again.",
    states: {
      preparing: "Preparing payment instructions",
      waiting: "Awaiting payment",
      manual_review: "Payment needs review",
      pending: "Awaiting payment",
      awaiting_payment: "Awaiting payment",
      created: "Order created",
      paid: "Payment confirmed",
      confirmed: "Payment confirmed",
      fulfilled: "Files available",
      expired: "Order expired",
      failed: "Payment failed",
      cancelled: "Order cancelled",
      refunded: "Refunded",
      revoked: "Access revoked",
    },
  },
  ru: {
    marketExcluded:
      "\u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u043e",
    marketTitle: "Страна и доступность покупки",
    marketCountry: "Страна постоянного проживания",
    marketChoose: "Выберите вашу действительную страну",
    marketNotice:
      "Это издание не продаётся жителям Европы и покупателям, находящимся там, включая ЕС/ЕЭЗ, Великобританию, Швейцарию, а также отмеченные в списке территории и страны на границе Европы и Азии. Страну указывает покупатель; фактическое местоположение не проверяется.",
    marketDeclaration:
      "Подтверждаю, что выбранная страна — моя страна постоянного проживания и что сейчас я нахожусь вне всех исключённых рынков.",
    marketBlocked:
      "Покупка этого издания недоступна для выбранной страны. Заказ и платёж не будут созданы.",
    languages: {
      en: "Английский",
      ru: "Русский",
      es: "Испанский",
      de: "Немецкий",
    },
    method: "Способ оплаты",
    methods: {
      crypto: "Криптовалюта",
      card: "Карта через покупку криптовалюты",
      apple_pay: "Apple Pay через покупку криптовалюты",
      google_pay: "Google Pay через покупку криптовалюты",
    },
    cardNotice:
      "В этом платёжном процессе выбранный способ оплаты используется для покупки криптовалюты. Доступность и комиссии показывает провайдер. Перед выдачей файлов продавец проверяет фактическое чистое поступление USDC; доступ может задержаться. Успешная страница провайдера сама по себе не подтверждает покупку.",
    cardConsent:
      "Я понимаю, что расчёт идёт в криптовалюте, возможны комиссии провайдера, а файлы выдаются после проверки поступления продавцом.",
    providerAvailability:
      "Доступность на вашем устройстве и в вашем регионе определяет платёжный провайдер. PayPal недоступен.",
    openProvider: "Перейти к платёжному провайдеру",
    settlementReview:
      "Оплата ожидает проверки поступления продавцом. Файлы останутся недоступны до одобрения заказа.",
    downloadWindow: "Доступ к скачиванию после подтверждения оплаты (часы)",
    accessUntil: "Скачивание доступно до",
    termsLink: "Условия покупки",
    privacyLink: "Уведомление об обработке данных",
    payWallet: "Отправить указанный платёж через кошелёк",
    transferNote:
      "Используйте подготовленную транзакцию этого заказа. Обычный перевод без метки заказа нельзя сопоставить автоматически. Подтверждайте только указанные здесь сеть, актив, получателя и сумму.",
    formats: {
      audio: "Аудиокнига",
      pdf: "PDF-гид",
      ebook: "Электронная книга",
      journal: "Рабочая тетрадь или дневник",
      calendar: "Календарь",
      bundle: "Цифровой комплект",
    },
    title: "Ваша цифровая покупка",
    back: "Вернуться в магазин",
    loading: "Загружаем заказ…",
    unavailable:
      "Эта покупка недоступна. Если вы уже отправили платёж, проверьте статус заказа или обратитесь к продавцу.",
    error:
      "Не удалось завершить запрос. Проверьте статус заказа перед повторной попыткой.",
    product: "Товар",
    edition: "Редакция",
    format: "Формат",
    contentLanguage: "Язык материала",
    total: "Итого по заказу",
    email: "Электронная почта для заказа",
    conditions: "Условия до покупки",
    terms: "Я принимаю условия покупки, показанные для этой редакции.",
    privacy: "Я ознакомился с уведомлением об обработке данных этого заказа.",
    early:
      "Я прямо прошу начать предоставление цифрового материала до истечения срока отказа от договора без объяснения причин.",
    withdrawal:
      "Я понимаю, что с началом предоставления материала теряю применимое право на отказ без объяснения причин.",
    rights:
      "Обязательные права при непредоставлении материала, недостатках или несоответствии описанию сохраняются. Способ оплаты не отменяет обязанности продавца.",
    sellerPending:
      "До оформления заказа должны быть доступны данные продавца и полные условия покупки.",
    place: "Заказать с обязательством оплаты",
    crypto: "Оплата криптовалютой",
    unsupported:
      "Карта, Apple Pay, Google Pay и PayPal для этой покупки недоступны.",
    status: "Статус заказа",
    refresh: "Проверить статус",
    invoice: "Инструкция по оплате",
    recipient: "Адрес получателя",
    amount: "Точная сумма",
    network: "Сеть",
    expires: "Срок оплаты",
    invoiceNote:
      "Используйте только актив, сумму и сеть, указанные в этом заказе. Перевод в другой сети может оказаться невозвратным. Комиссия сети оплачивается отдельно. Не переводите после истечения срока.",
    connect: "Подключить кошелёк и подтвердить владение",
    signNote:
      "Эта подпись подтверждает владение кошельком для заказа и не отправляет платёж. Перед подписанием проверьте сообщение в кошельке.",
    walletMissing:
      "Совместимый кошелёк недоступен в этом браузере. Можно открыть эту закрытую страницу заказа в браузере поддерживаемого кошелька.",
    payer: "Адрес кошелька плательщика",
    bound: "Кошелёк подтверждён",
    tx: "Хеш транзакции",
    verify: "Проверить оплату",
    pending:
      "Оплата ещё не подтверждена. Сам по себе хеш транзакции или подпись кошелька не подтверждает платёж.",
    files: "Ваши файлы",
    download: "Скачать",
    private:
      "Эта страница даёт доступ к личному заказу. Не передавайте её адрес другим.",
    paymentReceived: "Оплата подтверждена",
    noFiles: "Файлы пока недоступны. Проверьте статус заказа позднее.",
    states: {
      preparing: "Готовим инструкцию по оплате",
      waiting: "Ожидает оплаты",
      manual_review: "Оплата требует проверки",
      pending: "Ожидает оплаты",
      awaiting_payment: "Ожидает оплаты",
      created: "Заказ создан",
      paid: "Оплата подтверждена",
      confirmed: "Оплата подтверждена",
      fulfilled: "Файлы доступны",
      expired: "Срок заказа истёк",
      failed: "Ошибка оплаты",
      cancelled: "Заказ отменён",
      refunded: "Средства возвращены",
      revoked: "Доступ отозван",
    },
  },
  es: {
    marketExcluded: "no disponible",
    marketTitle: "País y disponibilidad de la compra",
    marketCountry: "País de residencia",
    marketChoose: "Elige tu país de residencia real",
    marketNotice:
      "Esta edición no se vende a residentes de Europa ni a compradores que estén allí, incluidos la UE/EEE, Reino Unido, Suiza y los territorios y países limítrofes entre Europa y Asia excluidos en la lista. El comprador declara el país; no se verifica su ubicación física.",
    marketDeclaration:
      "Confirmo que el país seleccionado es mi país de residencia y que actualmente estoy fuera de todos los mercados excluidos.",
    marketBlocked:
      "Esta edición no está disponible para el país seleccionado. No se creará ningún pedido ni pago.",
    languages: { en: "Inglés", ru: "Ruso", es: "Español", de: "Alemán" },
    method: "Medio de pago",
    methods: {
      crypto: "Criptomonedas",
      card: "Tarjeta mediante compra de criptomonedas",
      apple_pay: "Apple Pay mediante compra de criptomonedas",
      google_pay: "Google Pay mediante compra de criptomonedas",
    },
    cardNotice:
      "Este proceso de pago externo utiliza el medio elegido para adquirir criptomonedas. El proveedor muestra sus comisiones y disponibilidad. El vendedor revisa la liquidación neta verificada en USDC antes de entregar los archivos; el acceso puede demorarse. Una página de éxito del proveedor no confirma por sí sola la compra.",
    cardConsent:
      "Entiendo la liquidación en criptomonedas, las comisiones del proveedor y la revisión del vendedor antes de entregar los archivos.",
    providerAvailability:
      "El proveedor de pago determina la disponibilidad según tu dispositivo y región. PayPal no está disponible.",
    openProvider: "Continuar al proveedor de pago",
    settlementReview:
      "El pago requiere que el vendedor revise la liquidación. Los archivos seguirán sin estar disponibles hasta que se apruebe el pedido.",
    downloadWindow: "Acceso a la descarga tras confirmar el pago (horas)",
    accessUntil: "Descarga disponible hasta",
    termsLink: "Condiciones de compra",
    privacyLink: "Aviso de privacidad",
    payWallet: "Enviar el pago indicado con tu cartera",
    transferNote:
      "Utiliza la transacción preparada para este pedido. Un envío normal sin el identificador del pedido no puede asociarse automáticamente. Aprueba solo la red, el activo, el destinatario y el importe indicados aquí.",
    formats: {
      audio: "Audiolibro",
      pdf: "Guía PDF",
      ebook: "Libro electrónico",
      journal: "Cuaderno o diario",
      calendar: "Calendario",
      bundle: "Colección digital",
    },
    title: "Tu compra digital",
    back: "Volver a la tienda",
    loading: "Cargando el pedido…",
    unavailable:
      "Esta compra no está disponible. Si ya has enviado un pago, comprueba el estado del pedido o contacta con el vendedor.",
    error:
      "No se pudo completar la solicitud. Comprueba el estado del pedido antes de volver a intentarlo.",
    product: "Producto",
    edition: "Edición",
    format: "Formato",
    contentLanguage: "Idioma del material",
    total: "Total del pedido",
    email: "Correo electrónico del pedido",
    conditions: "Condiciones antes de comprar",
    terms: "Acepto las condiciones de compra mostradas para esta edición.",
    privacy: "He leído el aviso de privacidad para tramitar este pedido.",
    early:
      "Solicito expresamente que el suministro del contenido digital comience antes de que termine el plazo de desistimiento.",
    withdrawal:
      "Entiendo que pierdo el derecho de desistimiento sin indicar un motivo que resulte aplicable cuando comience el suministro del contenido digital.",
    rights:
      "Se conservan los derechos imperativos si el contenido no se suministra, es defectuoso o no coincide con la descripción. El medio de pago no elimina las obligaciones del vendedor.",
    sellerPending:
      "Antes de realizar un pedido deben estar disponibles los datos del vendedor y las condiciones completas de compra.",
    place: "Pedido con obligación de pago",
    crypto: "Pago con criptomonedas",
    unsupported:
      "Tarjeta, Apple Pay, Google Pay y PayPal no están disponibles para esta compra.",
    status: "Estado del pedido",
    refresh: "Comprobar el estado",
    invoice: "Instrucciones de pago",
    recipient: "Dirección del destinatario",
    amount: "Importe exacto",
    network: "Red",
    expires: "Fecha límite de pago",
    invoiceNote:
      "Utiliza el activo, el importe y la red exactos indicados en este pedido. Un envío por otra red podría no recuperarse. Las comisiones de red son adicionales. No envíes fondos después del plazo.",
    connect: "Conectar la cartera y verificar su titularidad",
    signNote:
      "Esta firma verifica la titularidad de la cartera para este pedido. No envía un pago. Revisa el mensaje en tu cartera antes de firmar.",
    walletMissing:
      "No hay una cartera compatible en este navegador. Puedes abrir esta página privada del pedido en el navegador de una cartera compatible.",
    payer: "Dirección de la cartera del pagador",
    bound: "Cartera verificada",
    tx: "Hash de la transacción",
    verify: "Comprobar el pago",
    pending:
      "El pago todavía no está confirmado. Un hash de transacción o una firma de cartera por sí solos no confirman el pago.",
    files: "Tus archivos",
    download: "Descargar",
    private:
      "Esta página permite acceder a un pedido privado. No compartas su dirección.",
    paymentReceived: "Pago confirmado",
    noFiles:
      "Los archivos todavía no están disponibles. Vuelve a comprobar el estado del pedido.",
    states: {
      preparing: "Preparando las instrucciones de pago",
      waiting: "Pendiente de pago",
      manual_review: "El pago requiere revisión",
      pending: "Pendiente de pago",
      awaiting_payment: "Pendiente de pago",
      created: "Pedido creado",
      paid: "Pago confirmado",
      confirmed: "Pago confirmado",
      fulfilled: "Archivos disponibles",
      expired: "Pedido caducado",
      failed: "Pago fallido",
      cancelled: "Pedido cancelado",
      refunded: "Reembolsado",
      revoked: "Acceso revocado",
    },
  },
  de: {
    marketExcluded: "nicht verf\u00fcgbar",
    marketTitle: "Land und Verfügbarkeit",
    marketCountry: "Wohnsitzland",
    marketChoose: "Wählen Sie Ihr tatsächliches Wohnsitzland",
    marketNotice:
      "Diese Ausgabe wird nicht an Personen mit Wohnsitz oder aktuellem Aufenthalt in Europa verkauft, einschließlich EU/EWR, Vereinigtem Königreich, Schweiz sowie den in der Liste ausgeschlossenen Gebieten und Ländern an der Grenze zwischen Europa und Asien. Die Länderangabe stammt vom Käufer; der tatsächliche Standort wird nicht überprüft.",
    marketDeclaration:
      "Ich bestätige, dass das gewählte Land mein Wohnsitzland ist und dass ich mich derzeit außerhalb aller ausgeschlossenen Märkte befinde.",
    marketBlocked:
      "Diese Ausgabe ist für das gewählte Land nicht verfügbar. Es wird keine Bestellung oder Zahlung erstellt.",
    languages: {
      en: "Englisch",
      ru: "Russisch",
      es: "Spanisch",
      de: "Deutsch",
    },
    method: "Zahlungsart",
    methods: {
      crypto: "Kryptowährung",
      card: "Karte über den Kauf von Kryptowährung",
      apple_pay: "Apple Pay über den Kauf von Kryptowährung",
      google_pay: "Google Pay über den Kauf von Kryptowährung",
    },
    cardNotice:
      "Bei diesem externen Zahlungsvorgang wird mit der gewählten Zahlungsart Kryptowährung erworben. Verfügbarkeit und Gebühren zeigt der Anbieter an. Der Verkäufer prüft den verifizierten USDC-Nettoeingang vor der Dateifreigabe; der Zugang kann sich verzögern. Eine Erfolgsseite des Anbieters allein bestätigt den Kauf nicht.",
    cardConsent:
      "Ich verstehe die Abwicklung in Kryptowährung, die Anbietergebühren und die Prüfung durch den Verkäufer vor der Dateifreigabe.",
    providerAvailability:
      "Der Zahlungsanbieter bestimmt die Verfügbarkeit für Ihr Gerät und Ihre Region. PayPal ist nicht verfügbar.",
    openProvider: "Weiter zum Zahlungsanbieter",
    settlementReview:
      "Der Verkäufer muss den Zahlungseingang prüfen. Bis zur Freigabe der Bestellung sind die Dateien nicht verfügbar.",
    downloadWindow: "Downloadzugang nach bestätigter Zahlung (Stunden)",
    accessUntil: "Downloadzugang bis",
    termsLink: "Kaufbedingungen",
    privacyLink: "Datenschutzhinweis",
    payWallet: "Angezeigte Zahlung mit Ihrer Wallet senden",
    transferNote:
      "Verwenden Sie die für diese Bestellung vorbereitete Transaktion. Eine normale Überweisung ohne Bestellkennzeichnung kann nicht automatisch zugeordnet werden. Bestätigen Sie nur das hier angegebene Netzwerk, den Vermögenswert, Empfänger und Betrag.",
    formats: {
      audio: "Hörbuch",
      pdf: "PDF-Leitfaden",
      ebook: "E-Book",
      journal: "Arbeitsheft oder Tagebuch",
      calendar: "Kalender",
      bundle: "Digitale Sammlung",
    },
    title: "Ihr digitaler Einkauf",
    back: "Zurück zum Shop",
    loading: "Bestellung wird geladen…",
    unavailable:
      "Dieser Kauf ist nicht verfügbar. Wenn Sie bereits eine Zahlung gesendet haben, prüfen Sie den Bestellstatus oder wenden Sie sich an den Verkäufer.",
    error:
      "Die Anfrage konnte nicht abgeschlossen werden. Prüfen Sie den Bestellstatus, bevor Sie es erneut versuchen.",
    product: "Produkt",
    edition: "Ausgabe",
    format: "Format",
    contentLanguage: "Sprache des Materials",
    total: "Gesamtbetrag der Bestellung",
    email: "E-Mail-Adresse für die Bestellung",
    conditions: "Bedingungen vor dem Kauf",
    terms: "Ich akzeptiere die für diese Ausgabe angezeigten Kaufbedingungen.",
    privacy:
      "Ich habe den Datenschutzhinweis zur Bearbeitung dieser Bestellung gelesen.",
    early:
      "Ich verlange ausdrücklich, dass die Bereitstellung des digitalen Inhalts vor Ablauf der Widerrufsfrist beginnt.",
    withdrawal:
      "Mir ist bekannt, dass ich mit Beginn der Bereitstellung des digitalen Inhalts mein gegebenenfalls bestehendes Widerrufsrecht ohne Angabe von Gründen verliere.",
    rights:
      "Zwingende Rechte bei Nichtbereitstellung, Mängeln oder Abweichungen von der Beschreibung bleiben bestehen. Die Zahlungsart hebt die Pflichten des Verkäufers nicht auf.",
    sellerPending:
      "Vor einer Bestellung müssen Angaben zum Verkäufer und vollständige Kaufbedingungen verfügbar sein.",
    place: "Zahlungspflichtig bestellen",
    crypto: "Zahlung mit Kryptowährung",
    unsupported:
      "Karte, Apple Pay, Google Pay und PayPal sind für diesen Kauf nicht verfügbar.",
    status: "Bestellstatus",
    refresh: "Status prüfen",
    invoice: "Zahlungsanweisung",
    recipient: "Empfängeradresse",
    amount: "Genauer Betrag",
    network: "Netzwerk",
    expires: "Zahlungsfrist",
    invoiceNote:
      "Verwenden Sie genau den in dieser Bestellung genannten Vermögenswert, Betrag und das Netzwerk. Eine Überweisung über ein anderes Netzwerk lässt sich möglicherweise nicht zurückholen. Netzwerkgebühren fallen zusätzlich an. Senden Sie nach Fristablauf keine Zahlung.",
    connect: "Wallet verbinden und Inhaberschaft bestätigen",
    signNote:
      "Diese Signatur bestätigt die Inhaberschaft der Wallet für diese Bestellung. Sie löst keine Zahlung aus. Prüfen Sie die Nachricht vor dem Signieren in Ihrer Wallet.",
    walletMissing:
      "In diesem Browser ist keine kompatible Wallet verfügbar. Sie können diese private Bestellseite im Browser einer unterstützten Wallet öffnen.",
    payer: "Wallet-Adresse des Zahlenden",
    bound: "Wallet bestätigt",
    tx: "Transaktionshash",
    verify: "Zahlung prüfen",
    pending:
      "Die Zahlung ist noch nicht bestätigt. Ein Transaktionshash oder eine Wallet-Signatur allein bestätigt keine Zahlung.",
    files: "Ihre Dateien",
    download: "Herunterladen",
    private:
      "Diese Seite ermöglicht den Zugriff auf eine private Bestellung. Geben Sie ihre Adresse nicht weiter.",
    paymentReceived: "Zahlung bestätigt",
    noFiles:
      "Die Dateien sind noch nicht verfügbar. Prüfen Sie den Bestellstatus später erneut.",
    states: {
      preparing: "Zahlungsanweisung wird vorbereitet",
      waiting: "Zahlung ausstehend",
      manual_review: "Zahlung muss geprüft werden",
      pending: "Zahlung ausstehend",
      awaiting_payment: "Zahlung ausstehend",
      created: "Bestellung erstellt",
      paid: "Zahlung bestätigt",
      confirmed: "Zahlung bestätigt",
      fulfilled: "Dateien verfügbar",
      expired: "Bestellung abgelaufen",
      failed: "Zahlung fehlgeschlagen",
      cancelled: "Bestellung storniert",
      refunded: "Erstattet",
      revoked: "Zugriff widerrufen",
    },
  },
} as const;

export const shopOwnerCopy = {
  en: {
    title: "Review shop settlements",
    intro:
      "Check the immutable order and verified receipt before approving file delivery. The USD order price and net USDC settlement are different figures; do not treat net settlement as proof of the buyer’s gross card charge.",
    loading: "Loading the protected review queue…",
    unavailable: "The review queue is unavailable. Owner access is required.",
    empty: "No orders await review.",
    order: "Order UUID",
    product: "Product",
    edition: "Edition",
    gross: "Quoted order price (USD)",
    incoming: "Verified incoming USDC",
    net: "Verified merchant net USDC",
    method: "Payment method",
    buyer: "Buyer email",
    received: "Receipt time",
    txIn: "Incoming transaction",
    txOut: "Settlement transaction",
    assets: "Files to release",
    hash: "Review snapshot hash",
    unverified: "Not verified",
    typed: "Type the full order UUID to confirm this order",
    note: "Reason for your decision (10–1000 characters)",
    ack: "I checked this order, the actual net settlement and the listed files, and approve delivery under the recorded conditions.",
    accept: "Approve this settlement and release files",
    saved: "Decision saved. Check the updated queue and order status.",
    failed:
      "The decision could not be confirmed. Reload the queue and check the current order before trying again.",
    refresh: "Reload review queue",
    language: "Language",
  },
  ru: {
    title: "Проверка поступлений магазина",
    intro:
      "До одобрения выдачи файлов проверьте неизменяемые данные заказа и подтверждённое поступление. Цена заказа в USD и чистое поступление USDC — разные величины: чистое поступление не доказывает полную сумму списания с карты покупателя.",
    loading: "Загружаем защищённую очередь проверки…",
    unavailable: "Очередь проверки недоступна. Требуется доступ владельца.",
    empty: "Нет заказов, ожидающих проверки.",
    order: "UUID заказа",
    product: "Товар",
    edition: "Редакция",
    gross: "Указанная цена заказа (USD)",
    incoming: "Подтверждённое входящее поступление USDC",
    net: "Подтверждённое чистое поступление продавцу USDC",
    method: "Способ оплаты",
    buyer: "Почта покупателя",
    received: "Время поступления",
    txIn: "Входящая транзакция",
    txOut: "Транзакция расчёта",
    assets: "Файлы для выдачи",
    hash: "Хеш проверяемого снимка",
    unverified: "Не подтверждено",
    typed: "Введите полный UUID, чтобы подтвердить именно этот заказ",
    note: "Основание решения (10–1000 знаков)",
    ack: "Я проверил этот заказ, фактическое чистое поступление и перечисленные файлы и одобряю выдачу на зафиксированных условиях.",
    accept: "Принять поступление и выдать файлы",
    saved: "Решение сохранено. Проверьте обновлённую очередь и статус заказа.",
    failed:
      "Не удалось подтвердить результат решения. Обновите очередь и проверьте текущий заказ перед повторной попыткой.",
    refresh: "Обновить очередь проверки",
    language: "Язык",
  },
  es: {
    title: "Revisar liquidaciones de la tienda",
    intro:
      "Comprueba el pedido inmutable y el ingreso verificado antes de aprobar la entrega. El precio en USD y la liquidación neta en USDC son cifras distintas: el neto no demuestra el cargo bruto realizado a la tarjeta del comprador.",
    loading: "Cargando la cola de revisión protegida…",
    unavailable:
      "La cola no está disponible. Se requiere acceso del propietario.",
    empty: "No hay pedidos pendientes de revisión.",
    order: "UUID del pedido",
    product: "Producto",
    edition: "Edición",
    gross: "Precio del pedido indicado (USD)",
    incoming: "Ingreso en USDC verificado",
    net: "Liquidación neta en USDC verificada para el vendedor",
    method: "Medio de pago",
    buyer: "Correo del comprador",
    received: "Fecha del ingreso",
    txIn: "Transacción de entrada",
    txOut: "Transacción de liquidación",
    assets: "Archivos que se entregarán",
    hash: "Hash de la revisión",
    unverified: "Sin verificar",
    typed: "Escribe el UUID completo para confirmar este pedido",
    note: "Motivo de la decisión (10–1000 caracteres)",
    ack: "He comprobado este pedido, la liquidación neta real y los archivos indicados y apruebo la entrega según las condiciones registradas.",
    accept: "Aprobar esta liquidación y entregar los archivos",
    saved:
      "Decisión guardada. Comprueba la cola actualizada y el estado del pedido.",
    failed:
      "No se pudo confirmar la decisión. Recarga la cola y comprueba el pedido actual antes de intentarlo de nuevo.",
    refresh: "Recargar la cola de revisión",
    language: "Idioma",
  },
  de: {
    title: "Shop-Zahlungseingänge prüfen",
    intro:
      "Prüfen Sie die unveränderlichen Bestelldaten und den bestätigten Eingang vor der Dateifreigabe. Bestellpreis in USD und USDC-Nettoeingang sind unterschiedliche Beträge. Der Nettoeingang belegt nicht die Bruttobelastung der Karte des Käufers.",
    loading: "Geschützte Prüfliste wird geladen…",
    unavailable:
      "Die Prüfliste ist nicht verfügbar. Eigentümerzugriff ist erforderlich.",
    empty: "Keine Bestellungen warten auf Prüfung.",
    order: "Bestell-UUID",
    product: "Produkt",
    edition: "Ausgabe",
    gross: "Angegebener Bestellpreis (USD)",
    incoming: "Verifizierter USDC-Eingang",
    net: "Verifizierter USDC-Nettoeingang des Verkäufers",
    method: "Zahlungsart",
    buyer: "E-Mail-Adresse des Käufers",
    received: "Zeitpunkt des Eingangs",
    txIn: "Eingehende Transaktion",
    txOut: "Abrechnungstransaktion",
    assets: "Freizugebende Dateien",
    hash: "Prüfsummenwert des geprüften Stands",
    unverified: "Nicht verifiziert",
    typed:
      "Geben Sie die vollständige UUID zur Bestätigung dieser Bestellung ein",
    note: "Begründung der Entscheidung (10–1000 Zeichen)",
    ack: "Ich habe diese Bestellung, den tatsächlichen Nettoeingang und die aufgeführten Dateien geprüft und genehmige die Bereitstellung zu den gespeicherten Bedingungen.",
    accept: "Zahlungseingang genehmigen und Dateien freigeben",
    saved:
      "Entscheidung gespeichert. Prüfen Sie die aktualisierte Liste und den Bestellstatus.",
    failed:
      "Die Entscheidung konnte nicht bestätigt werden. Laden Sie die Liste neu und prüfen Sie die aktuelle Bestellung vor einem weiteren Versuch.",
    refresh: "Prüfliste neu laden",
    language: "Sprache",
  },
} as const;

export const shopOwnerAccessCopy = {
  en: {
    title: "Find a shop order",
    lookup: "Find order",
    missing: "The order is unavailable. Check its UUID and your owner access.",
    state: "Order status",
    access: "Download access",
    until: "Access expiry",
    history: "Access revocation record",
    actor: "Recorded by",
    notice:
      "Revoking access stops future downloads through this shop. It does not return money or delete copies already downloaded. Previously issued signed links may remain usable until their short expiry.",
    ack: "I checked this exact order and understand that this action revokes download access only, without a financial refund.",
    action: "Revoke download access",
    saved:
      "The access decision was recorded. Look up the order again to verify its current access state.",
    failed:
      "The access change could not be confirmed. Look up the current order before trying again.",
    states: {
      none: "Not granted",
      active: "Active",
      revoked: "Revoked",
      expired: "Expired",
      pending: "Pending",
    },
  },
  ru: {
    title: "Найти заказ магазина",
    lookup: "Найти заказ",
    missing: "Заказ недоступен. Проверьте UUID и доступ владельца.",
    state: "Статус заказа",
    access: "Доступ к скачиванию",
    until: "Срок доступа",
    history: "Запись об отзыве доступа",
    actor: "Кто зафиксировал",
    notice:
      "Отзыв доступа прекращает будущие скачивания через магазин. Он не возвращает деньги и не удаляет уже скачанные копии. Ранее выданные подписанные ссылки могут действовать до истечения их короткого срока.",
    ack: "Я проверил именно этот заказ и понимаю, что действие отзывает только доступ к скачиванию, без возврата денег.",
    action: "Отозвать доступ к скачиванию",
    saved:
      "Решение о доступе зафиксировано. Найдите заказ повторно, чтобы проверить его текущий доступ.",
    failed:
      "Не удалось подтвердить изменение доступа. Проверьте текущий заказ перед повторной попыткой.",
    states: {
      none: "Не выдан",
      active: "Активен",
      revoked: "Отозван",
      expired: "Срок истёк",
      pending: "Ожидает",
    },
  },
  es: {
    title: "Buscar un pedido de la tienda",
    lookup: "Buscar pedido",
    missing:
      "El pedido no está disponible. Comprueba el UUID y tu acceso como propietario.",
    state: "Estado del pedido",
    access: "Acceso a la descarga",
    until: "Caducidad del acceso",
    history: "Registro de revocación del acceso",
    actor: "Registrado por",
    notice:
      "Revocar el acceso impide futuras descargas desde esta tienda. No devuelve dinero ni elimina copias ya descargadas. Los enlaces firmados emitidos antes pueden seguir funcionando hasta que termine su breve plazo de validez.",
    ack: "He comprobado este pedido y entiendo que esta acción solo revoca el acceso a la descarga, sin realizar un reembolso.",
    action: "Revocar el acceso a la descarga",
    saved:
      "Se registró la decisión sobre el acceso. Busca el pedido de nuevo para comprobar su estado actual.",
    failed:
      "No se pudo confirmar el cambio de acceso. Comprueba el pedido actual antes de intentarlo de nuevo.",
    states: {
      none: "No concedido",
      active: "Activo",
      revoked: "Revocado",
      expired: "Caducado",
      pending: "Pendiente",
    },
  },
  de: {
    title: "Shop-Bestellung suchen",
    lookup: "Bestellung suchen",
    missing:
      "Die Bestellung ist nicht verfügbar. Prüfen Sie die UUID und Ihren Eigentümerzugriff.",
    state: "Bestellstatus",
    access: "Downloadzugang",
    until: "Ablauf des Zugangs",
    history: "Protokoll des Zugangsentzugs",
    actor: "Erfasst von",
    notice:
      "Der Zugangsentzug verhindert künftige Downloads über diesen Shop. Er erstattet kein Geld und löscht keine bereits heruntergeladenen Kopien. Zuvor ausgestellte signierte Links können bis zum Ende ihrer kurzen Gültigkeitsdauer nutzbar bleiben.",
    ack: "Ich habe genau diese Bestellung geprüft und verstehe, dass diese Aktion nur den Downloadzugang entzieht und keine finanzielle Erstattung auslöst.",
    action: "Downloadzugang entziehen",
    saved:
      "Die Entscheidung zum Zugang wurde erfasst. Suchen Sie die Bestellung erneut, um ihren aktuellen Zugang zu prüfen.",
    failed:
      "Die Zugangsänderung konnte nicht bestätigt werden. Prüfen Sie die aktuelle Bestellung vor einem weiteren Versuch.",
    states: {
      none: "Nicht erteilt",
      active: "Aktiv",
      revoked: "Entzogen",
      expired: "Abgelaufen",
      pending: "Ausstehend",
    },
  },
} as const;

export const shopOwnerRecoveryCopy = {
  en: {
    title: "Recheck an existing payment receipt",
    notice:
      "This requests a bounded recheck of existing receipt evidence. It does not create another provider checkout or wallet, approve the purchase or release files. A verified receipt still needs the separate seller acceptance step.",
    ack: "I checked this order and request receipt verification only, without approving payment or file delivery.",
    action: "Recheck the existing receipt",
    saved:
      "The verification request was recorded. Check the current receipt status; this action does not approve the order.",
    failed:
      "The verification request could not be confirmed. Look up the current order before trying again.",
  },
  ru: {
    title: "Повторно проверить существующее поступление",
    notice:
      "Это запрос ограниченной повторной проверки уже имеющихся платёжных доказательств. Он не создаёт новую оплату или кошелёк у провайдера, не одобряет покупку и не выдаёт файлы. Подтверждённое поступление по-прежнему требует отдельного принятия продавцом.",
    ack: "Я проверил этот заказ и запрашиваю только проверку поступления, без одобрения оплаты или выдачи файлов.",
    action: "Повторно проверить поступление",
    saved:
      "Запрос проверки зафиксирован. Проверьте текущий статус поступления: это действие не одобряет заказ.",
    failed:
      "Не удалось подтвердить запрос проверки. Проверьте текущий заказ перед повторной попыткой.",
  },
  es: {
    title: "Volver a verificar un ingreso existente",
    notice:
      "Se solicita una nueva verificación limitada de las pruebas de pago existentes. No crea otro proceso de pago ni otra cartera del proveedor, no aprueba la compra ni entrega archivos. Un ingreso verificado sigue requiriendo la aceptación separada del vendedor.",
    ack: "He comprobado este pedido y solicito solo verificar el ingreso, sin aprobar el pago ni la entrega de archivos.",
    action: "Volver a verificar el ingreso",
    saved:
      "Se registró la solicitud de verificación. Comprueba el estado actual del ingreso: esta acción no aprueba el pedido.",
    failed:
      "No se pudo confirmar la solicitud de verificación. Comprueba el pedido actual antes de intentarlo de nuevo.",
  },
  de: {
    title: "Vorhandenen Zahlungseingang erneut prüfen",
    notice:
      "Dies fordert eine begrenzte erneute Prüfung vorhandener Zahlungsnachweise an. Es erstellt weder einen weiteren Zahlungsvorgang noch eine weitere Anbieter-Wallet, genehmigt keinen Kauf und gibt keine Dateien frei. Ein verifizierter Eingang erfordert weiterhin die gesonderte Annahme durch den Verkäufer.",
    ack: "Ich habe diese Bestellung geprüft und fordere nur die Prüfung des Eingangs an, ohne Zahlung oder Dateifreigabe zu genehmigen.",
    action: "Vorhandenen Eingang erneut prüfen",
    saved:
      "Die Prüfanforderung wurde erfasst. Prüfen Sie den aktuellen Eingangsstatus; diese Aktion genehmigt die Bestellung nicht.",
    failed:
      "Die Prüfanforderung konnte nicht bestätigt werden. Prüfen Sie die aktuelle Bestellung vor einem weiteren Versuch.",
  },
} as const;
