import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const server=fs.readFileSync('api/product-media.js','utf8');
const front=fs.readFileSync('public/product-media.js','utf8');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const serverCode=section(server,'const normalizeComparable =','const cleanTokens =')+section(server,'const airPro4Variants =','const liberty5Variants =');
const f=vm.runInNewContext(serverCode+';({verifiedRepairItem,verifiedRepairTitle,verifiedRepairDestination,VERIFIED_REPAIR_ITEMS})',{URL});
const frontend=section(front,'  const normalize =','  const enqueueApiRequest');
const match=vm.runInNewContext('const ACCESSORY_TERMS=["保護ケース","交換部品"];const BRAND_TOKENS=[];const BRAND_ALIAS_GROUPS=[];const GENERIC_TOKENS=new Set();'+frontend+';isLikelyProductMatch');
assert.equal(Object.keys(f.VERIFIED_REPAIR_ITEMS).length,23);
for(const [key,r] of Object.entries(f.VERIFIED_REPAIR_ITEMS)){
  const title=(r.brand?.[0]||(r.code.startsWith('logicool:')?'ロジクール':r.code.startsWith('anker:')?'Anker':'パナソニック'))+' '+r.model+' '+r.kind+' '+(r.terms||[]).join(' ');
  const itemUrl='https://item.rakuten.co.jp/'+r.code.replace(':','/')+'/';
  assert.equal(f.verifiedRepairItem(r.name).code,r.code);
  assert.equal(f.verifiedRepairTitle(title,r),true);
  assert.equal(f.verifiedRepairTitle('他メーカー '+r.model+' '+r.kind,r),false);
  assert.equal(f.verifiedRepairTitle(title.replace(r.model,'wrong'),r),false);
  assert.equal(f.verifiedRepairDestination(itemUrl,r),true);
  const affiliate='https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(itemUrl);
  assert.equal(f.verifiedRepairDestination(affiliate,r),true);
  assert.equal(f.verifiedRepairDestination('https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent('https://item.rakuten.co.jp/other/wrong/'),r),false);
  assert.equal(f.verifiedRepairDestination('https://hb.afl.rakuten.co.jp.evil.example/hgc/test/?pc='+encodeURIComponent(itemUrl),r),false);
  assert.equal(f.verifiedRepairDestination(affiliate+'&pc='+encodeURIComponent(itemUrl),r),false);
  assert.equal(f.verifiedRepairDestination('https://item.rakuten.co.jp/other/'+r.code.split(':')[1]+'/',r),false);
  assert.equal(match({title,provider:'rakuten',verifiedCatalogModel:key},r.name),true);
  assert.equal(match({title,provider:'rakuten'},r.name),false);
  assert.equal(match({title:title+' 保護ケース',provider:'rakuten',verifiedCatalogModel:key},r.name),false);
}
assert.equal(f.verifiedRepairItem('Logicool MX Anywhere 3S for Mac'),null);
// Exercise the actual API search function with a mocked official response. No network or credentials.
let requests=[],reply,mode='lower',productReply=null;
const search=vm.runInNewContext(server.replace('export default async function handler','async function handler')+';searchRakuten',{
  URL,process:{env:{RAKUTEN_APP_ID:'fixture',RAKUTEN_ACCESS_KEY:'fixture',RAKUTEN_AFFILIATE_ID:'fixture'}},
  setTimeout:(fn)=>{fn();return 0},fetch:async url=>{requests.push(new URL(url));return {ok:true,json:async()=>url.pathname.includes('/Product/')?{Products:productReply?[productReply]:[]}:mode==='upper'?{Items:[reply]}:mode==='wrapped'?{Items:[{Item:reply}]}:mode==='empty'?{Items:[]}:mode==='zero'?{count:'0'}:{items:[reply]}}}
});
for(const r of Object.values(f.VERIFIED_REPAIR_ITEMS)){
  const title=(r.brand?.[0]||(r.code.startsWith('logicool:')?'ロジクール':r.code.startsWith('anker:')?'Anker':'パナソニック'))+' '+r.model+' '+r.kind+' '+(r.terms||[]).join(' ');
  const dest='https://item.rakuten.co.jp/'+r.code.replace(':','/')+'/';
  const affiliate='https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(dest);
  reply={itemName:title,itemUrl:affiliate,affiliateUrl:affiliate,itemPrice:1000,mediumImageUrls:[]};requests=[];
  mode='upper';
  const result=await search(r.name);
  assert.equal(result.isAffiliate,true);assert.equal(requests.length,r.preferProduct?2:1);
  mode='wrapped';requests=[];assert.equal((await search(r.name)).isAffiliate,true);
  mode='lower';requests=[];assert.equal((await search(r.name)).isAffiliate,true);
  assert.equal(requests.at(-1).searchParams.get('shopCode'),r.code.split(':')[0]);
  assert.equal(requests.at(-1).searchParams.get('keyword'),r.keyword||r.model);
  assert.equal(requests.at(-1).searchParams.has('itemCode'),false);
  reply={...reply,affiliateUrl:'https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent('https://item.rakuten.co.jp/other/wrong/')};
  await assert.rejects(search(r.name),/rakuten_no_safe_result/);
}
mode='zero';
productReply=null;
await assert.rejects(search('Logicool Alto Keys K98M'),/rakuten_no_safe_result/);
mode='empty';
const affiliateUrl='https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent('https://product.rakuten.co.jp/product/test/');
productReply={productName:'Beats by Dr Dre STUDIO BUDS + TRANSPARENT ワイヤレスイヤホン',productCode:'4549995379150',affiliateUrl};
assert.equal((await search('Beats Studio Buds +')).verifiedCatalogModel,'beatsstudiobudsplus');
productReply={...productReply,productCode:'0000000000000'};
await assert.rejects(search('Beats Studio Buds +'),/rakuten_no_safe_result/);
productReply={...productReply,productName:'Beats Studio Buds ワイヤレスイヤホン'};
await assert.rejects(search('Beats Studio Buds +'),/rakuten_no_safe_result/);
productReply={productName:'IROBOT ロボット掃除機 ルンバ 105 コンボ ロボット + AutoEmpty 充電ステーション ブラック Y351060',productCode:'0885155046369',affiliateUrl};
const roomba=await search('Roomba 105 Combo + AutoEmpty');
assert.equal(roomba.verifiedCatalogModel,'roomba105comboautoempty');
assert.equal(match(roomba,'Roomba 105 Combo + AutoEmpty'),true);
productReply={...productReply,productName:'IROBOT ロボット掃除機 ルンバ 105 コンボ'};
await assert.rejects(search('Roomba 105 Combo + AutoEmpty'),/rakuten_no_safe_result/);
productReply={productName:'Panasonic ヘアードライヤー ナノケア ノーブルグレー EH-NA9M-H',productCode:'4549980857793',affiliateUrl};
assert.equal((await search('Panasonic nanocare EH-NA9M')).verifiedCatalogModel,'panasonicnanocareehna9m');
productReply={...productReply,productName:'Panasonic ヘアードライヤー ナノケア EH-NA9G-H'};
await assert.rejects(search('Panasonic nanocare EH-NA9M'),/rakuten_no_safe_result/);
assert.equal(f.verifiedRepairItem('Beats Studio Buds'),null);
assert.equal(match({title:'Beats Studio Buds ワイヤレスイヤホン',provider:'rakuten'},'Beats Studio Buds +'),false);
assert.equal(match({title:'Beats Studio Buds + ワイヤレスイヤホン',provider:'rakuten'},'Beats Studio Buds'),false);
console.log('23 exact-model repairs passed destination, variant and API-response tests.');
