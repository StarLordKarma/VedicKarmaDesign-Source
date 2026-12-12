import {expect,it} from 'vitest';
import {renderShopReceipt} from './shop-delivery';
import {SHOP_LANGUAGES,type ShopLanguage} from '../shared/shop-contract';
import {shopCheckoutCopy} from '../shared/shop-copy';
function order(locale:ShopLanguage,country:unknown='US'){
 return {id:'offline-order',edition:'fixture-1',locale,contentLocale:'de',currency:'USD',priceCents:399,expiresAt:new Date('2027-01-01T00:00:00Z'),termsSnapshotJson:JSON.stringify({title:'Offline receipt fixture',termsVersion:'test-1',privacyVersion:'test-1',acceptedAt:'2026-12-11T00:00:00Z',...(country!==undefined?{buyerCountry:country}:{}),legal:{sellerName:'Fixture',sellerContact:'fixture@sandbox.invalid',conditions:Object.fromEntries(SHOP_LANGUAGES.map(l=>[l,'Frozen conditions '+l]))},declarations:{terms:'Accepted fixture conditions',marketDeclaration:shopCheckoutCopy[locale].marketDeclaration}})};
}
it.each(SHOP_LANGUAGES)('includes the frozen declared country and declaration in durable %s confirmation',locale=>{
 const receipt=renderShopReceipt(order(locale),'https://shop.sandbox.invalid/shop/pay/offline');
 expect(receipt.text).toContain(shopCheckoutCopy[locale].marketCountry+': US');
 expect(receipt.text).toContain(shopCheckoutCopy[locale].marketDeclaration);
 expect(receipt.html).toContain('<dd style="margin:0 0 12px">US</dd>');
 expect(receipt.text).toContain('Frozen conditions '+locale);
});
it('preserves older receipts without a country and rejects a malformed new snapshot',()=>{
 const legacy=order('en'); const snapshot=JSON.parse(legacy.termsSnapshotJson); delete snapshot.buyerCountry; legacy.termsSnapshotJson=JSON.stringify(snapshot);
 expect(renderShopReceipt(legacy,'https://shop.sandbox.invalid/shop/pay/offline').text).not.toContain(shopCheckoutCopy.en.marketCountry+':');
 expect(()=>renderShopReceipt(order('en','<script>'),'https://shop.sandbox.invalid')).toThrow('SHOP_RECEIPT_INVALID');
});
