import { createHash } from "node:crypto";
import type { ShopLanguage } from "../shared/shop-contract";
const copy = {
  en: {
    title: "Private PDF storage",
    intro:
      "Upload a reviewed PDF to the configured private storage. This does not publish an offer or enable payment. Maximum 16 MiB. Use only ASCII characters A-Z, a-z, 0-9, dots, underscores or hyphens in the filename, ending in .pdf. Start with a letter or digit; do not use spaces or consecutive dots.",
    invalid:
      "The file was not sent. Choose a PDF no larger than 16 MiB and check the permitted filename characters above.",
    file: "PDF file",
    action: "Verify privacy and upload",
    working: "Verifying the file and storage…",
    error:
      "The upload was not approved. No product was published. Ask the administrator to inspect storage before retrying; an object may already exist.",
    done: "File verified at the configured storage endpoint. Keep this descriptor for review; it does not approve publication.",
    limits:
      "The check tests signed access and anonymous denial at this endpoint only. It cannot certify every bucket rule, CDN or other public alias. PDF header, end-marker and size checks do not prove document safety, content quality or rights.",
    back: "Back to shop",
    receipt: "Asset descriptor and limited verification record",
  },
  ru: {
    title: "Приватное хранение PDF",
    intro:
      "Загрузите проверенный PDF в настроенное приватное хранилище. Это не публикует товар и не включает оплату. Максимум 16 МиБ. В имени файла разрешены только символы ASCII: A-Z, a-z, 0-9, точки, подчёркивания и дефисы; расширение .pdf. Начните с буквы или цифры, без пробелов и двух точек подряд.",
    invalid:
      "Файл не отправлен. Выберите PDF размером не более 16 МиБ и проверьте допустимые символы имени, указанные выше.",
    file: "PDF-файл",
    action: "Проверить приватность и загрузить",
    working: "Проверяем файл и хранилище…",
    error:
      "Загрузка не одобрена. Товар не опубликован. Перед повтором попросите администратора проверить хранилище: объект уже может существовать.",
    done: "Файл проверен на настроенном адресе хранилища. Сохраните описание для проверки; оно не разрешает публикацию.",
    limits:
      "Проверяется доступ по подписи и отказ без подписи только на этом адресе. Проверка не подтверждает все правила бакета, CDN или другие публичные адреса. Проверки размера и маркеров начала и конца PDF не подтверждают безопасность документа, качество содержания или права.",
    back: "Вернуться в магазин",
    receipt: "Описание файла и ограниченный результат проверки",
  },
  de: {
    title: "Privater PDF-Speicher",
    intro:
      "Laden Sie eine geprüfte PDF-Datei in den konfigurierten privaten Speicher hoch. Dies veröffentlicht kein Angebot und aktiviert keine Zahlung. Höchstens 16 MiB. Der Dateiname darf nur ASCII-Zeichen A-Z, a-z, 0-9, Punkte, Unterstriche und Bindestriche enthalten und muss auf .pdf enden. Beginnen Sie mit einem Buchstaben oder einer Ziffer; keine Leerzeichen oder aufeinanderfolgenden Punkte.",
    invalid:
      "Die Datei wurde nicht gesendet. Wählen Sie eine PDF-Datei mit höchstens 16 MiB und prüfen Sie die oben erlaubten Zeichen im Dateinamen.",
    file: "PDF-Datei",
    action: "Privatsphäre prüfen und hochladen",
    working: "Datei und Speicher werden geprüft…",
    error:
      "Der Upload wurde nicht freigegeben. Kein Produkt wurde veröffentlicht. Lassen Sie vor einem erneuten Versuch den Speicher prüfen: Das Objekt könnte bereits vorhanden sein.",
    done: "Die Datei wurde am konfigurierten Speicherendpunkt geprüft. Bewahren Sie die Angaben zur Prüfung auf; sie erlauben keine Veröffentlichung.",
    limits:
      "Die Prüfung erfasst signierten Zugriff und die Ablehnung anonymer Anfragen nur an diesem Endpunkt. Sie bestätigt nicht sämtliche Bucket-Regeln, CDNs oder weitere öffentliche Adressen. Dateigröße sowie PDF-Anfangs- und Endmarkierungen belegen weder Dateisicherheit noch Inhaltsqualität oder Rechte.",
    back: "Zurück zum Shop",
    receipt: "Dateibeschreibung und begrenztes Prüfprotokoll",
  },
  es: {
    title: "Almacenamiento privado de PDF",
    intro:
      "Sube un PDF revisado al almacenamiento privado configurado. Esto no publica una oferta ni activa pagos. Máximo 16 MiB. Usa solo caracteres ASCII A-Z, a-z, 0-9, puntos, guiones bajos o guiones en un nombre que termine en .pdf. Empieza por una letra o cifra; sin espacios ni puntos consecutivos.",
    invalid:
      "El archivo no se ha enviado. Elige un PDF de hasta 16 MiB y comprueba los caracteres permitidos del nombre indicados arriba.",
    file: "Archivo PDF",
    action: "Verificar privacidad y subir",
    working: "Verificando el archivo y el almacenamiento…",
    error:
      "La carga no se ha aprobado. No se ha publicado ningún producto. Antes de reintentar, pide que se revise el almacenamiento: el objeto podría existir.",
    done: "Archivo verificado en el punto de acceso configurado. Conserva estos datos para revisión; no autorizan la publicación.",
    limits:
      "La prueba comprueba el acceso firmado y el rechazo anónimo solo en este punto. No certifica todas las reglas del bucket, CDN u otras direcciones públicas. El tamaño y los marcadores de inicio y final del PDF no prueban la seguridad del documento, su calidad ni los derechos.",
    back: "Volver a la tienda",
    receipt: "Descripción del archivo y verificación limitada",
  },
} as const;
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  );
const style =
  "body{font:17px/1.6 system-ui;background:#142735;color:#fcfaf5;margin:0}main{max-width:76ch;margin:auto;padding:24px}a{color:#f1ce7b}label,input,button{display:block;margin:18px 0}input,button{font:inherit;max-width:100%}button{padding:10px 18px}pre{white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid #b69a62;padding:16px}:focus-visible{outline:3px solid #f1ce7b}";
export const shopAssetsCsp = `default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'sha256-${createHash("sha256").update(style).digest("base64")}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export function renderShopAssets(locale: ShopLanguage) {
  const c = copy[locale];
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(c.title)}</title><style>${style}</style><script type="module" src="/shop/owner/assets/client.js"></script></head><body><main><nav>${(["ru", "en", "de", "es"] as const).map(l => `<a href="?lang=${l}" lang="${l}">${l.toUpperCase()}</a>`).join(" · ")}</nav><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p><p>${esc(c.limits)}</p><form id="upload"><label>${esc(c.file)}<input type="file" name="pdf" accept="application/pdf,.pdf" required></label><button type="submit">${esc(c.action)}</button></form><p id="status" role="status" aria-live="polite" data-invalid="${esc(c.invalid)}" data-working="${esc(c.working)}" data-error="${esc(c.error)}" data-done="${esc(c.done)}"></p><h2>${esc(c.receipt)}</h2><pre id="receipt" tabindex="0"></pre><a href="/shop?lang=${locale}">${esc(c.back)}</a></main></body></html>`;
}
export const shopAssetsClient = `const form=document.getElementById('upload'),status=document.getElementById('status'),receipt=document.getElementById('receipt');let busy=false;form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const file=form.elements.pdf.files[0];receipt.textContent='';if(!file||file.size<16||file.size>16777216||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,106}\\.pdf$/i.test(file.name)||file.name.includes('..')){status.textContent=status.dataset.invalid;return;}busy=true;const button=form.querySelector('button');button.disabled=true;status.textContent=status.dataset.working;try{const bytes=await file.arrayBuffer(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');const response=await fetch('/api/shop/owner/assets',{method:'POST',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/pdf','X-Shop-Filename':file.name,'X-Shop-SHA256':hash},body:bytes});if(!response.ok)throw Error();const result=await response.json();if(!result.asset||result.asset.sha256!==hash||result.asset.filename!==file.name||result.asset.bytes!==file.size||result.verification?.publicationApproved!==false)throw Error();receipt.textContent=JSON.stringify(result,null,2);status.textContent=status.dataset.done;}catch{status.textContent=status.dataset.error;}finally{busy=false;button.disabled=false;}});`;
