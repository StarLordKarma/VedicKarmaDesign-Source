import {expect,it} from 'vitest';
import {SHOP_PAID_PRODUCTS,SHOP_LANGUAGES} from '../shared/shop-contract';
import {shopDisclaimerCopy} from '../shared/shop-disclaimer';
import {renderShopLegal} from './shop-legal';
import {renderShopReceipt} from './shop-delivery';
it.each(SHOP_LANGUAGES)('shows the agreed notice before new purchases and preserves old receipt conditions in %s',locale=>{
 const c=shopDisclaimerCopy[locale];
 const html=renderShopLegal('terms',locale);
 expect(html).toContain(c.purpose);expect(html).toContain(c.rights);
 for(const p of SHOP_PAID_PRODUCTS){
  expect(p.legal.conditions[locale]).toContain(c.purpose);expect(p.legal.conditions[locale]).toContain(c.rights);
  expect(p.termsVersion).toBe('digital-2026-12-12-no-country');
  const terms={title:p.copy[locale].title,legal:p.legal,declarations:{terms:'Synthetic accepted terms'},acceptedAt:'2026-12-12T00:00:00Z',termsVersion:p.termsVersion,privacyVersion:p.privacyVersion};
  const order={id:'offline-disclaimer',edition:p.edition,locale,contentLocale:p.contentLocale,currency:'USD',priceCents:p.priceCents,expiresAt:new Date('2027-12-12'),termsSnapshotJson:JSON.stringify(terms)};
  expect(renderShopReceipt(order,'https://sandbox.invalid/order').text).toContain(c.purpose);
  const old=structuredClone(terms);old.legal.conditions[locale]='Legacy frozen conditions';old.termsVersion='old-edition';
  const receipt=renderShopReceipt({...order,termsSnapshotJson:JSON.stringify(old)},'https://sandbox.invalid/order');
  expect(receipt.text).toContain('Legacy frozen conditions');expect(receipt.text).not.toContain(c.purpose);
 }
});
