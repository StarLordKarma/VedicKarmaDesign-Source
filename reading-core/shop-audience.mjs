import {trackAudience} from '/readings/audience.mjs';
const CHOICE='visitor-privacy-choice-v1', IDS='audience-ids-v1';
const panel=document.getElementById('shop-privacy-choice');
const cards=[...document.querySelectorAll('[data-shop-product]')];
const observed=new Set();
const allowed=()=>{try{return localStorage.getItem(CHOICE)==='analytics'&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1'}catch{return false}};
function views(){if(!allowed())return;for(const card of cards){const r=card.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight&&!observed.has(card)){trackAudience('shop_product_view',card.dataset.shopProduct,'shop');observed.add(card)}}}
function choose(value){try{localStorage.setItem(CHOICE,value);if(value!=='analytics'){localStorage.removeItem(IDS);sessionStorage.removeItem(IDS);sessionStorage.removeItem(IDS+'-source')}}catch{}panel.hidden=true;location.reload()}
panel?.querySelector('[data-shop-allow]')?.addEventListener('click',()=>choose('analytics'));
panel?.querySelector('[data-shop-decline]')?.addEventListener('click',()=>choose('necessary'));
document.getElementById('shop-privacy-open')?.addEventListener('click',()=>{panel.hidden=false});
try{if(panel&&!localStorage.getItem(CHOICE)&&!navigator.globalPrivacyControl&&navigator.doNotTrack!=='1')panel.hidden=false}catch{}
if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(views,{threshold:[0,0.5]});cards.forEach(card=>observer.observe(card))}
window.addEventListener('storage',e=>{if(e.key===CHOICE)location.reload()});
document.addEventListener('click',e=>{const link=e.target.closest?.('[data-shop-buy]');const card=link?.closest('[data-shop-product]');if(card)trackAudience('shop_buy_click',card.dataset.shopProduct,'shop')},true);
views();
