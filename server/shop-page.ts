import {
  SHOP_COUNTRY_CODES,
  EUROPE_MARKET_EXCLUSIONS,
  EUROPE_MARKET_POLICY_ID,
} from "../shared/shop-market-policy";
import type { Express } from "express";
import { shopLanguage, type ShopLanguage } from "../shared/shop-contract";
import {
  shopCheckoutCopy,
  shopOwnerCopy,
  shopOwnerAccessCopy,
  shopOwnerRecoveryCopy,
} from "../shared/shop-copy";
import { shopRequestOwner } from "./shop-routes";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    ch =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ]!
  );
export function renderShopCheckoutPage(
  locale: ShopLanguage,
  mode: "buy" | "order",
  reference: string
): string {
  const c = shopCheckoutCopy[locale];
  const check = (name: string, label: string) =>
    `<label class="consent"><input type="checkbox" name="${name}" required><span>${esc(label)}</span></label>`;
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${esc(c.title)} · Karma Life Design</title><link rel="stylesheet" href="/shop/assets/checkout.css"><script src="/shop/assets/checkout.js" defer></script></head><body data-mode="${mode}" data-reference="${esc(reference)}" data-locale="${locale}"><main><a href="/shop?lang=${locale}">${esc(c.back)}</a><h1>${esc(c.title)}</h1><p id="notice" role="status" aria-live="polite">${esc(c.loading)}</p><section id="details" hidden><h2 id="product-title"></h2><p id="description"></p><dl id="snapshot"></dl></section><form id="purchase" hidden><label>${esc(c.email)}<input type="email" name="buyerEmail" autocomplete="email" required maxlength="320"></label><fieldset id="market" hidden><legend>${esc(c.marketTitle)}</legend><p>${esc(c.marketNotice)}</p><label>${esc(c.marketCountry)}<select id="market-country" name="buyerCountry" required disabled></select></label><p id="market-blocked" role="status" aria-live="polite" hidden>${esc(c.marketBlocked)}</p><label class="consent"><input type="checkbox" name="marketDeclaration" required disabled><span>${esc(c.marketDeclaration)}</span></label></fieldset><fieldset><legend>${esc(c.conditions)}</legend><section id="legal-details"></section>${check("termsAccepted", c.terms)}${check("privacyAccepted", c.privacy)}${check("immediateDelivery", c.early)}${check("withdrawalAcknowledged", c.withdrawal)}<p>${esc(c.rights)}</p></fieldset><fieldset id="methods"><legend>${esc(c.method)}</legend><div id="method-options"></div></fieldset><section id="card-notice" hidden><p>${esc(c.cardNotice)}</p>${check("cardViaCryptoAccepted", c.cardConsent)}</section><p id="unsupported-methods">${esc(c.unsupported)}</p><button id="place-order" type="submit" disabled>${esc(c.place)}</button></form><section id="order" hidden><h2>${esc(c.status)}</h2><p id="state"></p><section id="order-legal"></section><p>${esc(c.rights)}</p><button id="refresh" type="button">${esc(c.refresh)}</button><section id="gateway" hidden><p>${esc(c.cardNotice)}</p><a id="provider-link" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(c.openProvider)}</a></section><p id="settlement-review" hidden>${esc(c.settlementReview)}</p><section id="invoice" hidden><h2>${esc(c.invoice)}</h2><p>${esc(c.invoiceNote)}</p><dl id="payment-details"></dl><label>${esc(c.network)}<select id="network"></select></label><p>${esc(c.signNote)}</p><button id="connect" type="button">${esc(c.connect)}</button><p id="binding"></p><p>${esc(c.transferNote)}</p><button id="pay-wallet" type="button" disabled>${esc(c.payWallet)}</button><label>${esc(c.tx)}<input id="tx" autocomplete="off" spellcheck="false" maxlength="128"></label><button id="verify" type="button" disabled>${esc(c.verify)}</button><p>${esc(c.pending)}</p></section><section id="files"><h2>${esc(c.files)}</h2><ul id="file-list"></ul><p id="no-files">${esc(c.noFiles)}</p></section><p>${esc(c.private)}</p></section><noscript><p>${esc(c.unavailable)}</p></noscript></main></body></html>`;
}

export function renderShopOwnerPage(locale: ShopLanguage): string {
  const c = shopOwnerCopy[locale],
    access = shopOwnerAccessCopy[locale];
  const names = { en: "English", ru: "Русский", es: "Español", de: "Deutsch" };
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${esc(c.title)}</title><link rel="stylesheet" href="/shop/assets/checkout.css"><script src="/shop/assets/checkout.js" defer></script></head><body data-mode="owner" data-reference="owner" data-locale="${locale}"><main><nav aria-label="${esc(c.language)}">${Object.entries(
    names
  )
    .map(
      ([lang, name]) =>
        `<a href="/shop/owner/review?lang=${lang}" lang="${lang}"${lang === locale ? ' aria-current="page"' : ""}>${name}</a>`
    )
    .join(
      " · "
    )}</nav><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p><p id="notice" role="status" aria-live="polite">${esc(c.loading)}</p><section aria-labelledby="owner-lookup-title"><h2 id="owner-lookup-title">${esc(access.title)}</h2><form id="owner-lookup"><label>${esc(c.order)}<input id="owner-lookup-id" autocomplete="off" required maxlength="36"></label><button type="submit" disabled>${esc(access.lookup)}</button></form><section id="owner-order-result"></section></section><button id="owner-refresh" type="button">${esc(c.refresh)}</button><section id="owner-orders"></section></main></body></html>`;
}

// Served as a same-origin external script; server/catalog text enters the DOM as text only.
export const shopCheckoutScript =
  `"use strict";const COPY=${JSON.stringify(shopCheckoutCopy)},OWNERCOPY=${JSON.stringify(shopOwnerCopy)},ACCESSCOPY=${JSON.stringify(shopOwnerAccessCopy)},RECOVERYCOPY=${JSON.stringify(shopOwnerRecoveryCopy)},COUNTRIES=${JSON.stringify(SHOP_COUNTRY_CODES)},EXCLUDED=${JSON.stringify(EUROPE_MARKET_EXCLUSIONS)},MARKETID=${JSON.stringify(EUROPE_MARKET_POLICY_ID)};` +
  String.raw`
(()=>{
 const body=document.body,locale=body.dataset.locale,c=COPY[locale],reference=body.dataset.reference,mode=body.dataset.mode;
 if(!c)return;
 const $=id=>document.getElementById(id),notice=$('notice'),form=$('purchase'); let product=null,order=null,legal=null,txSubmitted=false,capabilities={};
 if(mode==='owner'){
  const o=OWNERCOPY[locale],queue=$('owner-orders');
  const node=(tag,text)=>{const item=document.createElement(tag);if(text!==undefined)item.textContent=String(text);return item;};
  const dateText=value=>{if(value===undefined||value===null||value==='')return o.unverified;const input=typeof value==='number'||(typeof value==='string'&&/^[0-9]{13}$/.test(value))?Number(value):value,date=new Date(input);return Number.isFinite(date.getTime())?date.toLocaleString(locale,{timeZoneName:'short'}):o.unverified;};
  const usdc=value=>typeof value==='string'&&/^[1-9][0-9]{0,40}$/.test(value)?(BigInt(value)/1000000n).toString()+'.'+(BigInt(value)%1000000n).toString().padStart(6,'0')+' USDC':o.unverified;
  async function loadQueue(){const result=await api('/api/shop/owner/reviews');queue.replaceChildren();if(!Array.isArray(result.orders))throw Error('queue');message(result.orders.length?'':o.empty);for(const item of result.orders){const article=node('article'),title=node('h2',item.title),dl=node('dl');pair(dl,o.order,item.orderId);pair(dl,o.product,item.sku);pair(dl,o.edition,item.edition);pair(dl,o.gross,money(item));pair(dl,o.incoming,usdc(item.receipt?.incomingMicroUsdc));pair(dl,o.net,usdc(item.receipt?.merchantMicroUsdc));pair(dl,o.method,c.methods[item.method]||item.method);pair(dl,o.buyer,item.buyerEmail);pair(dl,o.received,dateText(item.receipt?.receivedAt));pair(dl,o.txIn,item.receipt?.txidIn||o.unverified);pair(dl,o.txOut,item.receipt?.txidOut||o.unverified);pair(dl,o.hash,item.reviewHash);const files=node('ul');for(const asset of item.assets||[])files.append(node('li',asset.filename+' · '+asset.mime+' · '+asset.bytes));const decision=node('form'),typedLabel=node('label',o.typed),typed=node('input');typed.required=true;typed.autocomplete='off';typedLabel.append(typed);const noteLabel=node('label',o.note),note=node('textarea');note.required=true;note.minLength=10;note.maxLength=1000;noteLabel.append(note);const ackLabel=node('label'),ack=node('input');ack.type='checkbox';ack.required=true;ackLabel.className='consent';ackLabel.append(ack,node('span',o.ack));const submit=node('button',o.accept);submit.type='submit';submit.disabled=true;const validReceipt=item.state==='received_review'&&legalReady(item.legal)&&Array.isArray(item.assets)&&item.assets.length>0&&usdc(item.receipt?.merchantMicroUsdc)!==o.unverified&&usdc(item.receipt?.incomingMicroUsdc)!==o.unverified&&BigInt(item.receipt.merchantMicroUsdc)<=BigInt(item.receipt.incomingMicroUsdc);const reviewValid=typeof item.reviewHash==='string'&&/^[a-f0-9]{64}$/.test(item.reviewHash);const enabled=()=>validReceipt&&reviewValid&&typed.value===item.orderId&&ack.checked&&note.value.trim().length>=10&&note.value.trim().length<=1000;decision.addEventListener('input',()=>{submit.disabled=!enabled();});decision.addEventListener('submit',async event=>{event.preventDefault();if(!enabled()||!decision.reportValidity())return;submit.disabled=true;try{await api('/api/shop/owner/orders/'+encodeURIComponent(item.orderId)+'/accept',{typedOrderId:typed.value,reviewHash:item.reviewHash,checked:ack.checked,note:note.value.trim()});await loadQueue();message(o.saved);}catch{message(o.failed);}});decision.append(typedLabel,noteLabel,ackLabel,submit);article.append(title,dl,node('p',item.legal?.conditions||''),node('h3',o.assets),files,decision);queue.append(article);}}
  const a=ACCESSCOPY[locale],r=RECOVERYCOPY[locale],lookupForm=$('owner-lookup'),lookupInput=$('owner-lookup-id'),lookupResult=$('owner-order-result'),uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  async function lookupOrder(id){lookupResult.replaceChildren();const item=await api('/api/shop/owner/orders/'+encodeURIComponent(id));if(item.orderId!==id)throw Error('order');const title=node('h3',item.title),dl=node('dl');pair(dl,o.order,item.orderId);pair(dl,o.product,item.sku);pair(dl,o.edition,item.edition);pair(dl,o.gross,money(item));pair(dl,o.method,c.methods[item.method]||item.method);pair(dl,o.buyer,item.buyerEmail);pair(dl,a.state,c.states[item.state]||o.unverified);const accessDeadline=Date.parse(item.access?.expiresAt||''),accessState=item.access?.state==='active'?(Number.isFinite(accessDeadline)?(accessDeadline>Date.now()?'active':'expired'):null):item.access?.state;pair(dl,a.access,a.states[accessState]||o.unverified);pair(dl,a.until,dateText(item.access?.expiresAt));pair(dl,o.hash,item.reviewHash);const files=node('ul');for(const asset of item.assets||[])files.append(node('li',asset.filename+' · '+asset.mime+' · '+asset.bytes));const history=node('ul');for(const entry of item.accessRevocations||[])history.append(node('li',a.actor+': '+entry.actorId+' · '+dateText(entry.at)+' · '+entry.note));lookupResult.append(title,dl,node('p',item.legal?.conditions||''),node('h4',o.assets),files,node('h4',a.history),history,node('p',a.notice));
   const decision=node('form'),typedLabel=node('label',o.typed),typed=node('input');typed.required=true;typed.autocomplete='off';typedLabel.append(typed);const noteLabel=node('label',o.note),note=node('textarea');note.required=true;note.minLength=10;note.maxLength=1000;noteLabel.append(note);const ackLabel=node('label'),ack=node('input');ack.type='checkbox';ack.required=true;ackLabel.className='consent';ackLabel.append(ack,node('span',a.ack));const submit=node('button',a.action);submit.type='submit';submit.disabled=true;const eligible=item.state==='paid'&&item.access?.state==='active'&&new Date(item.access.expiresAt).getTime()>Date.now()&&typeof item.reviewHash==='string'&&/^[a-f0-9]{64}$/.test(item.reviewHash);const enabled=()=>eligible&&typed.value===item.orderId&&ack.checked&&note.value.trim().length>=10&&note.value.trim().length<=1000;decision.addEventListener('input',()=>{submit.disabled=!enabled();});decision.addEventListener('submit',async event=>{event.preventDefault();if(!enabled()||!decision.reportValidity())return;submit.disabled=true;try{await api('/api/shop/owner/orders/'+encodeURIComponent(item.orderId)+'/revoke',{typedOrderId:typed.value,reviewHash:item.reviewHash,checked:ack.checked,note:note.value.trim()});await lookupOrder(item.orderId);message(a.saved);}catch{message(a.failed);}});decision.dataset.action='revoke';decision.append(typedLabel,noteLabel,ackLabel,submit);lookupResult.append(decision);
   if(['card','apple_pay','google_pay'].includes(item.method)&&item.receiptVerification?.pending===true&&item.receiptVerification?.verified!==true&&['waiting','expired'].includes(item.state)){
    const retry=node('form');retry.dataset.action='recheck';const typedLabel=node('label',o.typed),typed=node('input');typed.required=true;typed.autocomplete='off';typedLabel.append(typed);const noteLabel=node('label',o.note),note=node('textarea');note.required=true;note.minLength=10;note.maxLength=1000;noteLabel.append(note);const ackLabel=node('label'),ack=node('input');ack.type='checkbox';ack.required=true;ackLabel.className='consent';ackLabel.append(ack,node('span',r.ack));const submit=node('button',r.action);submit.type='submit';submit.disabled=true;const enabled=()=>typeof item.reviewHash==='string'&&/^[a-f0-9]{64}$/.test(item.reviewHash)&&typed.value===item.orderId&&ack.checked&&note.value.trim().length>=10&&note.value.trim().length<=1000;retry.addEventListener('input',()=>{submit.disabled=!enabled();});retry.addEventListener('submit',async event=>{event.preventDefault();if(!enabled()||!retry.reportValidity())return;submit.disabled=true;try{await api('/api/shop/owner/orders/'+encodeURIComponent(item.orderId)+'/recheck',{typedOrderId:typed.value,reviewHash:item.reviewHash,checked:ack.checked,note:note.value.trim()});await lookupOrder(item.orderId);await loadQueue();message(r.saved);}catch{message(r.failed);}});retry.append(node('h4',r.title),node('p',r.notice),typedLabel,noteLabel,ackLabel,submit);lookupResult.append(retry);
   }

  }
  lookupForm.addEventListener('input',()=>{lookupForm.querySelector('button').disabled=!uuid.test(lookupInput.value.trim());});lookupForm.addEventListener('submit',async event=>{event.preventDefault();const id=lookupInput.value.trim().toLowerCase();if(!uuid.test(id))return;lookupForm.querySelector('button').disabled=true;try{await lookupOrder(id);message('');}catch{message(a.missing);}finally{lookupForm.querySelector('button').disabled=!uuid.test(lookupInput.value.trim());}});
  $('owner-refresh').addEventListener('click',()=>loadQueue().catch(()=>message(o.unavailable)));loadQueue().catch(()=>message(o.unavailable));return;
 }
 const requestKey=crypto.randomUUID();
 const countryLabels=new Map(),countryFormatter=(()=>{try{return new Intl.DisplayNames([locale],{type:'region'});}catch{return null;}})();
 function message(text){notice.textContent=text;}
 async function api(path,body){const r=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});if(!r.ok)throw Error('request');return r.json();}
 function pair(target,label,value){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value);target.append(dt,dd);}
 function money(item){return new Intl.NumberFormat(locale,{style:'currency',currency:item.currency}).format(item.priceCents/100);}
 function safeLocal(path,prefix){if(typeof path!=='string'||!path.startsWith(prefix)||path.startsWith('//')||path.includes('\\'))return null;const url=new URL(path,location.origin);return url.origin===location.origin?url.pathname+url.search:null;}
 function details(item){$('details').hidden=false;$('product-title').textContent=item.title;$('description').textContent=item.description||'';const dl=$('snapshot');dl.replaceChildren();pair(dl,c.product,item.sku);if(item.edition)pair(dl,c.edition,item.edition);pair(dl,c.format,c.formats[item.format]||item.format);pair(dl,c.contentLanguage,c.languages[item.contentLocale]||item.contentLocale);pair(dl,c.total,money(item));if(item.buyerCountry)pair(dl,c.marketCountry,countryName(item.buyerCountry));if(Number.isSafeInteger(item.legal?.downloadHours))pair(dl,c.downloadWindow,item.legal.downloadHours);if(item.state==='paid'&&item.expiresAt)pair(dl,c.accessUntil,new Date(item.expiresAt).toLocaleString(locale));}
 function legalReady(value){return value&&typeof value.sellerName==='string'&&value.sellerName.trim()&&typeof value.sellerContact==='string'&&value.sellerContact.trim()&&typeof value.conditions==='string'&&value.conditions.trim()&&value.immediateDeliveryEligible===true&&Number.isSafeInteger(value.downloadHours)&&value.downloadHours>=1&&value.downloadHours<=87600&&['standard','early-digital-content'].includes(value.consentProfile)&&(value.marketPolicy===undefined||(value.marketPolicy&&value.marketPolicy.id===MARKETID&&Object.keys(value.marketPolicy).length===1))&&safeLocal(value.termsUrl,'/')&&safeLocal(value.privacyUrl,'/');}
 function countryName(code){if(!countryLabels.has(code)){try{countryLabels.set(code,countryFormatter?.of(code)||code);}catch{countryLabels.set(code,code);}}return countryLabels.get(code);}
 function marketReady(){return !legal?.marketPolicy||(legal.marketPolicy.id===MARKETID&&COUNTRIES.includes(form.elements.buyerCountry.value)&&!EXCLUDED.includes(form.elements.buyerCountry.value)&&form.elements.marketDeclaration.checked);}
 function setupMarket(){const required=!!legal.marketPolicy,select=form.elements.buyerCountry,check=form.elements.marketDeclaration;$('market').hidden=!required;select.disabled=!required;check.disabled=!required;check.checked=false;select.replaceChildren();if(!required)return;const initial=document.createElement('option');initial.value='';initial.textContent=c.marketChoose;select.append(initial);for(const code of [...COUNTRIES].sort((a,b)=>countryName(a).localeCompare(countryName(b),locale))){const option=document.createElement('option');option.value=code;option.textContent=countryName(code)+' ['+code+']'+(EXCLUDED.includes(code)?' - '+c.marketExcluded:'');select.append(option);}select.value='';}
 function marketState(){const code=form.elements.buyerCountry.value;$('market-blocked').hidden=!legal?.marketPolicy||!code||!EXCLUDED.includes(code);}
 function link(parent,text,url){const a=document.createElement('a');a.textContent=text;a.href=url;parent.append(a);}
 async function loadBuy(){const catalog=await api('/api/shop/catalog?lang='+encodeURIComponent(locale));product=catalog.products.find(item=>item.sku===reference);capabilities=catalog.capabilities||{};if(!product||!['crypto','card','apple_pay','google_pay'].some(method=>capabilities[method]===true)){message(c.unavailable);return;}details(product);legal=product.legal; if(!legalReady(legal)){message(c.sellerPending);return;}const target=$('legal-details');const seller=document.createElement('p');seller.textContent=legal.sellerName+' · '+legal.sellerContact;const conditions=document.createElement('p');conditions.textContent=legal.conditions;target.append(seller,conditions);link(target,c.termsLink,safeLocal(legal.termsUrl,'/'));target.append(document.createElement('br'));link(target,c.privacyLink,safeLocal(legal.privacyUrl,'/'));for(const name of ['immediateDelivery','withdrawalAcknowledged']){const field=form.elements[name],early=legal.consentProfile==='early-digital-content';field.closest('label').hidden=!early;field.required=early;field.disabled=!early;field.checked=false;}const choices=$('method-options');choices.replaceChildren();for(const method of ['crypto','card','apple_pay','google_pay']){if(capabilities[method]!==true)continue;const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');input.type='radio';input.name='paymentMethod';input.value=method;input.required=true;text.textContent=c.methods[method];label.append(input,text);choices.append(label);}$('unsupported-methods').textContent=['card','apple_pay','google_pay'].some(method=>capabilities[method]===true)?c.providerAvailability:c.unsupported;form.hidden=false;setupMarket();updateMethod();message('');updateSubmit();}
 function selectedMethod(){return form.querySelector('input[name=paymentMethod]:checked')?.value;}
 function updateMethod(){const card=!!selectedMethod()&&selectedMethod()!=='crypto';$('card-notice').hidden=!card;const check=form.elements.cardViaCryptoAccepted;check.disabled=!card;check.required=card;check.checked=false;}
 form.addEventListener('change',e=>{if(e.target.name==='paymentMethod')updateMethod();if(e.target.name==='buyerCountry')form.elements.marketDeclaration.checked=false;marketState();updateSubmit();});
 function updateSubmit(){$('place-order').disabled=!product||!legalReady(legal)||!marketReady()||!form.checkValidity();}
 form.addEventListener('input',updateSubmit);
 form.addEventListener('submit',async e=>{e.preventDefault();if(!product||!legalReady(legal)||!marketReady()||!form.reportValidity())return;$('place-order').disabled=true;try{const input={requestKey,sku:product.sku,edition:product.edition,locale,buyerEmail:form.elements.buyerEmail.value,expectedPriceCents:product.priceCents,method:selectedMethod(),...(legal.marketPolicy?{buyerCountry:form.elements.buyerCountry.value}:{}),consents:{...(legal.marketPolicy?{marketDeclaration:form.elements.marketDeclaration.checked}:{}),termsVersion:product.termsVersion,privacyVersion:product.privacyVersion,termsAccepted:form.elements.termsAccepted.checked,privacyAccepted:form.elements.privacyAccepted.checked,immediateDelivery:form.elements.immediateDelivery.checked,withdrawalAcknowledged:form.elements.withdrawalAcknowledged.checked,cardViaCryptoAccepted:form.elements.cardViaCryptoAccepted.checked}};const created=await api('/api/shop/orders',input);const next=safeLocal(created.checkoutUrl,'/shop/pay/');if(!next)throw Error('redirect');location.assign(next+'?lang='+encodeURIComponent(locale));}catch{message(c.error);updateSubmit();}});
 async function loadOrder(){order=await api('/api/shop/orders/'+encodeURIComponent(reference));details(order);const summary=$('order-legal');summary.replaceChildren();if(legalReady(order.legal)){const seller=document.createElement('p');seller.textContent=order.legal.sellerName+' · '+order.legal.sellerContact;const conditions=document.createElement('p');conditions.textContent=order.legal.conditions;summary.append(seller,conditions);link(summary,c.termsLink,safeLocal(order.legal.termsUrl,'/'));summary.append(document.createElement('br'));link(summary,c.privacyLink,safeLocal(order.legal.privacyUrl,'/'));}$('order').hidden=false;$('state').textContent=c.states[order.state]||c.pending;message('');const files=$('file-list');files.replaceChildren();if(order.state==='paid'&&Array.isArray(order.files))for(const file of order.files){const href=safeLocal(file.downloadUrl,'/api/shop/download/');if(!href)continue;const li=document.createElement('li');link(li,c.download+': '+file.filename+' ('+file.bytes+' bytes)',href);files.append(li);}$('no-files').hidden=files.children.length>0;
 const card=['card','apple_pay','google_pay'].includes(order.payment?.method),gateway=$('gateway'),providerLink=$('provider-link');gateway.hidden=true;providerLink.removeAttribute('href');if(card&&order.state==='waiting'&&legalReady(order.legal)&&order.payment?.gatewayUrl){try{const url=new URL(order.payment.gatewayUrl);if(url.origin==='https://pay.riskpay.biz'&&!url.username&&!url.password){providerLink.href=url.href;gateway.hidden=false;}}catch{}}$('settlement-review').hidden=!(card&&['received_review','manual_review'].includes(order.payment?.state));
 const intent=order.payment?.intent,active=order.payment?.method==='crypto'&&order.state==='waiting'&&legalReady(order.legal)&&intent&&Number(intent.deadline)*1000>Date.now();$('invoice').hidden=!active;if(!active)return;const dl=$('payment-details');dl.replaceChildren();const select=$('network'),prior=select.value;select.replaceChildren();for(const option of [...(intent.options||[]),...(intent.tron?[{network:'tron'}]:[])]){const node=document.createElement('option');node.value=option.network;node.textContent=option.network;select.append(node);}if(order.binding)select.value=order.binding.network;else if([...select.options].some(o=>o.value===prior))select.value=prior;select.disabled=!!order.binding;$('binding').textContent=order.binding?c.bound+': '+order.binding.payer:'';$('connect').disabled=!!order.binding;$('verify').disabled=!order.binding;$('pay-wallet').disabled=!order.binding||txSubmitted;updateInvoice();}
 function updateInvoice(){const intent=order?.payment?.intent;if(!intent)return;const network=$('network').value,transfer=order.payment.transfers?.find(item=>item.network===network),dl=$('payment-details');dl.replaceChildren();pair(dl,c.recipient,network==='tron'?intent.tron?.recipient:intent.recipient);pair(dl,c.amount,String(intent.amount)+' '+(transfer?.tokenSymbol||'USDT'));pair(dl,c.expires,new Date(Number(intent.deadline)*1000).toLocaleString(locale));}
 $('network').addEventListener('change',updateInvoice);
 $('refresh').addEventListener('click',()=>loadOrder().catch(()=>message(c.error)));
 $('connect').addEventListener('click',async()=>{const button=$('connect');button.disabled=true;try{const network=$('network').value;let payer,sign;if(network==='tron'){const provider=window.tronLink; if(!provider||!window.tronWeb?.trx?.signMessageV2)throw Error('wallet');await provider.request({method:'tron_requestAccounts'});payer=window.tronWeb.defaultAddress.base58;sign=message=>window.tronWeb.trx.signMessageV2(message);}else{if(!window.ethereum?.request)throw Error('wallet');const accounts=await window.ethereum.request({method:'eth_requestAccounts'});payer=accounts[0];sign=message=>window.ethereum.request({method:'personal_sign',params:['0x'+Array.from(new TextEncoder().encode(message)).map(byte=>byte.toString(16).padStart(2,'0')).join(''),payer]});}if(!payer)throw Error('wallet');const challenge=await api('/api/shop/orders/'+encodeURIComponent(reference)+'/challenge',{network,payer});if(typeof challenge.message!=='string'||!challenge.message||typeof challenge.challengeToken!=='string')throw Error('challenge');const signature=await sign(challenge.message);await api('/api/shop/orders/'+encodeURIComponent(reference)+'/bind',{challengeToken:challenge.challengeToken,signature});await loadOrder();}catch(e){message(e.message==='wallet'?c.walletMissing:c.error);button.disabled=false;}});
 $('pay-wallet').addEventListener('click',async()=>{if(!order?.binding)return;const button=$('pay-wallet');button.disabled=true;try{const network=order.binding.network,prepared=await api('/api/shop/orders/'+encodeURIComponent(reference)+'/transaction',{network});if(prepared.network!==network||!prepared.transaction)throw Error('transaction');let hash;if(network==='tron'){if(!window.tronWeb?.trx?.sign||!window.tronWeb?.trx?.sendRawTransaction)throw Error('wallet');if(window.tronWeb.defaultAddress.base58!==order.binding.payer)throw Error('wallet');const signed=await window.tronWeb.trx.sign(prepared.transaction);if(typeof signed.txID!=='string'||!/^[a-f0-9]{64}$/i.test(signed.txID))throw Error('transaction');txSubmitted=true;$('tx').value=signed.txID;const result=await window.tronWeb.trx.sendRawTransaction(signed);if(result.result!==true)throw Error('transaction');hash=signed.txID;if(result.txid&&result.txid!==hash)throw Error('transaction');}else{const provider=window.ethereum;if(!provider?.request)throw Error('wallet');const transfer=order.payment.transfers?.find(item=>item.network===network);if(!transfer)throw Error('transaction');const chainId='0x'+BigInt(transfer.chainId).toString(16);await provider.request({method:'wallet_switchEthereumChain',params:[{chainId}]});const accounts=await provider.request({method:'eth_accounts'});if(accounts[0]?.toLowerCase()!==order.binding.payer.toLowerCase())throw Error('wallet');hash=await provider.request({method:'eth_sendTransaction',params:[prepared.transaction]});}if(typeof hash!=='string')throw Error('transaction');txSubmitted=true;$('tx').value=hash;await api('/api/shop/orders/'+encodeURIComponent(reference)+'/confirm',{network,hash});await loadOrder();}catch(e){message(e.message==='wallet'?c.walletMissing:c.error);button.disabled=txSubmitted;}});
 $('verify').addEventListener('click',async()=>{if(!order?.binding||!$('tx').value.trim())return;$('verify').disabled=true;try{await api('/api/shop/orders/'+encodeURIComponent(reference)+'/confirm',{network:order.binding.network,hash:$('tx').value.trim()});await loadOrder();}catch{message(c.error);$('verify').disabled=false;}});
 (mode==='buy'?loadBuy():loadOrder()).catch(()=>message(c.unavailable));
})();
`;

const checkoutCss = `body{margin:0;background:#11171c;color:#f5f0e5;font:1rem/1.6 system-ui,sans-serif}main{max-width:48rem;margin:auto;padding:1.5rem}a{color:#f1ce7b}label{display:block;margin:1rem 0}input,select,textarea,button{font:inherit;box-sizing:border-box;max-width:100%;padding:.7rem;border-radius:.35rem}input[type=email],input:not([type]),select,textarea{display:block;width:100%}button{background:#f1ce7b;color:#151c21;cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}fieldset{margin:1.5rem 0;padding:1rem;border:1px solid #8a9b9f}.consent{display:flex;align-items:flex-start;gap:.7rem}.consent input{margin-top:.45rem;min-width:1.2rem;min-height:1.2rem}dt{font-weight:bold;margin-top:.7rem}dd{margin:0;overflow-wrap:anywhere}p,a{overflow-wrap:anywhere}:focus-visible{outline:3px solid #fff;outline-offset:3px}[hidden]{display:none!important}`;

export function registerShopPages(app: Express): void {
  const enabled = () => process.env.SHOP_CHECKOUT_ENABLED === "true";
  const headers = {
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  };
  app.get("/shop/assets/checkout.js", (_req, res) => {
    res.set(headers);
    if (!enabled()) {
      res.sendStatus(404);
      return;
    }
    res.type("application/javascript").send(shopCheckoutScript);
  });
  app.get("/shop/assets/checkout.css", (_req, res) => {
    res.set(headers);
    if (!enabled()) {
      res.sendStatus(404);
      return;
    }
    res.type("css").send(checkoutCss);
  });
  app.get("/shop/owner/review", async (req, res) => {
    res.set(headers);
    if (!enabled()) {
      res.sendStatus(404);
      return;
    }
    if (!(await shopRequestOwner(req))) {
      res.sendStatus(403);
      return;
    }
    const locale = shopLanguage(req.query.lang);
    if (!locale) {
      res.sendStatus(400);
      return;
    }
    res
      .set({
        "Content-Language": locale,
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      })
      .type("html")
      .send(renderShopOwnerPage(locale));
  });
  for (const [path, mode] of [
    ["/shop/buy/:reference", "buy"],
    ["/shop/pay/:reference", "order"],
    ["/shop/order/:reference", "order"],
  ] as const)
    app.get(path, (req, res) => {
      res.set(headers);
      if (!enabled()) {
        res.sendStatus(404);
        return;
      }
      const locale = shopLanguage(req.query.lang);
      if (!locale) {
        res.sendStatus(400);
        return;
      }
      if (!/^[A-Za-z0-9_-]{1,256}$/.test(req.params.reference)) {
        res.sendStatus(404);
        return;
      }
      res
        .set({
          "Content-Language": locale,
          "Content-Security-Policy":
            "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        })
        .type("html")
        .send(renderShopCheckoutPage(locale, mode, req.params.reference));
    });
}
