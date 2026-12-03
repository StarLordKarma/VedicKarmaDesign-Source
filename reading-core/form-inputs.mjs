// Website-language formats; no browser/OS date widget or validation messages.
export const FORM_INPUT_COPY={
 en:{datePlaceholder:'MM/DD/YYYY',timePlaceholder:'HH:mm',monthPlaceholder:'MM/YYYY',dateHint:'Month/day/year, for example 04/12/1990.',timeHint:'24-hour time, for example 14:30.',monthHint:'Month/year, for example 10/2026.',required:'Complete this field.',email:'Enter a valid email address.',invalid:'Check this field.',dateError:'Enter a valid date as MM/DD/YYYY.',timeError:'Enter a valid 24-hour time as HH:mm.',monthError:'Enter a valid month as MM/YYYY.'},
 ru:{datePlaceholder:'ДД.ММ.ГГГГ',timePlaceholder:'ЧЧ:ММ',monthPlaceholder:'ММ.ГГГГ',dateHint:'День.месяц.год, например 12.04.1990.',timeHint:'Время в 24-часовом формате, например 14:30.',monthHint:'Месяц.год, например 10.2026.',required:'Заполните это поле.',email:'Введите корректный email.',invalid:'Проверьте это поле.',dateError:'Введите корректную дату в формате ДД.ММ.ГГГГ.',timeError:'Введите время в 24-часовом формате ЧЧ:ММ.',monthError:'Введите месяц в формате ММ.ГГГГ.'},
 es:{datePlaceholder:'DD/MM/AAAA',timePlaceholder:'HH:mm',monthPlaceholder:'MM/AAAA',dateHint:'Día/mes/año, por ejemplo 12/04/1990.',timeHint:'Hora de 24 horas, por ejemplo 14:30.',monthHint:'Mes/año, por ejemplo 10/2026.',required:'Completa este campo.',email:'Introduce un correo electrónico válido.',invalid:'Revisa este campo.',dateError:'Introduce una fecha válida como DD/MM/AAAA.',timeError:'Introduce una hora válida de 24 horas como HH:mm.',monthError:'Introduce un mes válido como MM/AAAA.'},
 de:{datePlaceholder:'TT.MM.JJJJ',timePlaceholder:'HH:mm',monthPlaceholder:'MM.JJJJ',dateHint:'Tag.Monat.Jahr, zum Beispiel 12.04.1990.',timeHint:'24-Stunden-Zeit, zum Beispiel 14:30.',monthHint:'Monat.Jahr, zum Beispiel 10.2026.',required:'Bitte dieses Feld ausfüllen.',email:'Bitte eine gültige E-Mail-Adresse eingeben.',invalid:'Bitte dieses Feld prüfen.',dateError:'Bitte ein gültiges Datum als TT.MM.JJJJ eingeben.',timeError:'Bitte eine gültige 24-Stunden-Zeit als HH:mm eingeben.',monthError:'Bitte einen gültigen Monat als MM.JJJJ eingeben.'}
};
export function parseDateInput(value,locale='en'){
 const s=String(value).trim();let y,m,d;let a=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(a)[,y,m,d]=a;else{a=s.match(locale==='ru'||locale==='de'?/^(\d{2})\.(\d{2})\.(\d{4})$/:/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!a)return null;[,d,m,y]=a;if(locale==='en')[m,d]=[d,m];}
 y=Number(y);m=Number(m);d=Number(d);if(y<1000||y>9999||m<1||m>12||d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate())return null;
 return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
export function formatDateInput(iso,locale='en'){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return '';const[y,m,d]=iso.split('-');return locale==='en'?`${m}/${d}/${y}`:locale==='es'?`${d}/${m}/${y}`:`${d}.${m}.${y}`;}
export function parseTimeInput(value){const s=String(value).trim();const a=s.match(/^(\d{2}):(\d{2})$/);return a&&Number(a[1])<24&&Number(a[2])<60?s:null;}
export function parseMonthInput(value,locale='en'){const s=String(value).trim();let a=s.match(/^(\d{4})-(\d{2})$/);let y,m;if(a)[,y,m]=a;else{a=s.match(locale==='ru'||locale==='de'?/^(\d{2})\.(\d{4})$/:/^(\d{2})\/(\d{4})$/);if(!a)return null;[,m,y]=a;}return Number(y)>=1000&&Number(y)<=9999&&Number(m)>=1&&Number(m)<=12?`${y}-${m}`:null;}
export function formatMonthInput(iso,locale='en'){const[y,m]=iso.split('-');return m?`${m}${locale==='ru'||locale==='de'?'.':'/'}${y}`:'';}
export function parseDecimalInput(value){const s=String(value).trim();return /^[+-]?\d+(?:[.,]\d+)?$/.test(s)&&Number.isFinite(Number(s.replace(',','.')))?Number(s.replace(',','.')):null;}
export function dateInputAttributes(kind,locale,value=''){
 const t=FORM_INPUT_COPY[locale]||FORM_INPUT_COPY.en;const display=kind==='date'?formatDateInput(value,locale):kind==='month'?formatMonthInput(value,locale):value;
 return `type="text" inputmode="text" data-date-kind="${kind}" autocomplete="off" placeholder="${t[kind+'Placeholder']}" title="${t[kind+'Hint']}" value="${display}"`;
}
export function validateLocalizedForm(form,locale='en'){
 const t=FORM_INPUT_COPY[locale]||FORM_INPUT_COPY.en;
 for(const field of form.querySelectorAll('input,select,textarea')){
  field.removeAttribute('aria-invalid');if(field.disabled||field.closest('[hidden]')||['submit','button','hidden'].includes(field.type))continue;
  let message='';const value=field.value.trim(),kind=field.dataset.dateKind;
  if(field.required&&(field.type==='checkbox'?!field.checked:!value))message=t.required;
  else if(value&&kind){const parsed=kind==='date'?parseDateInput(value,locale):kind==='time'?parseTimeInput(value):parseMonthInput(value,locale);if(!parsed||(field.dataset.min&&parsed<field.dataset.min)||(field.dataset.max&&parsed>field.dataset.max))message=t[kind+'Error'];}
  else if(value&&field.dataset.numberKind){const parsed=parseDecimalInput(value);if(parsed===null||parsed<Number(field.dataset.min)||parsed>Number(field.dataset.max))message=t.invalid;}
  else if(field.type==='email'&&value&&field.validity.typeMismatch)message=t.email;
  else if((field.minLength>0&&value&&value.length<field.minLength)||(field.maxLength>0&&value.length>field.maxLength)||!field.validity.valid)message=t.invalid;
  if(message){field.setAttribute('aria-invalid','true');field.focus();return {field,message};}
 }
 return null;
}
