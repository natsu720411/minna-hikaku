import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const server=fs.readFileSync('api/product-media.js','utf8');
const front=fs.readFileSync('public/product-media.js','utf8');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const serverCode=section(server,'const normalizeComparable =','const cleanTokens =')+section(server,'const airPro4Variants =','const liberty5Variants =');
const f=vm.runInNewContext(serverCode+';({verifiedRepairItem,verifiedRepairTitle,verifiedRepairDestination,VERIFIED_REPAIR_ITEMS})',{URL});
const frontend=section(front,'  const normalize =','  const enqueueApiRequest');
const match=vm.runInNewContext(section(front,'  const ACCESSORY_TERMS = [','  const GENERIC_TOKENS')+'const BRAND_TOKENS=[];const BRAND_ALIAS_GROUPS=[];const GENERIC_TOKENS=new Set();'+frontend+';isLikelyProductMatch');
assert.equal(Object.keys(f.VERIFIED_REPAIR_ITEMS).length,88);
for(const [key,r] of Object.entries(f.VERIFIED_REPAIR_ITEMS)){
  if(r.productOnly)continue;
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
assert.equal(f.verifiedRepairItem('Logicool MX Anywhere 3S for Mac').model,'MX1800MSG');
// Exercise the actual API search function with a mocked official response. No network or credentials.
let requests=[],reply,mode='lower',productReply=null;
const {searchRakuten:search,recoverPhoto}=vm.runInNewContext(server.replace('export default async function handler','async function handler')+';({searchRakuten,recoverPhoto})',{
  URL,process:{env:{RAKUTEN_APP_ID:'fixture',RAKUTEN_ACCESS_KEY:'fixture',RAKUTEN_AFFILIATE_ID:'fixture'}},
  setTimeout:(fn)=>{fn();return 0},fetch:async url=>{requests.push(new URL(url));return {ok:true,json:async()=>url.pathname.includes('/Product/')?{Products:productReply?[productReply]:[]}:mode==='upper'?{Items:[reply]}:mode==='wrapped'?{Items:[{Item:reply}]}:mode==='empty'?{Items:[]}:mode==='zero'?{count:'0'}:{items:[reply]}}}
});
for(const r of Object.values(f.VERIFIED_REPAIR_ITEMS)){
  if(r.productOnly)continue;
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
// Product-only aliases: exact manufacturer model + product code; no unverified item fallback.
const productFixtures={"Sony WH-1000XM4":"ソニー ワイヤレスノイズキャンセリングステレオヘッドセット WH-1000XM4 ブラック(1個)","Xiaomi Watch S4":"MI WATCH S4 シルバー","Oral-B iO7":"Oral-B 電動歯ブラシ IOM72J22BDBK-W","Dell UltraSharp 27 4K Thunderbolt Hub U2725QE":"dell 液晶ディスプレイ U2725QE","LG UltraFine 27UQ850V":"lg 液晶ディスプレイ 27UQ850V-W","SwitchBot お掃除ロボット S10":"switchbot ロボット掃除機 S10","Xiaomi Gaming Monitor G Pro 27i":"Xiaomi G Pro 27i ゲーミングモニター 27インチ","Panasonic nanocare EH-NA0K":"panasonic ヘアードライヤー EH-NA0K-H","Logicool Signature Slim Keyboard K950":"logicool キーボード K950GR","Acer Nitro XV275K P3":"acer ゲーミング液晶ディスプレイ XV275KP3BIIPRUZX","Panasonic nanocare EH-NA2K":"Panasonic ヘアードライヤー ナノケア EH-NA2K-W","Shark EVOPOWER SYSTEM NEO II+ LC551J":"Shark スティッククリーナー LC551JBK","Panasonic Bistro SR-V10BB":"Panasonic 可変圧力IHジャー炊飯器 SR-V10BB-H","CIO NovaPort DUO II 120W2C":"CIO CIO-G120W2C-N2-BK","CIO NovaPort SLIM DUO II 65W2C":"CIO｜シーアイオー NovaPort SLIM DUOII 65W ブラック CIO-G65W2C-N2-S-BK PD65W /USB-C×2 /2ポート","CIO NovaPort TRIO II 140W3C":"CIO CIO-G140W3C-N2-WH","TOSHIBA TORNEO VC-CLX73":"TOSHIBA コードレスクリーナ VC-CLX73(C)","Panasonic nanocare EH-NA7M":"Panasonic ヘアードライヤー ナノケア モイストグレー EH-NA7M-H","Dell 27 Plus 4K USB-C S2725QC":"DELL 液晶ディスプレイ S2725QC-R","Anker Nano Power Bank (5000mAh, 22.5W, USB-C端子内蔵)":"ANKER Nano Power Bank モバイルバッテリー ブラック A1653N11"};
Object.assign(productFixtures,{"Belkin BoostCharge Pro 65W Dual USB-C GaN":"BELKIN BOOST CHARGE PRO 小型GaN急速充電器 WCH013DQWH","CIO NovaPort SLIM DUO II 45W2C":"CIO｜シーアイオー NovaPort SLIM DUOII 45W ブラック CIO-G45W2C-N2-S-BK PD45W /USB-C×2 /2ポート","Philips Sonicare 9900 Prestige":"Sonicare 電動歯ブラシ HX9992/21","MacBook Air 15インチ M4":"APPLE MacBook Air MACBOOK AIR MC7A4J/A","MacBook Pro 14インチ M5":"APPLE MacBook Pro MACBOOK PRO MDE04J/A","Logicool MX Anywhere 3S for Mac":"Logicool マウス MX1800MSG","Belkin BoostCharge Power Bank 10K with Display":"BELKIN BPB027FQPK","Belkin BoostCharge Power Bank 10K with Integrated Cable":"BELKIN BPB021FQBL","11インチiPad Pro（M5）256GB Wi‑Fi":"APPLE IPAD PRO 11 WI-FI 256GB 2025 B","11インチiPad（A16）128GB Wi‑Fi":"APPLE iPad IPAD WI-FI 128GB 2025 SL","13インチiPad Pro（M5）256GB Wi‑Fi":"APPLE iPad Pro IPAD PRO 13 WI-FI 256GB 2025 B","Galaxy Tab S10 FE 128GB":"SAMSUNG GALAXY Tab SM-X520NZAAXJP","iPad mini（A17 Pro）128GB Wi‑Fi":"APPLE アップル MXN63J/A iPad mini iPadOS 18 8.3型 インチ 128GB Wi-Fiモデル グレー系","11インチiPad Air 128GB Wi‑Fi":"APPLE アップル / iPad Air 11インチ Wi-Fi 128GB 2026年春モデル MH304J/A スペースグレイ","13インチiPad Air 128GB Wi‑Fi":"APPLE アップル iPad Air 13インチ M4 Wi-Fi 2026年春モデル 128GB MH5N4J/A スペースグレイ"});
Object.assign(productFixtures,{"I-O DATA GigaCrysta LCD-GDQ271JA":"GigaCrysta ゲーミングモニター LCD-GDQ271JA","Sony WF-1000XM6":"SONY イヤホン WF-1000XM6(B)","Soundcore P42i":"soundcore イヤホン P42I BLACK","ASUS Zenbook S 14":"ASUS ノートパソコン ZENBOOK S UX5406SA-TU7321GR","HP OmniBook Ultra 14":"hp エイチピー ノートパソコン OmniBook Ultra 14 メテオシルバー AN0T7PA-AAAN 14.0型 /Windows11 Home /AMD Ryzen AI 9 /メモリ：16GB /SSD：1TB /日本語版キーボード /2024年12月モデル","Surface Laptop 13.8インチ":"マイクロソフト Surface Laptop 第7世代 プラチナ 13.8型 ZGJ00020","Surface Laptop 13インチ":"Microsoft｜マイクロソフト ノートパソコン 特別モデル Surface Laptop 13 インチ オーシャングリーン EP2-30766 Copilot+ PC /13.0型 /Windows11 Home /Snapdragon X Plus /メモリ：16GB /UFS：1TB /M365 24か月 or Office 選択可能","Sony WH-1000XM5":"SONY ワイヤレスヘッドホン WH-1000XM5(S)","TP-Link Deco X50":"TP-LINK 無線LANルーター DECO X50 1-PACK","iPhone Air":"APPLE アップル iPhone Air 256GB SIMフリー クラウドホワイト MG284J/A","HUAWEI WATCH GT 6 46mm":"HUAWEI TECHNOLOGIES WATCH GT6 46MM グレー"});
mode='empty';
for(const [key,r] of Object.entries(f.VERIFIED_REPAIR_ITEMS)){
  if(!r.productOnly)continue;
  const title=productFixtures[r.name];
  assert.equal(f.verifiedRepairItem(r.name).expectedProductCode,r.expectedProductCode);
  productReply={productName:title,productCode:r.expectedProductCode,affiliateUrl};
  requests=[];
  const result=await search(r.name);
  assert.equal(result.verifiedCatalogModel,key);
  assert.equal(result.isAffiliate,true);
  assert.equal(requests.length,1);
  assert.equal(requests[0].searchParams.get('keyword'),r.productKeyword);
  assert.equal(match(result,r.name),true);
  assert.equal(match({title,provider:'rakuten'},r.name),false);
  productReply={...productReply,productCode:'0000000000000'};
  await assert.rejects(search(r.name),/rakuten_no_safe_result/);
  productReply={...productReply,productCode:r.expectedProductCode,productName:title.replace(r.model,'wrong')};
  await assert.rejects(search(r.name),/rakuten_no_safe_result/);
  productReply={...productReply,productName:title+' 保護ケース'};
  await assert.rejects(search(r.name),/rakuten_no_safe_result/);
}
const s10='SwitchBot お掃除ロボット S10';
for(const title of ['SwitchBot お掃除ロボット S10専用 外付水タンク # W3211800-WGSX スイッチボット (スマート家電・ロボット掃除機)','SwitchBot ロボット掃除機S10/S20 ローラーモップ×2 W3211800-GT']){
  productReply={productName:title,productCode:'0810150540697',affiliateUrl};
  await assert.rejects(search(s10),/rakuten_no_safe_result/);
  assert.equal(match({title,provider:'rakuten',verifiedCatalogModel:'switchbotお掃除ロボットs10'},s10),false);
}
// Explicit Redmi generation and connectivity checks; reject protective cases and video accessories.
for(const title of ['Redmi Redmi Pad 2 Pro PAD 2 PRO 256/8GB SILVER','Xiaomi Redmi Pad 2 4G タブレット 11インチ','キーボード ケース Xiaomi Redmi Pad 2 11インチ Wifiモデル 4Gモデル対応']){
  assert.equal(match({title,provider:'rakuten'},'Redmi Pad 2'),false);
  assert.equal(match({title,provider:'rakuten',verifiedCatalogModel:'redmipad211インチ'},'REDMI Pad 2 11インチ'),false);
  productReply={productName:title,productCode:'0000000000000',affiliateUrl};
  mode='empty';await assert.rejects(search('Redmi Pad 2'),/rakuten_no_result/);
}
productReply={productName:'ミヤビックス OverLay Eye Protector 9H for CIO SMARTCOBY TRIO 67W SS O9HECSCT67W/12',productCode:'4573604390960',affiliateUrl};
mode='empty';await assert.rejects(search('CIO SMARTCOBY TRIO 67W'),/rakuten_no_result/);
assert.equal(match({title:productReply.productName,provider:'rakuten'},'CIO SMARTCOBY TRIO 67W'),false);
productReply={productName:'PDA工房 MacBook Pro 14インチ PROLED XDRディスプレイ (M5 Pro/M5 Max 2026年) 対応 衝撃吸収(光沢) (パームレスト用) 120PDA60589314',productCode:'4580872250919',affiliateUrl};
mode='empty';await assert.rejects(search('MacBook Pro M5 14インチ'),/rakuten_no_result/);
assert.equal(match({title:productReply.productName,provider:'rakuten'},'MacBook Pro M5 14インチ'),false);
productReply={productName:'エルガト Elgato Facecam MK.2 10WAC9901',productCode:'0840006669227',affiliateUrl};
await assert.rejects(search('Elgato Facecam（初代）'),/rakuten_no_result/);
assert.equal(match({title:productReply.productName,provider:'rakuten'},'Elgato Facecam（初代）'),false);
console.log('88 exact-model repairs passed destination, variant and API-response tests.');

for(const title of ['ブラウン シェーバー 70-N1200s 替刃','ミヤビックス OverLay Plus Premium for Galaxy Tab S10 FE','iPad A16 フォリオケース']){
 assert.equal(match({provider:'rakuten',title},title),false);
}
// Keep the existing browser code as the source of truth for search and comparison tests.
const ux=fs.readFileSync('public/site-experience.js','utf8');
const lines=ux.split('\n').filter(s=>/^  const (clean |compact |brandAliases=|aliases=|brandSearch=|parseReferenceYen=)/.test(s)).join('\n');
const ui=vm.runInNewContext(lines+'\n'+section(ux,'  const summarizeComparison=','  // Only catalogue-matched')+';({compact,brandSearch,summarizeComparison})',{escapeHtml:String});
assert.equal(ui.compact('ＷＨー１０００ＸＭ５'),ui.compact('WH-1000XM5'));
assert.equal(ui.compact('MX / 1800・S'),ui.compact('MX1800S'));
assert.notEqual(ui.compact('Air Pro 4+'),ui.compact('Air Pro 4'));
assert.ok(ui.brandSearch({brand:'ベルキン',name:'充電器'}).includes('belkin'));
const box={dataset:{}},panel={querySelector:()=>box};
const row=(...s)=>({cells:s.map(textContent=>({textContent}))});
const compare=(price)=>ui.summarizeComparison(panel,{tHead:{rows:[row('比較','A','B')]},tBodies:[{rows:[row('価格','10,000円',price),row('重さ','50g','60g')]}]});
compare('13,000円');assert.match(box.innerHTML,/3,000円/);
compare('未確認');assert.doesNotMatch(box.innerHTML,/掲載価格差/);
console.log('Search aliases, price gaps and missing-value handling passed');

for(const [name,title] of [
 ['Sony WF-1000XM6','SONY WF-1000XM6用シリコーンケース'],
 ['Sony WH-1000XM5','EarProfit SONY WH-1000XM5 専用ヘッドカバー'],
 ['I-O DATA GigaCrysta LCD-GDQ271JA','GigaCrysta LCD-GDQ271JAWOS'],
 ['REDMI Buds 6','Redmi Buds 6 Play ブラック'],
 ['HP OmniBook X Flip 14','メディアカバーマーケット HP OmniBook X Flip 14'],
 ['Oral-B iO7','ブラウン オーラルB iO7S'],
 ['iPhone Air','iPhone Air用 手帳型ケース'],
 ['HUAWEI WATCH GT 6 46mm','HUAWEI WATCH GT 4 46mm'],
 ['Soundcore P42i','Soundcore P42i専用 シリコンカバー']]){
  assert.equal(match({title,provider:'rakuten'},name),false);
  mode='empty';productReply={productName:title,affiliateUrl,productCode:f.verifiedRepairItem(name)?.expectedProductCode};
  await assert.rejects(search(name),/rakuten_no_(safe_)?result/,name);
}
// The retailer-specific path must still reject accessories and off-shop destinations.
mode='upper';productReply=null;
const battery='ELECOM ストラップ型ケーブル付きモバイルバッテリー 10000mAh 30W';
const storeUrl='https://item.rakuten.co.jp/elecom/4549550421140/';
reply={itemName:'ELECOM ストラップ型ケーブル付きモバイルバッテリー DE-C88-10000BK',itemUrl:storeUrl,affiliateUrl:'https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(storeUrl)};
assert.ok(match(await search(battery),battery));
reply.itemName+=' 交換ストラップ';
await assert.rejects(search(battery),/rakuten_no_safe_result/);

const s8={title:'ロボロック(Roborock) S8 MaxV Ultra ロボット掃除機 5way全自動ドック搭載 ブラック',provider:'rakuten',verifiedCatalogModel:'roborocks8maxvultra'};
assert.equal(match(s8,'Roborock S8 MaxV Ultra'),true);
assert.equal(match({...s8,title:s8.title+' 交換用フィルター'},'Roborock S8 MaxV Ultra'),false);
const saros=f.verifiedRepairItem('Roborock Saros 10R');
assert.equal(f.verifiedRepairDestination('https://item.rakuten.co.jp/roborockjapandirect/6936905903761-c/',saros),true);
assert.equal(f.verifiedRepairDestination('https://item.rakuten.co.jp/roborockjapandirect/6936905903761-set/',saros),false);

mode='upper';requests=[];
const cvDest='https://item.rakuten.co.jp/e-cutestyle/p000000825157/';
const cvTracking='https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(cvDest);
reply={itemName:'★SHARP / シャープ CV-R180-W [ホワイト系]【除湿機】【送料無料】',itemUrl:cvDest,affiliateUrl:cvTracking,itemPrice:1000,mediumImageUrls:[]};
assert.equal((await search('SHARP CV-R180')).verifiedCatalogModel,'sharpcvr180');
assert.deepEqual(requests.map(r=>r.searchParams.get('shopCode')),['lcs-live','e-cutestyle']);
reply={...reply,itemName:'SHARP CV-R180-W 除湿機 交換用フィルター'};
await assert.rejects(search('SHARP CV-R180'),/rakuten_no_safe_result/);

const rz=title=>match({provider:'rakuten',title},'dynabook RZ/MX');
assert.equal(rz('東芝 dynabook RZ/MX W6RZMX7CAL 液晶パネル'),false);
assert.equal(rz('dynabook RZ/MX ノートパソコン ケース'),false);
assert.equal(rz('dynabook RZ/MX ノートPC 交換用 液晶パネル'),false);
assert.equal(rz('dynabook RZ/MX ノートパソコン'),true);
mode='upper';productReply=null;
reply={itemName:'東芝 dynabook RZ/MX W6RZMX7CAL 液晶パネル',affiliateUrl:cvTracking,itemPrice:5000,mediumImageUrls:[]};
await assert.rejects(search('dynabook RZ/MX'),/rakuten_no_result/);

const yogaName='Lenovo Yoga Slim 7i Aura Edition';
const yogaTitle='Lenovo Yoga Slim 7i Aura Edition Gen 9 83HM001KJP [ルナグレー]【ノートパソコン】';
const yogaMatch=title=>match({title,provider:'rakuten',verifiedCatalogModel:'lenovoyogaslim7iauraedition'},yogaName);
assert.ok(yogaMatch(yogaTitle));
assert.ok(!yogaMatch(yogaTitle.replace('83HM001KJP','83QM006FJP')));
assert.ok(!yogaMatch(yogaTitle+' 保護ケース'));
assert.ok(!match({title:'UGREEN Nexode 160W PD140W GaN',provider:'rakuten'},'UGREEN Nexode 140W GaN'));
assert.ok(!match({title:'REDMI Buds 6 Play',provider:'rakuten'},'REDMI Buds 6'));

reply={itemName:yogaTitle,itemUrl:'https://item.rakuten.co.jp/e-cutestyle/p000000892158/',mediumImageUrls:[{},null,{imageUrl:'https://thumbnail.image.rakuten.co.jp/test.jpg'}]};
reply.affiliateUrl='https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(reply.itemUrl);
const yoga=await search(yogaName);
assert.equal(yoga.imageUrl,reply.mediumImageUrls[2].imageUrl);
assert.ok(match(yoga,yogaName));
assert.ok(!match({provider:'rakuten',verifiedCatalogModel:'roborocksaros10r',title:'中古 Roborock Saros10R ロボット掃除機'},'Roborock Saros 10R'));

const original={provider:'rakuten',isAffiliate:true,productCode:'4961310162795',price:999};
const audioUrl='https://item.rakuten.co.jp/audio-technica/130700120/';
const audioQuery='audio-technica ATH-S300BT';
mode='upper';
reply={itemName:'オーディオテクニカ ATH-S300BT ワイヤレスヘッドホン',itemUrl:audioUrl,affiliateUrl:'https://hb.afl.rakuten.co.jp/hgc/test/?pc='+encodeURIComponent(audioUrl),mediumImageUrls:[{imageUrl:'https://thumbnail.image.rakuten.co.jp/test.jpg'}]};
const recovered=await recoverPhoto(audioQuery,original);
assert.ok(recovered.imageUrl);
assert.equal(recovered.price,999);
assert.equal(await recoverPhoto(audioQuery,recovered),recovered);
reply.itemName+=' 交換用';
assert.equal(await recoverPhoto(audioQuery,original),original);
assert.equal(match({title:'MSI Prestige 13 AI Evo'},'MSI Prestige 13 AI+ Evo'),false);
