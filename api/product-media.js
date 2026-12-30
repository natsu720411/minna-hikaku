let amazonToken = null;
let amazonTokenExpiresAt = 0;

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (status === 429) res.setHeader('Retry-After', '2');
  res.end(JSON.stringify(body));
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cleanQuery = (value) => String(value || '').trim().slice(0, 120);
// API generated links are counted as affiliate links only for approved Rakuten domains.
// A normal marketplace product link is never labelled as a commission link.
const safeAffiliateUrl = (url, affiliateId) => {
  if (!affiliateId || !url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'hb.afl.rakuten.co.jp') return null;
    return parsed.toString();
  } catch { return null; }
};
const SITE_ORIGIN = 'https://minna-hikaku.vercel.app';
const KNOWN_BRANDS = new Set(["apple","samsung","google","huawei","xiaomi","redmi","garmin","lenovo","anker","cio","ugreen","belkin","sony","jbl","bose","technics","nothing","earfun","beats","soundcore","pixel","galaxy","microsoft","dell","hp","asus","acer","msi","lg","panasonic","dynabook","fujitsu","vaio","benq","eizo","iodata","japannext","philips","gigabyte","tp-link","tplink","buffalo","nec","aterm","netgear","eero","elecom","oral-b","oralb","braun","refa","salonia","dyson","shark","hitachi","toshiba","irobot","roomba","switchbot","roborock","ecovacs","eufy","daikin","tiger","zojirushi","logicool","logitech","buffalo","sandisk","sharp"]);
const BRAND_ALIAS_GROUPS = [
  ['elecom','エレコム'],
  ['logicool','logitech','ロジクール'],['buffalo','バッファロー'],['sandisk','サンディスク'],
  ['apple','アップル'],['samsung','サムスン','galaxy','ギャラクシー'],['google','グーグル','pixel','ピクセル'],
  ['sony','ソニー','xperia','エクスペリア'],['sharp','シャープ','aquos'],['motorola','モトローラ'],['xiaomi','シャオミ','redmi','poco'],
  ['panasonic','パナソニック'],['oral-b','oralb','オーラルb','braun','ブラウン'],['philips','フィリップス'],
  ['refa','リファ'],['salonia','サロニア'],['dyson','ダイソン'],['shark','シャーク'],['hitachi','日立'],['toshiba','東芝'],
  ['irobot','アイロボット','roomba','ルンバ'],['switchbot','スイッチボット'],['roborock','ロボロック'],
  ['ecovacs','エコバックス','deebot'],['eufy','ユーフィー'],['daikin','ダイキン'],['zojirushi','象印'],['tiger','タイガー']
];
const ACCESSORY_TERMS = [
  'メディアカバーマーケット','覗き見防止','のぞき見防止','ベルモンド','キーボードカバー','PETフィルム','Perfect Shield','EarProfit','専用ヘッドカバー','シリコーンケース','シリコンカバー','シリコーンカバー','手帳型ケース','付属充電ケース','充電ケース単品','用ケース','用カバー','替刃','替え刃','交換刃','ブラウン用','フォリオケース','folioケース','ミヤビックス','ラスタバナナ','トラックパッド用','パームレストフィルム','PDA工房','パームレスト用','パームレスト保護','OverLay Eye Protector','OverLay 9H','キーボードケース','S10専用 外付水タンク','W3211800-WGSX','W3211800-GT','ローラーモップ×2','ローラーモップ2個','保護フィルム','液晶保護','保護シート','保護ガラス','強化ガラス','ガラスフィルム','カメラフィルム','レンズ保護',
  'ケース用','充電ケース用','収納ケース','保護ケース','ケースカバー','シリコンケース','クリアケース','レザーケース',
  'ハードケース','ソフトケース','イヤホンケース','キャリングケース','専用ケース','スキンシール','ステッカー',
  'イヤーピース','イヤーチップ','交換用イヤー','ストラップ','ホルダー','バンパー','保護カバー',
  '保護プロテクター','専用ポーチ','交換パーツ','ダストプラグ','防塵シール','デコレーション',
  'screen protector','protective film','tempered glass','case cover','silicone case','protective case',
  'replacement tips','ear tips','skin sticker','carrying case','dust plug','替えブラシ','交換ブラシ','ブラシヘッド','ドライヤーホルダー','掃除機スタンド','交換フィルター','交換バッテリー','ロボット掃除機用モップ','モップパッド','紙パック','ダストバッグ','空気清浄機フィルター','加湿フィルター','炊飯器内釜','内ぶた','しゃもじ','交換モップ','交換用モップ','サイドブラシ','メインブラシ','ローラーブラシ','ブラシローラー','フィルターセット','ダストボックス','集じん袋','集塵袋','ノズル','アタッチメント','脱臭フィルター','集じんフィルター','蒸気キャップ','パッキン','電源アダプター','ACアダプター','専用充電器','replacement filter','side brush','main brush','roller brush','mop cloth','dust bag','replacement mop','power adapter'
];
const SEARCH_OVERRIDES = {
  // Exact official Rakuten listings for products missing in the 2026-12-04 audit.
  logicoolc922nprohd: {
    itemCode:'logicool:c922n',
    keyword:'ロジクール C922n',
    requiredTerms:['C922n'],
  },
  logicoolpebblekeys2k380s: {
    itemCode:'logicool:k380sgr',
    keyword:'ロジクール K380s',
    requiredTerms:['K380s'],
  },
  logicoolsignatureslimsolark980: {
    itemCode:'logicool:k980gr',
    keyword:'ロジクール K980',
    requiredTerms:['K980'],
  },
  jbllivebeam3: {
    productCode: '4968929221707',
    keyword: 'JBLLIVEBEAM3',
    fallbackKeyword: 'JBL Live Beam3',
    requiredTerms: ['完全ワイヤレス', 'ワイヤレスイヤホン', 'イヤホン'],
  },
  soundcoreliberty5: {
    productCode: '4571411228452',
    keyword: 'A3957N11',
    fallbackKeyword: 'Soundcore Liberty 5',
    requiredTerms: ['完全ワイヤレス', 'ワイヤレスイヤホン', 'イヤホン'],
  },
  ankerzolopowerbank10000: {
    // Verified Anker official Rakuten item code: https://item.rakuten.co.jp/anker/a1688/
    itemCode: 'anker:a1688',
    // Manufacturer A1688: 10000mAh / 30W, not the 22.5W or 20000mAh variant.
    keyword: 'Anker Zolo',
    fallbackKeyword: 'A1688',
    requiredTerms: ['30W','A1688'],
  },
  anker32333w: {
    itemCode: 'anker:a2331',
    keyword: 'Anker 323 Charger',
    requiredTerms: ['33W'],
  },
  anker323charger33w: {
    itemCode: 'anker:a2331',
    keyword: 'Anker 323 Charger',
    requiredTerms: ['33W'],
  },
  logicoolmxkeyss: {
    // Manufacturer's Rakuten official store product: logicool:kx800sgr (MX KEYS S).
    itemCode: 'logicool:kx800sgr',
    // Rakuten keyword search rejects isolated one-letter tokens such as "S".
    // Require the complete suffix in the returned product title instead.
    keyword: 'MX Keys',
    fallbackKeyword: 'Logicool MX Keys',
    requiredTerms: ['MX Keys S'],
  },
};

const normalizeComparable = (value) => String(value || '')
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '');

const beatsBudsVariants = value => [...new Set([...String(value||'').normalize('NFKC').matchAll(/studio[\s_-]*buds(?:[\s_-]*(\+|plus\b|プラス))?/gi)].map(m=>m[1]?'plus':'standard'))];
const beatsBudsCompatible = (title,query) => {
  const wanted=beatsBudsVariants(query);
  if(!wanted.length||!String(query).toLowerCase().includes('beats'))return true;
  const found=beatsBudsVariants(title);
  return wanted.length===1&&found.length===1&&found[0]===wanted[0];
};
const repairKey = q => beatsBudsVariants(q).join(',')==='plus' && normalizeComparable(q).match(/^beatsstudiobuds(?:plus|プラス)?$/) ? 'beatsstudiobudsplus' : normalizeComparable(q);
const VERIFIED_REPAIR_ITEMS = {
  oralbpro3:{brand:['オーラルB','ブラウン'],model:'D5075135BK',kind:'電動歯ブラシ',terms:['PRO3'],name:'Oral-B PRO 3',code:'tales-store:202312030159454210201438571',keyword:'D5075135'},
  audiotechnicaaths220bt:{brand:['オーディオテクニカ','audio-technica'],model:'ATH-S220BT',kind:'ヘッドホン' ,name:'audio-technica ATH-S220BT',code:'audio-technica:130501990',keyword:'ATH-S220BT'},
  "lenovoyogaslim7iauraedition": {"brand": ["Lenovo", "レノボ"], "model": "83HM001KJP", "kind": "ノートパソコン", "terms": ["Yoga Slim 7i", "Aura Edition"], "name": "Lenovo Yoga Slim 7i Aura Edition", "code": "e-cutestyle:p000000892158", "keyword": "83HM", "source": "https://item.rakuten.co.jp/e-cutestyle/p000000892158/"},
  "sonywh1000xm4": {"name":"Sony WH-1000XM4","brand":["ソニー"],"model":"WH-1000XM4","kind":"ヘッドセット","productOnly":true,"preferProduct":true,"productKeyword":"WH-1000XM4 ブラック","expectedProductCode":"4548736112100"},
  "xiaomiwatchs4": {"name":"Xiaomi Watch S4","brand":["MI"],"model":"WATCH S4","kind":"シルバー","productOnly":true,"preferProduct":true,"productKeyword":"Xiaomi Watch S4 Silver","expectedProductCode":"6941812707432"},
  "oralbio7": {"name":"Oral-B iO7","brand":["Oral-B"],"model":"IOM72J22BDBK-W","kind":"電動歯ブラシ","productOnly":true,"preferProduct":true,"productKeyword":"Oral-B iOM72","expectedProductCode":"4987176152848"},
  "dysonmicro15kg": {"name":"Dyson Micro 1.5kg","brand":["Dyson"],"model":"SV21FF2","kind":"Micro 1.5kg","code":"alljapan-online-shop:5025155069370","keyword":"SV21FF2","source":"https://item.rakuten.co.jp/alljapan-online-shop/5025155069370/"},
  "roborocksaros10r": {"name":"Roborock Saros 10R","brand":["Roborock"],"model":"Saros10R","kind":"ロボット掃除機","code":"roborockjapandirect:6936905903761","alternateCode":"roborockjapandirect:6936905903761-c","keyword":"Saros10R","source":"https://item.rakuten.co.jp/roborockjapandirect/6936905903761/"},
  "roborocks8maxvultra": {"name":"Roborock S8 MaxV Ultra","brand":["Roborock"],"model":"S8 MaxV Ultra","kind":"ロボット掃除機","code":"mod-k:6970995789621","keyword":"S8 MaxV Ultra","source":"https://item.rakuten.co.jp/mod-k/6970995789621/"},
  "iodatagigacrystalcdgdq271ja": {"name":"I-O DATA GigaCrysta LCD-GDQ271JA","brand":["gigacrysta"],"model":"LCD-GDQ271JA","kind":"ゲーミングモニター","productOnly":true,"preferProduct":true,"productKeyword":"LCD-GDQ271JA","expectedProductCode":"4957180169767"},
  "sonywf1000xm6": {"name":"Sony WF-1000XM6","brand":["sony"],"model":"WF-1000XM6(B)","kind":"イヤホン","productOnly":true,"preferProduct":true,"productKeyword":"WF-1000XM6B","expectedProductCode":"4548736171763"},
  "soundcorep42i": {"name":"Soundcore P42i","brand":["soundcore"],"model":"P42I","kind":"イヤホン","productOnly":true,"preferProduct":true,"productKeyword":"D1205N11","expectedProductCode":"4571651019155"},
  "asuszenbooks14": {"name":"ASUS Zenbook S 14","brand":["asus"],"model":"UX5406SA-TU7321GR","kind":"ZENBOOK S","productOnly":true,"preferProduct":true,"productKeyword":"ASUS UX5406SA","expectedProductCode":"0197105725416"},
  "dell14plus": {"name":"Dell 14 Plus","brand":["dell"],"model":"DB14250","kind":"14 Plus","code":"icockaden:db14250","keyword":"14 Plus DB14250"},
  "hpomnibookultra14": {"name":"HP OmniBook Ultra 14","brand":["hp"],"model":"AN0T7PA-AAAN","kind":"OmniBook Ultra 14","productOnly":true,"preferProduct":true,"productKeyword":"HP OmniBook Ultra 14 AI","expectedProductCode":"4527607040827"},
  "surfacelaptop138インチ": {"name":"Surface Laptop 13.8インチ","brand":["マイクロソフト"],"model":"ZGJ00020","kind":"Surface Laptop","terms":["13.8型"],"productOnly":true,"preferProduct":true,"productKeyword":"Surface Laptop 13.8 ZGJ","expectedProductCode":"4549576238845"},
  "surfacelaptop13インチ": {"name":"Surface Laptop 13インチ","brand":["microsoft"],"model":"EP2-30766","kind":"Surface Laptop","terms":["13 インチ"],"productOnly":true,"preferProduct":true,"productKeyword":"EP2-30766","expectedProductCode":"4549576263779"},
  "ankerpowerbank10000mah30w": {"name":"Anker Power Bank (10000mAh, 30W)","brand":["anker"],"model":"A1256011","kind":"Power Bank","terms":["10000mAh","30W"],"code":"valuecare:vc-tr-5812307","keyword":"A1256011"},
  "sonywh1000xm5": {"name":"Sony WH-1000XM5","brand":["sony"],"model":"WH-1000XM5(S)","kind":"ヘッドホン","productOnly":true,"preferProduct":true,"productKeyword":"WH-1000XM5S","expectedProductCode":"4548736132573"},
  "tplinkdecox50": {"name":"TP-Link Deco X50","brand":["tp-link"],"model":"DECO X50","kind":"1-PACK","productOnly":true,"preferProduct":true,"productKeyword":"DECO X50 1-pack","expectedProductCode":"4897098680117"},
  "iphoneair": {"name":"iPhone Air","brand":["apple"],"model":"MG284J/A","kind":"iPhone Air","terms":["256GB"],"productOnly":true,"preferProduct":true,"productKeyword":"iPhone Air 256GB","expectedProductCode":"4549995647518"},
  "huaweiwatchgt646mm": {"name":"HUAWEI WATCH GT 6 46mm","brand":["huawei"],"model":"WATCH GT6","kind":"46MM","productOnly":true,"preferProduct":true,"productKeyword":"HUAWEI WATCH GT6 46mm","expectedProductCode":"6942103168581"},

  "belkinboostchargepro65wdualusbcgan": {"name":"Belkin BoostCharge Pro 65W Dual USB-C GaN","model":"WCH013DQWH","kind":"GaN","brand":["belkin"],"productOnly":true,"preferProduct":true,"productKeyword":"WCH013dqWH","expectedProductCode":"0745883840618"},
  "cionovaportslimduoii45w2c": {"name":"CIO NovaPort SLIM DUO II 45W2C","model":"CIO-G45W2C-N2-S-BK","kind":"45W","brand":["cio"],"productOnly":true,"preferProduct":true,"productKeyword":"CIO-G45W2C-N2-S","expectedProductCode":"4570188385337"},
  "ブラウンシリーズ770n1200s": {"name":"ブラウン シリーズ7 70-N1200s","model":"70-N1200s","kind":"シェーバー","brand":["ブラウン"],"code":"rugia:4210201290087","keyword":"70-N1200s"},
  "philipssonicare9900prestige": {"name":"Philips Sonicare 9900 Prestige","model":"HX9992/21","kind":"電動歯ブラシ","brand":["sonicare"],"productOnly":true,"preferProduct":true,"productKeyword":"HX9992 21","expectedProductCode":"8710103968597"},
  "macbookair15インチm4": {"name":"MacBook Air 15インチ M4","model":"MC7A4J/A","kind":"MacBook Air","brand":["apple"],"productOnly":true,"preferProduct":true,"productKeyword":"MC7A4J","expectedProductCode":"4549995550689"},
  "macbookpro14インチm5": {"name":"MacBook Pro 14インチ M5","model":"MDE04J/A","kind":"MacBook Pro","brand":["apple"],"productOnly":true,"preferProduct":true,"productKeyword":"MDE04J","expectedProductCode":"4549995628166"},
  "logicoolmxanywhere3sformac": {"name":"Logicool MX Anywhere 3S for Mac","model":"MX1800MSG","kind":"マウス","brand":["logicool"],"productOnly":true,"preferProduct":true,"productKeyword":"MX1800MSG","expectedProductCode":"4943765062127"},
  "belkinboostchargepowerbank10kwithdisplay": {"name":"Belkin BoostCharge Power Bank 10K with Display","model":"BPB027FQPK","kind":"BELKIN","brand":["belkin"],"productOnly":true,"preferProduct":true,"productKeyword":"BPB027fqPK","expectedProductCode":"0745883916122"},
  "belkinboostchargepowerbank10kwithintegratedcable": {"name":"Belkin BoostCharge Power Bank 10K with Integrated Cable","model":"BPB021FQBL","kind":"BELKIN","brand":["belkin"],"productOnly":true,"preferProduct":true,"productKeyword":"BPB021fqBL","expectedProductCode":"0745883896370"},
  "belkinslimqi2対応マグネット式モバイルバッテリー10k": {"name":"Belkin Slim Qi2対応マグネット式モバイルバッテリー 10K","model":"BPD016","kind":"Slim","brand":["belkin"],"terms":["10000mAh","Qi2"],"code":"belkin-shop:bpd016fq","keyword":"BPD016"},
  "belkinultrachargepro10kqi225w": {"name":"Belkin UltraCharge Pro 10K Qi2 25W","model":"BPD014","kind":"UltraCharge Pro","brand":["belkin"],"terms":["10000mAh","25W"],"code":"belkin-shop:bpd014","keyword":"BPD014"},
  "elecomストラップ型ケーブル付きモバイルバッテリー10000mah30w": {"name":"ELECOM ストラップ型ケーブル付きモバイルバッテリー 10000mAh 30W","model":"DE-C88-10000BK","kind":"モバイルバッテリー","brand":["エレコム","elecom"],"code":"ksdenki:4549550421140","keyword":"DE-C88-10000BK"},
  "smartcobytrio35wss20000mah": {"name":"SMARTCOBY TRIO 35W SS 20000mAh","model":"SMARTCOBY TRIO 35W SS","kind":"モバイルバッテリー","brand":["cio"],"terms":["20000mAh"],"code":"machinoomise:cio-mb35w2c1a-ssa20000","keyword":"SMARTCOBY TRIO 35W"},
  "smartcobytrio67wss20000mah": {"name":"SMARTCOBY TRIO 67W SS 20000mAh","model":"CIO-MB67W2C1A-SSA20000-EE-BK","kind":"モバイルバッテリー","brand":["cio"],"terms":["20000mAh"],"code":"ksdenki:4570188386242","keyword":"CIO-MB67W2C1A-SSA20000"},
  "11インチipadprom5256gbwifi": {"name":"11インチiPad Pro（M5）256GB Wi‑Fi","model":"IPAD PRO 11","kind":"256GB","brand":["apple"],"terms":["WI-FI","2025"],"productOnly":true,"preferProduct":true,"productKeyword":"MDWK4J","expectedProductCode":"4549995616606"},
  "11インチipada16128gbwifi": {"name":"11インチiPad（A16）128GB Wi‑Fi","model":"IPAD WI-FI","kind":"128GB","brand":["apple"],"terms":["2025"],"productOnly":true,"preferProduct":true,"productKeyword":"MD3Y4J","expectedProductCode":"4549995560077"},
  "13インチipadprom5256gbwifi": {"name":"13インチiPad Pro（M5）256GB Wi‑Fi","model":"IPAD PRO 13","kind":"256GB","brand":["apple"],"terms":["WI-FI","2025"],"productOnly":true,"preferProduct":true,"productKeyword":"MDYJ4J","expectedProductCode":"4549995616729"},
  "galaxytabs10fe128gb": {"name":"Galaxy Tab S10 FE 128GB","model":"SM-X520NZAAXJP","kind":"GALAXY Tab","brand":["samsung"],"productOnly":true,"preferProduct":true,"productKeyword":"SM-X520NZAAXJP","expectedProductCode":"4986773253682"},
  "ipadminia17pro128gbwifi": {"name":"iPad mini（A17 Pro）128GB Wi‑Fi","model":"MXN63J/A","kind":"iPad mini","brand":["apple"],"terms":["128GB","Wi-Fi"],"productOnly":true,"preferProduct":true,"productKeyword":"MXN63J","expectedProductCode":"4549995526486"},
  "アイリスオーヤマkeot201b": {"name":"アイリスオーヤマ KEOT-201-B","model":"KEOT-201-B","kind":"トースター","brand":["アイリスオーヤマ"],"code":"denkichiweb:4967576779364","keyword":"KEOT-201"},
  "elgatofacecamneo": {"name":"Elgato Facecam Neo","model":"10WAE9901","kind":"Facecam Neo","brand":["elgato"],"code":"cuticle:0840006673477","keyword":"10WAE9901"},
  "11インチipadair128gbwifi": {"name":"11インチiPad Air 128GB Wi‑Fi","model":"MH304J/A","kind":"iPad Air","brand":["apple"],"terms":["128GB","Wi-Fi","11インチ"],"productOnly":true,"preferProduct":true,"productKeyword":"MH304J","expectedProductCode":"4549995661996"},
  "13インチipadair128gbwifi": {"name":"13インチiPad Air 128GB Wi‑Fi","model":"MH5N4J/A","kind":"iPad Air","brand":["apple"],"terms":["128GB","Wi-Fi","13インチ"],"productOnly":true,"preferProduct":true,"productKeyword":"MH5N4J","expectedProductCode":"4549995663075"},

  "ankernanopowerbank5000mah225wusbc端子内蔵": {"name":"Anker Nano Power Bank (5000mAh, 22.5W, USB-C端子内蔵)","model":"A1653N11","kind":"モバイルバッテリー","brand":["anker","アンカー"],"productOnly":true,"preferProduct":true,"productKeyword":"Anker A1653N11","expectedProductCode":"4571411227615","source":"https://www.ankerjapan.com/products/a1653"},
  "philipssonicare7100series": {"name":"Philips Sonicare 7100 Series","code":"united-shop01:un0fmknn6b7","model":"HX7421/11","kind":"電動歯ブラシ","brand":["philips","フィリップス"],"terms":["7100"],"keyword":"HX7421 11","source":"https://item.rakuten.co.jp/united-shop01/un0fmknn6b7/"},
  "toshibatorneovcclx73": {"name":"TOSHIBA TORNEO VC-CLX73","model":"VC-CLX73(C)","kind":"コードレスクリーナ","brand":["toshiba","東芝"],"productOnly":true,"preferProduct":true,"productKeyword":"TOSHIBA VC-CLX73","expectedProductCode":"4904530128448"},
  "panasonicnanocareehna7m": {"name":"Panasonic nanocare EH-NA7M","model":"EH-NA7M-H","kind":"ヘアードライヤー","brand":["panasonic","パナソニック"],"productOnly":true,"preferProduct":true,"productKeyword":"Panasonic EH-NA7M","expectedProductCode":"4549980857779","source":"https://panasonic.jp/hair/products/EH-NA7M/spec.html"},
  "dell27plus4kusbcs2725qc": {"name":"Dell 27 Plus 4K USB-C S2725QC","model":"S2725QC-R","kind":"液晶ディスプレイ","brand":["dell","デル"],"productOnly":true,"preferProduct":true,"productKeyword":"Dell S2725QC","expectedProductCode":"4582724747370","source":"https://biccamera.rakuten.co.jp/item/4582724747370"},
  "acernitroxv275kp3": {"name":"Acer Nitro XV275K P3","model":"XV275KP3BIIPRUZX","kind":"液晶ディスプレイ","brand":["acer","エイサー"],"productOnly":true,"preferProduct":true,"productKeyword":"Acer XV275K P3","expectedProductCode":"4515777610261","source":"https://www.acer.com/jp-ja/monitors/gaming/nitro-xv5/pdp/UM.HXXSJ.302"},
  "panasonicnanocareehna2k": {"name":"Panasonic nanocare EH-NA2K","model":"EH-NA2K-W","kind":"ヘアードライヤー","brand":["panasonic","パナソニック"],"productOnly":true,"preferProduct":true,"productKeyword":"Panasonic EH-NA2K","expectedProductCode":"4549980735978","source":"https://panasonic.jp/hair/products/EH-NA2K/spec.html"},
  "sharkevopowersystemneoiilc551j": {"name":"Shark EVOPOWER SYSTEM NEO II+ LC551J","model":"LC551JBK","kind":"スティッククリーナー","brand":["shark","シャーク"],"productOnly":true,"preferProduct":true,"productKeyword":"Shark LC551J","expectedProductCode":"0622356295604"},
  "panasonicbistrosrv10bb": {"name":"Panasonic Bistro SR-V10BB","model":"SR-V10BB-H","kind":"炊飯器","brand":["panasonic","パナソニック"],"productOnly":true,"preferProduct":true,"productKeyword":"Panasonic SR-V10BB","expectedProductCode":"4549980783955"},
  "cionovaportduoii120w2c": {"name":"CIO NovaPort DUO II 120W2C","model":"CIO-G120W2C-N2-BK","kind":"120W2C","brand":["cio","シーアイオー"],"productOnly":true,"preferProduct":true,"productKeyword":"CIO CIO-G120W2C-N2","expectedProductCode":"4570188382848","source":"https://connectinternationalone.co.jp/cioproduct/adapter/novaport/cio-g120w2c-n2/"},
  "cionovaportslimduoii65w2c": {"name":"CIO NovaPort SLIM DUO II 65W2C","model":"CIO-G65W2C-N2-S-BK","kind":"65W","brand":["cio","シーアイオー"],"productOnly":true,"preferProduct":true,"productKeyword":"CIO CIO-G65W2C-N2-S","expectedProductCode":"4570188385351","source":"https://item.rakuten.co.jp/machinoomise/cio-g65w2c-n2-s/"},
  "cionovaporttrioii140w3c": {"name":"CIO NovaPort TRIO II 140W3C","model":"CIO-G140W3C-N2-WH","kind":"140W3C","brand":["cio","シーアイオー"],"productOnly":true,"preferProduct":true,"productKeyword":"CIO CIO-G140W3C-N2","expectedProductCode":"4570188382169"},
  "redmipad211インチ": {"name":"REDMI Pad 2 11インチ","code":"etre:1294871","model":"VHU5650JP","kind":"Redmi Pad 2","brand":["xiaomi","シャオミ"],"terms":["6G","128G"],"keyword":"VHU5650JP","source":"https://item.rakuten.co.jp/etre/1294871/"},
  "aladdinグラファイトトースターcatg8a": {"name":"Aladdin グラファイトトースター CAT-G8A","code":"cococo-corona:cat-g8a","model":"CAT-G8A","kind":"トースター","brand":["aladdin","アラジン"],"terms":["1枚"],"keyword":"CAT-G8A","source":"https://item.rakuten.co.jp/cococo-corona/cat-g8a/"},
  "dellultrasharp274kthunderbolthubu2725qe": {"name":"Dell UltraSharp 27 4K Thunderbolt Hub U2725QE","model":"U2725QE","kind":"液晶ディスプレイ","brand":["dell","デル"],"productOnly":true,"preferProduct":true,"productKeyword":"Dell U2725QE","expectedProductCode":"4582724745680"},
  "lgultrafine27uq850v": {"name":"LG UltraFine 27UQ850V","model":"27UQ850V-W","kind":"液晶ディスプレイ","brand":["lg"],"productOnly":true,"preferProduct":true,"productKeyword":"LG 27UQ850V","expectedProductCode":"4989027026292"},
  "switchbotお掃除ロボットs10": {"name":"SwitchBot お掃除ロボット S10","model":"S10","kind":"ロボット掃除機","brand":["switchbot","スイッチボット"],"productOnly":true,"preferProduct":true,"productKeyword":"SwitchBot W3211805","expectedProductCode":"0810150540697","source":"https://item.rakuten.co.jp/switchbot/1000010908/"},
  "xiaomigamingmonitorgpro27i": {"name":"Xiaomi Gaming Monitor G Pro 27i","model":"G Pro 27i","kind":"ゲーミングモニター","brand":["xiaomi","シャオミ"],"productOnly":true,"preferProduct":true,"productKeyword":"Xiaomi Pro 27i","expectedProductCode":"6941948703216"},
  "panasonicnanocareehna0k": {"name":"Panasonic nanocare EH-NA0K","model":"EH-NA0K-H","kind":"ヘアードライヤー","brand":["panasonic","パナソニック"],"productOnly":true,"preferProduct":true,"productKeyword":"Panasonic EH-NA0K","expectedProductCode":"4549980975046","source":"https://panasonic.jp/hair/products/EH-NA0K/spec.html"},
  "logicoolsignatureslimkeyboardk950": {"name":"Logicool Signature Slim Keyboard K950","model":"K950GR","kind":"キーボード","brand":["logicool","ロジクール"],"productOnly":true,"preferProduct":true,"productKeyword":"ロジクール K950","expectedProductCode":"4943765064022","source":"https://www.logicool.co.jp/ja-jp/shop/p/signature-slim-k950-keyboard"},
  "ankerpowerbank25000mahbuiltin巻取り式usbc": {"name":"Anker Power Bank (25000mAh, Built-In & 巻取り式USB-C)","code":"anker:a1695","model":"Power Bank","kind":"165W","terms":["25000mAh","165W","巻取り式USB-C"],"brand":["anker","アンカー"],"keyword":"25000mAh","source":"https://item.rakuten.co.jp/anker/a1695/"},
  "roomba105comboautoempty": {"name":"Roomba 105 Combo + AutoEmpty","code":"irobotstore:y35","model":"105 Combo","kind":"ロボット掃除機","terms":["AutoEmpty"],"modelAliases":["105 コンボ"],"productKeyword":"iRobot 105 Combo AutoEmpty","expectedProductCode":"0885155046369","productIdentifier":"Y351060","brand":["roomba","ルンバ","irobot","アイロボット"],"keyword":"105 Combo","source":"https://item.rakuten.co.jp/irobotstore/y35/"},
  "beatsstudiobudsplus": {"name":"Beats Studio Buds +","code":"zononetshop:4549995379150","model":"Studio Buds +","kind":"イヤホン","brand":["beats","ビーツ"],"keyword":"4549995379150","productKeyword":"Beats MQLK3PA","expectedProductCode":"4549995379150","source":"https://item.rakuten.co.jp/zononetshop/4549995379150/"},
  "earfunairpro4i": {"name":"EarFun Air Pro 4i","code":"earfun:ra-tw230","model":"Air Pro 4i","kind":"イヤホン","brand":["earfun","イヤーファン"],"keyword":"Air Pro 4i","source":"https://item.rakuten.co.jp/earfun/ra-tw230/"},
  "sharpcvr180": {"name":"SHARP CV-R180","code":"lcs-live:10014243","fallbackCode":"e-cutestyle:p000000825157","model":"CV-R180-W","kind":"除湿機","brand":["sharp","シャープ"],"keyword":"CV-R180","source":"https://item.rakuten.co.jp/lcs-live/10014243/"},
  "logicoolaltokeysk98m": {
    "name": "Logicool Alto Keys K98M",
    "code": "logicool:k98mgr",
    "model": "K98M",
    "kind": "キーボード"
  },
  "logicoolpopiconkeys": {
    "name": "Logicool POP Icon Keys",
    "code": "logicool:k680gr",
    "model": "POP ICON KEYS",
    "kind": "キーボード"
  },
  "logicoolk250compact": {
    "name": "Logicool K250 Compact",
    "code": "logicool:k250gr",
    "model": "K250",
    "kind": "キーボード"
  },
  "logicoolwavekeys": {
    "name": "Logicool Wave Keys",
    "code": "logicool:k820",
    "model": "K820",
    "kind": "キーボード"
  },
  "logicoolk780multidevice": {
    "name": "Logicool K780 Multi-Device",
    "code": "logicool:k780",
    "model": "K780",
    "kind": "キーボード"
  },
  "logicoolm331nsilentplus": {
    "name": "Logicool M331n Silent Plus",
    "code": "logicool:m331nbk",
    "model": "M331n",
    "kind": "マウス"
  },
  "logicoolpebblemouse2m350s": {
    "name": "Logicool Pebble Mouse 2 M350s",
    "code": "logicool:m350sgr",
    "model": "M350s",
    "kind": "マウス"
  },
  "logicoolsignatureplusm750": {
    "name": "Logicool Signature Plus M750",
    "code": "logicool:m750mgr",
    "model": "M750M",
    "kind": "マウス"
  },
  "logicoolmxanywhere3s": {
    "name": "Logicool MX Anywhere 3S",
    "code": "logicool:mx1800gr",
    "model": "MX1800",
    "kind": "マウス"
  },
  "logicoolmarathonmousem705m": {
    "name": "Logicool Marathon Mouse M705m",
    "code": "logicool:se-m705",
    "model": "M705m",
    "kind": "マウス"
  },
  "logicoolsignaturecomfortm840l": {
    "name": "Logicool Signature Comfort M840 L",
    "code": "logicool:m840lgr",
    "model": "M840L",
    "kind": "マウス"
  },
  "logicoolergom575sp": {
    "name": "Logicool ERGO M575SP",
    "code": "logicool:m575spgr",
    "model": "M575SP",
    "kind": "マウス"
  },
  "logicoolkeystogo2": {
    "name": "Logicool Keys-To-Go 2",
    "code": "logicool:ik1043gru",
    "model": "iK1043GRU",
    "kind": "キーボード"
  },
  "panasonicnanocareehna9f": {
    "name": "Panasonic nanocare EH-NA9F",
    "code": "panasonic-store:eh-na9f-rp",
    "model": "EH-NA9F",
    "kind": "ドライヤー"
  },
  "panasonicnanocareehna9m": {
    "name": "Panasonic nanocare EH-NA9M",
    "code": "panasonic-store:eh-na9m-h",
    "model": "EH-NA9M",
    "kind": "ドライヤー",
    "productKeyword": "Panasonic EH-NA9M",
    "expectedProductCode": "4549980857793",
    "preferProduct": true
  },
  "panasonicnanocareultimateehnc80": {
    "name": "Panasonic nanocare ULTIMATE EH-NC80",
    "code": "panasonic-store:eh-nc80-t",
    "model": "EH-NC80",
    "kind": "ドライヤー"
  },
  "anker323charger33w": {
    "name": "Anker 323 Charger (33W)",
    "code": "anker:a2331",
    "model": "323 Charger",
    "kind": "充電器",
    "terms": [
      "33W"
    ]
  },
  "ankerzolopowerbank10000": {
    "name": "Anker Zolo Power Bank 10000",
    "code": "anker:a1688",
    "model": "Zolo Power Bank",
    "kind": "モバイルバッテリー",
    "terms": [
      "10000mAh",
      "30W",
      "USB-Cケーブル"
    ]
  }
};
const verifiedRepairItem=(query)=>Object.hasOwn(VERIFIED_REPAIR_ITEMS,repairKey(query))?VERIFIED_REPAIR_ITEMS[repairKey(query)]:null;
const verifiedRepairTitle=(title,record)=>{
  const t=normalizeComparable(title);
  if(record.model==='Saros10R' && /交換|消耗品|洗剤|フロアクリーナー|中古|ジャンク/.test(t))return false;
  if(record.model==='CV-R180-W' && /交換用|フィルターのみ|中古|展示品/.test(t))return false;
  const brand=record.brand || (record.code.startsWith('logicool:')?['logicool','ロジクール']:record.code.startsWith('anker:')?['anker','アンカー']:['panasonic','パナソニック']);
  if(!beatsBudsCompatible(title,record.name)||!airPro4Compatible(title,record.name)||!redmiPad2Compatible(title,record.name))return false;
  return brand.some(b=>t.includes(normalizeComparable(b)))&&[record.model,...(record.modelAliases||[])].some(m=>t.includes(normalizeComparable(m)))&&t.includes(normalizeComparable(record.kind))&&(record.terms||[]).every(term=>t.includes(normalizeComparable(term)));
};
const verifiedRepairDestination=(itemUrl,record)=>{
  try{
    let u=new URL(itemUrl);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return false;
    // Rakuten's official API may return itemUrl equal to affiliateUrl.
    // Only inspect the encoded destination; never follow a tracking link.
    if(u.hostname==='hb.afl.rakuten.co.jp'){
      if(!u.pathname.startsWith('/hgc/')||u.searchParams.getAll('pc').length!==1)return false;
      u=new URL(u.searchParams.get('pc'));
    }
    return u.protocol==='https:'&&u.hostname==='item.rakuten.co.jp'&&!u.username&&!u.password&&!u.port&&[record.code,record.alternateCode].some(code=>code&&u.pathname.replace(/\/$/,'')==='/'+code.replace(':','/'));
  }catch{return false}
};
const cleanTokens = (value) => cleanQuery(value)
  .normalize('NFKC')
  .replace(/[()（）［］\[\]{}]/g, ' ')
  .replace(/[,，/]/g, ' ')
  .split(/\s+/)
  .map((token) => token.trim())
  .filter(Boolean);

const buildSearchTokens = (value) => {
  const tokens = cleanTokens(value);
  return tokens.filter((token) => !/^\d$/.test(token) && !/^[a-z]$/i.test(token) && /[\p{L}\p{N}]/u.test(token));
};

const buildProductKeyword = (value) => {
  const tokens = buildSearchTokens(value);
  return tokens.join(' ').slice(0, 128);
};

const buildModelKeyword = (value) => {
  let tokens = buildSearchTokens(value);
  if (tokens.length > 1 && KNOWN_BRANDS.has(tokens[0].toLowerCase())) tokens = tokens.slice(1);
  const keyword = tokens.join(' ').trim();
  return (keyword || buildProductKeyword(value)).slice(0, 128);
};

const expectedBrandAliases = (query) => {
  const compact = normalizeComparable(query);
  const aliases = BRAND_ALIAS_GROUPS.find((group) => group.some((brand) => compact.includes(normalizeComparable(brand))));
  if (aliases) return aliases;
  const first = cleanTokens(query)[0]?.toLowerCase() || '';
  return KNOWN_BRANDS.has(first) ? [first] : [];
};

const requiredModelTokens = (query) => cleanTokens(query)
  .map(normalizeComparable)
  .filter((token) => /\d/.test(token) && token.length >= 2);

const airPro4Variants = value => [...new Set([...String(value||'').normalize('NFKC').matchAll(/air[\s_-]*pro[\s_-]*4(?!\d)(?:[\s_-]*(\+|plus|プラス|i(?![a-z])))?/gi)].map(m=>{const suffix=(m[1]||'').toLowerCase();return suffix==='i'?'4i':suffix?'4+':'4'}))];
const airPro4Compatible = (title,query) => {
  const wanted=airPro4Variants(query);
  if(!wanted.length)return true;
  const found=airPro4Variants(title);
  return wanted.length===1&&found.length===1&&wanted[0]===found[0];
};
const redmiPad2Variants=value=>[...new Set([...String(value||'').normalize('NFKC').matchAll(/redmi[\s_-]*pad[\s_-]*2(?!\d)(?:[\s_-]*(pro|4g))?/gi)].map(m=>(m[1]||'standard').toLowerCase()))];
const redmiPad2Compatible=(title,query)=>{
  const wanted=redmiPad2Variants(query);
  if(!wanted.length)return true;
  const found=redmiPad2Variants(title);
  return wanted.length===1&&found.length===1&&wanted[0]===found[0];
};
const initialFacecamCompatible=(title,query)=>{
 const wanted=String(query||'').normalize('NFKC').toLowerCase();
 if(!wanted.includes('facecam')||!wanted.includes('初代'))return true;
 const found=String(title||'').normalize('NFKC').toLowerCase();
 return /10waa9901/.test(found)&&!/facecam\s*(?:mk\.?\s*2|neo|pro|4k)/i.test(found);
};
const liberty5Variants = value => [...new Set([...String(value||'').normalize('NFKC').matchAll(/liberty[\s_-]*5(?!\d)(?:[\s_-]*(pro(?:[\s_-]*max)?|プロ(?:[\s_-]*マックス)?))?/gi)].map(m=>{const suffix=(m[1]||'').toLowerCase();return /max|マックス/.test(suffix)?'5-pro-max':suffix?'5-pro':'5'}))];
const liberty5Compatible = (title,query) => {
  const wanted=liberty5Variants(query);
  if(!wanted.length)return true;
  const found=liberty5Variants(title);
  return wanted.length===1&&found.length===1&&wanted[0]===found[0];
};
const catalogVariant=(t,q)=>{
  if(q==='dynabookrzmx')return t.includes('dynabookrzmx') && /ノートパソコン|ノートpc|ノート型pc/.test(t)
    && !/液晶パネル|交換|修理|保護|ケース|バッグ|カバー|フィルム|キーボード単品|アダプタ|互換|ジャンク|部品/.test(t);
  if(q==='redmibuds6')return t.includes('redmibuds6')&&!/redmibuds6(play|pro|lite|active|s|plus)/.test(t);
  if(q==='oralbio7')return /(?:oralb|オーラルb)io7(?![a-z0-9])/.test(t);
  if(q==='dysonsupersonic')return !/プロモデル|professional|supersonicr|supersonicnural/.test(t);
  if(q==='hpomnibookxflip14')return t.includes('omnibookxflip14');
  if(q==='msiprestige13aievo')return t.includes('prestige13ai')&&t.includes('evo');
  if(q==='ugreennexode140wgan')return t.includes('nexode140w')&&!/160w|200w|300w|ケーブル単品/.test(t);
  if(q==='msimag271qpxqdolede2')return t.includes('mag271qpxqdolede2');
  if(q==='xiaomi20wultraslimpowerbank5000mah')return t.includes('ultraslim')&&t.includes('5000mah')&&t.includes('20w');
  if(q==='switchbotロボット掃除機s20ultra')return t.includes('s20ultra')&&t.includes('ロボット掃除機');
  return true;
};
const modelIsCompatible = (text, query) => {
    if(repairKey(query)==='msiprestige13aievo'&&!/prestige[\s-]*13[\s-]*ai\s*(?:\+|plus)[\s-]*evo/i.test(String(text).normalize('NFKC')))return false;
  if(!airPro4Compatible(text,query)||!liberty5Compatible(text,query)||!beatsBudsCompatible(text,query)||!redmiPad2Compatible(text,query)||!initialFacecamCompatible(text,query))return false;
  const haystack = normalizeComparable(text);
  if(!catalogVariant(haystack,normalizeComparable(query)))return false;
  const tokens = requiredModelTokens(query);
  return !tokens.length || tokens.every((token) => haystack.includes(token));
};

const getSearchOverride = (query) => SEARCH_OVERRIDES[normalizeComparable(query)] || null;

const isAccessory = (text) => {
  const compact = normalizeComparable(text);
  return ACCESSORY_TERMS.some((term) => compact.includes(normalizeComparable(term)));
};

const matchesRequiredTerms = (text, terms = []) => {
  if (!terms.length) return true;
  const compact = normalizeComparable(text);
  return terms.some((term) => compact.includes(normalizeComparable(term)));
};

const brandIsCompatible = (item, query) => {
  const aliases = expectedBrandAliases(query);
  if (!aliases.length) return true;
  const text = normalizeComparable(`${item?.brandName || ''} ${item?.productName || ''} ${item?.itemName || ''}`);
  return aliases.some((brand) => text.includes(normalizeComparable(brand)));
};

const rakutenHeaders = {
  Accept: 'application/json',
  Origin: SITE_ORIGIN,
  Referer: `${SITE_ORIGIN}/`,
  'User-Agent': 'minna-hikaku/1.0',
};

async function fetchRakuten(url) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(url, { headers: rakutenHeaders });
    if (response.status !== 429) return response;
    if (attempt < 2) {
      const retryAfter = Number(response.headers.get('retry-after') || 1);
      await sleep(Math.max(1300, retryAfter * 1000 + 250));
      continue;
    }
    const error = new Error('rakuten_rate_limited');
    error.statusCode = 429;
    throw error;
  }
}

async function getAmazonToken() {
  if (amazonToken && Date.now() < amazonTokenExpiresAt - 60_000) return amazonToken;
  const clientId = process.env.AMAZON_CREATORS_CLIENT_ID;
  const clientSecret = process.env.AMAZON_CREATORS_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('amazon_not_configured');

  const response = await fetch('https://api.amazon.co.jp/auth/o2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: 'creatorsapi::default',
    }),
  });
  if (!response.ok) throw new Error(`amazon_token_${response.status}`);
  const data = await response.json();
  amazonToken = data.access_token;
  amazonTokenExpiresAt = Date.now() + (Number(data.expires_in || 3600) * 1000);
  return amazonToken;
}

async function searchAmazon(query) {
  const partnerTag = process.env.AMAZON_PARTNER_TAG;
  if (!process.env.AMAZON_CREATORS_CLIENT_ID || !process.env.AMAZON_CREATORS_CLIENT_SECRET || !partnerTag) {
    throw new Error('amazon_not_configured');
  }
  const token = await getAmazonToken();
  const response = await fetch('https://creatorsapi.amazon/catalog/v1/searchItems', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'x-marketplace': 'www.amazon.co.jp',
    },
    body: JSON.stringify({
      marketplace: 'www.amazon.co.jp',
      partnerTag,
      keywords: query,
      itemCount: 1,
      searchIndex: 'All',
      resources: ['images.primary.medium', 'itemInfo.title'],
    }),
  });
  if (!response.ok) throw new Error(`amazon_search_${response.status}`);
  const data = await response.json();
  const item = data?.searchResult?.items?.[0];
  const image = item?.images?.primary?.medium;
  if (!item || !image?.url) throw new Error('amazon_no_result');
  return {
    provider: 'amazon',
    title: item?.itemInfo?.title?.displayValue || query,
    imageUrl: image.url,
    width: image.width || null,
    height: image.height || null,
    productUrl: item.detailPageURL || data?.searchResult?.searchURL || null,
    asin: item.asin || null,
  };
}

const scoreText = (text, query) => {
  const haystack = normalizeComparable(text);
  const full = normalizeComparable(query);
  const tokens = cleanTokens(query).map(normalizeComparable).filter(Boolean);
  let score = 0;
  if (full && haystack.includes(full)) score += 160;
  tokens.forEach((token, index) => {
    if (token.length < 2 && /^\d$/.test(token)) return;
    if (haystack.includes(token)) score += index === 0 ? 24 : 30;
  });
  return score;
};

const scoreProduct = (item, query) => {
  const title = `${item.productName || ''} ${item.productNo || ''} ${item.brandName || ''}`;
  let score = scoreText(title, query);
  const aliases = expectedBrandAliases(query);
  if (aliases.length) {
    const itemBrand = normalizeComparable(item.brandName || '');
    const itemTitle = normalizeComparable(item.productName || '');
    if (aliases.some((brand) => itemBrand.includes(normalizeComparable(brand)))) score += 180;
    else if (aliases.some((brand) => itemTitle.includes(normalizeComparable(brand)))) score += 80;
  }
  return score;
};

const scoreItem = (item, query) => {
  const title = item.itemName || '';
  let score = scoreText(title, query);
  const aliases = expectedBrandAliases(query);
  if (aliases.some((brand) => normalizeComparable(title).includes(normalizeComparable(brand)))) score += 50;
  return score;
};

async function searchRakutenProduct(query, applicationId, accessKey, affiliateId, options = {}) {
  const repair=options.verifiedRepair||null;
  const keyword = options.keyword || buildProductKeyword(query);
  const productCode = options.productCode || '';
  if (!keyword && !productCode) return null;

  const url = new URL('https://openapi.rakuten.co.jp/ichibaproduct/api/Product/Search/20250801');
  url.searchParams.set('applicationId', applicationId);
  url.searchParams.set('accessKey', accessKey);
  if (productCode) {
    url.searchParams.set('productCode', productCode);
  } else {
    url.searchParams.set('keyword', keyword);
    url.searchParams.set('hits', '30');
  }
  url.searchParams.set('format', 'json');
  url.searchParams.set('formatVersion', '2');
  url.searchParams.set('elements', 'productName,productNo,brandName,productUrlPC,affiliateUrl,mediumImageUrl,smallImageUrl,salesMinPrice,productCode');
  if (affiliateId) url.searchParams.set('affiliateId', affiliateId);

  const response = await fetchRakuten(url);
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`rakuten_product_${response.status}`);
  }

  const data = await response.json();
  const rawEntries = Array.isArray(data?.Products)
    ? data.Products
    : Array.isArray(data?.products)
      ? data.products
      : Array.isArray(data?.items)
        ? data.items
        : [];
  const items = rawEntries
    .map((entry) => entry?.Product || entry?.product || entry)
    .filter(Boolean);

  const ranked = items
    .filter((item) => {
      // Valid affiliate listings without photos can still offer a tracked purchase link.
      if (!item?.mediumImageUrl && !item?.smallImageUrl && !safeAffiliateUrl(item?.affiliateUrl, affiliateId)) return false;
      const text = `${item.productName || ''} ${item.productNo || ''} ${item.brandName || ''}`;
      if (isAccessory(text)) return false;
      if(repair)return verifiedRepairTitle(item.productName,repair)&&(!repair.expectedProductCode||String(item.productCode)===repair.expectedProductCode)&&(!repair.productIdentifier||normalizeComparable(text).includes(normalizeComparable(repair.productIdentifier)));
      if (!brandIsCompatible(item, query)) return false;
      if (!modelIsCompatible(text, query)) return false;
      return true;
    })
    .map((item) => ({ item, score: repair || productCode ? 999 : scoreProduct(item, query) }))
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (!best || best.score < 80) return null;
  // Prefer a photo only within an identical code and matching score, never trade away a tracked URL.
  const item = ranked.find(x=>x.score===best.score && best.item.productCode && x.item.productCode===best.item.productCode &&
    (x.item.mediumImageUrl||x.item.smallImageUrl) && safeAffiliateUrl(x.item.affiliateUrl,affiliateId))?.item||best.item;
  const affiliateUrl = safeAffiliateUrl(item.affiliateUrl, affiliateId);
  return {
    provider: 'rakuten',
    sourceType: productCode ? 'product-code' : 'product',
    title: item.productName || query,
    imageUrl: item.mediumImageUrl || item.smallImageUrl,
    width: item.mediumImageUrl ? 128 : 64,
    height: item.mediumImageUrl ? 128 : 64,
    productUrl: affiliateUrl || item.productUrlPC || null,
    affiliateUrl,
    isAffiliate: Boolean(affiliateUrl),
    price: item.salesMinPrice ?? item.minPrice ?? null,
    searchedKeyword: productCode || keyword,
    matchScore: best.score,
    productCode: item.productCode || productCode || null,
    fetchedAt: new Date().toISOString(),
  };
}

const rakutenItemImage = (item) => {
  for(const group of [item?.mediumImageUrls,item?.smallImageUrls]){
    if(!Array.isArray(group))continue;
    for(const image of group){
      const url=typeof image==='string'?image:image?.imageUrl||image?.url;
      if(typeof url==='string'&&url.startsWith('https://'))return url;
    }
  }
  return null;
};

async function searchRakutenItem(query, applicationId, accessKey, affiliateId, options = {}) {
  const repair=options.verifiedRepair || null;
  const keyword = options.keyword || buildModelKeyword(query);
  if (!keyword && !options.itemCode) return null;

  const url = new URL('https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701');
  url.searchParams.set('applicationId', applicationId);
  url.searchParams.set('accessKey', accessKey);
  if (options.itemCode) url.searchParams.set('itemCode',options.itemCode);
  else url.searchParams.set('keyword', keyword);
  if(options.shopCode)url.searchParams.set('shopCode',options.shopCode);
  url.searchParams.set('hits', options.itemCode ? '1' : '30');
  url.searchParams.set('availability', '0');
  // Do not filter out listings with no image: their affiliate URL may still work.
  // Rakuten API returns both image and no-image listings when imageFlag is omitted.
  url.searchParams.set('field', '0');
  url.searchParams.set('format', 'json');
  url.searchParams.set('formatVersion', '2');
  url.searchParams.set('elements', 'count,itemName,itemPrice,itemUrl,affiliateUrl,mediumImageUrls,smallImageUrls');
  if (affiliateId) url.searchParams.set('affiliateId', affiliateId);

  const response = await fetchRakuten(url);
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`rakuten_item_${response.status}`);
  }

  const data = await response.json();
  // Rakuten's formatVersion=2 commonly uses 'Items'; accept both case variants
  // and the wrapped formatVersion=1 without treating unknown responses as no matches.
  const items = Array.isArray(data?.Items) ? data.Items : Array.isArray(data?.items) ? data.items : null;
  if(!items && data?.count!==0 && data?.count!=='0')throw new Error('rakuten_item_invalid_response');
  const ranked = (items||[])
    .map((entry) => entry?.Item || entry?.item || entry)
    .filter((item) => {
      if (!item || (!rakutenItemImage(item) && !safeAffiliateUrl(item.affiliateUrl, affiliateId))) return false;
      const title = item.itemName || '';
      // Only this exact SKU includes a strap as part of the battery itself.
      const checkedTitle=repair?.model==='DE-C88-10000BK'?title.replace(/ストラップ型(?:ケーブル)?付き/g,''):title;
      if (isAccessory(checkedTitle)) return false;
      if(options.photoOnly){
        if(!rakutenItemImage(item)||!safeAffiliateUrl(item.affiliateUrl,affiliateId)||
          /交換|互換|中古|ジャンク|レンタル|訳あり|ケース|保護|カバー|フィルム|展示品|外箱のみ|部品|替えブラシ/.test(title))return false;
        if(options.jan)return title.split(/\D+/).includes(options.jan)&&modelIsCompatible(title,query)&&brandIsCompatible({itemName:title},query);
        if(!repair)return false;
      }
      // Verified official item code plus exact URL, brand, model and product type; no broad fallback.
      if(repair)return verifiedRepairTitle(title,repair)&&verifiedRepairDestination(item.itemUrl,repair)&&(!item.affiliateUrl||verifiedRepairDestination(item.affiliateUrl,repair));
      if (!brandIsCompatible({ itemName: title }, query)) return false;
      if (!modelIsCompatible(title, query)) return false;
      if (!matchesRequiredTerms(title, options.requiredTerms || [])) return false;
      // A brand name or a single wattage is insufficient for a generic merchant result.
      // Require full model wording (including single-letter variants) in the title.
      const tokens=cleanTokens(query);
      const model=normalizeComparable(KNOWN_BRANDS.has((tokens[0]||'').toLowerCase())?tokens.slice(1).join(' '):query);
      if(!options.requiredTerms?.length&&(model.length<4||!normalizeComparable(title).includes(model)))return false;
      return true;
    })
    .map((item) => ({ item, score: (repair || options.photoOnly) ? 999 : scoreItem(item, query) }))
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (!best || best.score < 60) return null;
  // Only prefer a different row if the verified shop path and model both match.
  const item = (repair && !rakutenItemImage(best.item) && ranked.find(x=>
    x.item.itemName===best.item.itemName && rakutenItemImage(x.item) &&
    safeAffiliateUrl(x.item.affiliateUrl,affiliateId))?.item) || best.item;
  const affiliateUrl = safeAffiliateUrl(item.affiliateUrl, affiliateId);
  return {
    provider: 'rakuten',
    sourceType: 'item',
    title: item.itemName || query,
    imageUrl: rakutenItemImage(item),
    width: 128,
    height: 128,
    productUrl: affiliateUrl || item.itemUrl || null,
    affiliateUrl,
    isAffiliate: Boolean(affiliateUrl),
    price: item.itemPrice ?? null,
    searchedKeyword: keyword,
    matchScore: best.score,
    fetchedAt: new Date().toISOString(),
  };
}

// A malformed/unsupported Product Search keyword should not prevent the separate
// Ichiba Item Search API from finding the correct model. Keep rate-limit failures fatal.
async function searchRakutenProductSafely(...args) {
  try { return await searchRakutenProduct(...args); }
  catch(error) {
    if (String(error?.message||'').startsWith('rakuten_product_400')) return null;
    throw error;
  }
}

async function searchRakuten(query) {
  const applicationId = process.env.RAKUTEN_APP_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  const affiliateId = process.env.RAKUTEN_AFFILIATE_ID;
  if (!applicationId || !accessKey) throw new Error('rakuten_not_configured');

  const repair=verifiedRepairItem(query);
  if(repair){
    // Store URL slugs are not necessarily the API's numeric itemCode.
    // Search the known shop by model instead, then require the exact verified destination.
    if(repair.preferProduct){
      const product=await searchRakutenProductSafely(query,applicationId,accessKey,affiliateId,{keyword:repair.productKeyword,verifiedRepair:repair});
      if(product)return {...product,verifiedCatalogModel:repairKey(query)};
      if(repair.productOnly)throw new Error('rakuten_no_safe_result');
      await sleep(1300);
    }
    const shopCode=repair.code.split(':')[0];
    const exact=await searchRakutenItem(query,applicationId,accessKey,affiliateId,{shopCode,keyword:repair.keyword||repair.model,verifiedRepair:repair});
    if(exact)return {...exact,verifiedCatalogModel:repairKey(query)};
    if(repair.fallbackCode){
      await sleep(1300);
      const other={...repair,code:repair.fallbackCode};
      const fallback=await searchRakutenItem(query,applicationId,accessKey,affiliateId,
        {shopCode:other.code.split(':')[0],keyword:other.model,verifiedRepair:other});
      if(fallback)return {...fallback,verifiedCatalogModel:repairKey(query)};
    }
    if(repair.model==='DE-C88-10000BK'){
      // The manufacturer and dealer use the same JAN path. Validate both item and tracking destinations.
      await sleep(1300);
      const official={...repair,code:'elecom:4549550421140'};
      const fallback=await searchRakutenItem(query,applicationId,accessKey,affiliateId,
        {shopCode:'elecom',keyword:'DE-C88',verifiedRepair:official});
      if(fallback)return {...fallback,verifiedCatalogModel:repairKey(query)};
    }
    // These two verified models are also available through Product Search under
    // manufacturer identifiers / alternate spellings; revalidate returned title.
    if(repair.productKeyword&&!repair.preferProduct){
      await sleep(1300);
      const product=await searchRakutenProductSafely(query,applicationId,accessKey,affiliateId,{keyword:repair.productKeyword,verifiedRepair:repair});
      if(product)return {...product,verifiedCatalogModel:repairKey(query)};
    }
    throw new Error('rakuten_no_safe_result');
  }
  const override = getSearchOverride(query);
  if (override) {
    if (override.itemCode) {
      try {
        const matched=await searchRakutenItem(query, applicationId, accessKey, affiliateId, {itemCode:override.itemCode,requiredTerms:override.requiredTerms});
        if (matched) return matched;
      } catch (error) {
        if (!String(error?.message||'').startsWith('rakuten_item_400')) throw error;
      }
    }
    if (override.productCode) {
      const exactProduct = await searchRakutenProductSafely(query, applicationId, accessKey, affiliateId, {
        productCode: override.productCode,
      });
      if (exactProduct) return exactProduct;
    }

    await sleep(1300);
    const exact = await searchRakutenItem(query, applicationId, accessKey, affiliateId, {
      keyword: override.keyword,
      requiredTerms: override.requiredTerms,
    });
    if (exact) return exact;

    if (override.fallbackKeyword) {
      await sleep(1300);
      const fallback = await searchRakutenItem(query, applicationId, accessKey, affiliateId, {
        keyword: override.fallbackKeyword,
        requiredTerms: override.requiredTerms,
      });
      if (fallback) return fallback;
    }

    throw new Error('rakuten_no_safe_result');
  }

  const product = await searchRakutenProductSafely(query, applicationId, accessKey, affiliateId);
  if (product) return product;

  await sleep(1300);
  const item = await searchRakutenItem(query, applicationId, accessKey, affiliateId);
  if (item) return item;

  throw new Error('rakuten_no_result');
}

// Photo lookup never replaces the original title, purchase destination or price.
const photoJANs=new Set(["4570188385337","4570188385351","5025155082539","6974173980671","6942103171581","6942103165467","4549995507041","4987176198990","0619659223151","0619659223199","0619659223236","5025155096451","4974011862741","4571607694238","4515777629072","4527607040827","4943765065067","4571411227615","0745883916122","4582724747370","4961310162795","4968929226993","6970135037810","6970135039357","6979463770031","0810150543827","4550559223642","4573681523930","4582764113739","4549980766545","4962365070943"]);
const photoShops={
  '4570188385337':{code:'machinoomise:cio-g45w2c-n2-s',brand:['CIO'],model:'NovaPort SLIM DUOII',kind:'45W',terms:['2ポート'],keyword:'CIO NovaPort SLIM DUO II 45W'},
  '4570188385351':{code:'shinka1028:202612shb0h329xgnf',brand:['CIO'],model:'NovaPort SLIM DUOII',kind:'65W2C',keyword:'CIO NovaPort SLIM DUO II 65W'},
  '4961310162795':{code:'audio-technica:130700120',brand:['オーディオテクニカ'],model:'ATH-S300BT',kind:'ヘッドホン',keyword:'ATH-S300BT'}
};
async function recoverPhoto(query,original){
  if(original?.provider!=='rakuten'||original.imageUrl||!original.isAffiliate)return original;
  const jan=String(original.productCode||'');
  const record=verifiedRepairItem(query);
  const shop=photoShops[jan] || (record?.model==='A1256011'?record:null);
  if(!shop&&!photoJANs.has(jan))return original;
  const env=process.env;
  try{
    await sleep(1300);
    const options=shop?{verifiedRepair:{...shop,name:query},keyword:shop.keyword,shopCode:shop.code.split(':')[0]}:{keyword:jan,jan};
    const photo=await searchRakutenItem(query,env.RAKUTEN_APP_ID,env.RAKUTEN_ACCESS_KEY,env.RAKUTEN_AFFILIATE_ID,{...options,photoOnly:true});
    if(photo?.imageUrl&&photo.isAffiliate)return {...original,imageUrl:photo.imageUrl,width:photo.width,height:photo.height};
  }catch{/* Optional media must not turn a valid link into a lookup failure. */}
  return original;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  const query = cleanQuery(req.query?.q);
  const provider = cleanQuery(req.query?.provider || 'auto').toLowerCase();
  if (!query) return json(res, 400, { ok: false, error: 'missing_query' });

  const configured = {
    amazon: Boolean(process.env.AMAZON_CREATORS_CLIENT_ID && process.env.AMAZON_CREATORS_CLIENT_SECRET && process.env.AMAZON_PARTNER_TAG),
    rakuten: Boolean(process.env.RAKUTEN_APP_ID && process.env.RAKUTEN_ACCESS_KEY),
    rakutenAffiliate: Boolean(process.env.RAKUTEN_APP_ID && process.env.RAKUTEN_ACCESS_KEY && process.env.RAKUTEN_AFFILIATE_ID),
  };

  try {
    let result;
    if (provider === 'amazon') result = await searchAmazon(query);
    else if (provider === 'rakuten') result = await searchRakuten(query);
    else {
      if (configured.amazon) {
        try { result = await searchAmazon(query); } catch (_) {}
      }
      if (!result && configured.rakuten) result = await searchRakuten(query);
      if (!result) throw new Error('not_configured');
    }
    result=await recoverPhoto(query,result);
    return json(res, 200, { ok: true, configured, result });
  } catch (error) {
    const code = error?.message || 'lookup_failed';
    if (error?.statusCode === 429 || code.startsWith('rakuten_rate_limited')) {
      return json(res, 429, { ok: false, configured, error: code });
    }
    const status = code === 'not_configured' || code.endsWith('_not_configured') ? 503 : (code === 'rakuten_no_result' || code === 'rakuten_no_safe_result' ? 404 : 502);
    return json(res, status, { ok: false, configured, error: code });
  }
}
