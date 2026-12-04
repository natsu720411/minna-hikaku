import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const server=fs.readFileSync('api/product-media.js','utf8');
const front=fs.readFileSync('public/product-media.js','utf8');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const serverCode=section(server,'const normalizeComparable =','const cleanTokens =');
const f=vm.runInNewContext(serverCode+';({verifiedRepairItem,verifiedRepairTitle,verifiedRepairDestination,VERIFIED_REPAIR_ITEMS})',{URL});
const frontend=section(front,'  const normalize =','  const enqueueApiRequest');
const match=vm.runInNewContext('const ACCESSORY_TERMS=["保護ケース","交換部品"];const BRAND_TOKENS=[];const BRAND_ALIAS_GROUPS=[];const GENERIC_TOKENS=new Set();'+frontend+';isLikelyProductMatch');
assert.equal(Object.keys(f.VERIFIED_REPAIR_ITEMS).length,16);
for(const [key,r] of Object.entries(f.VERIFIED_REPAIR_ITEMS)){
  const title=(r.code.startsWith('logicool:')?'ロジクール':'パナソニック')+' '+r.model+' '+r.kind;
  const itemUrl='https://item.rakuten.co.jp/'+r.code.replace(':','/')+'/';
  assert.equal(f.verifiedRepairItem(r.name).code,r.code);
  assert.equal(f.verifiedRepairTitle(title,r),true);
  assert.equal(f.verifiedRepairTitle('他メーカー '+r.model+' '+r.kind,r),false);
  assert.equal(f.verifiedRepairTitle(title.replace(r.model,'wrong'),r),false);
  assert.equal(f.verifiedRepairDestination(itemUrl,r),true);
  assert.equal(f.verifiedRepairDestination('https://item.rakuten.co.jp/other/'+r.code.split(':')[1]+'/',r),false);
  assert.equal(match({title,provider:'rakuten',verifiedCatalogModel:key},r.name),true);
  assert.equal(match({title,provider:'rakuten'},r.name),false);
  assert.equal(match({title:title+' 保護ケース',provider:'rakuten',verifiedCatalogModel:key},r.name),false);
}
assert.equal(f.verifiedRepairItem('Logicool MX Anywhere 3S for Mac'),null);
console.log('16 exact-model repairs passed positive and negative matching checks.');
