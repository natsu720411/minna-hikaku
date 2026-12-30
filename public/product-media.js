(() => {
  if (window.__minnaProductMediaLoaded) return;
  window.__minnaProductMediaLoaded = true;

  const cache = new Map();
  const pending = new Map();
  let queueTail = Promise.resolve();
  let lastApiRequestAt = 0;
  const MIN_API_INTERVAL_MS = 1200;
  const MEDIA_API_VERSION = '20261224-rakuten-exact-v3';
  const SESSION_CACHE_PREFIX = 'minna-media:v3:';
  const SESSION_CACHE_TTL = 30 * 60 * 1000;
  const loadCachedLookup = (key) => {
    try {
      const raw = sessionStorage.getItem(SESSION_CACHE_PREFIX + key);
      if (!raw) return null;
      const stored = JSON.parse(raw);
      if (!stored || Date.now() >= stored.expires || !Number.isFinite(stored.result?.observedAt) || Date.now()-stored.result.observedAt>=SESSION_CACHE_TTL || stored.result?.provider !== 'rakuten' || !isLikelyProductMatch(stored.result, key)) {
        sessionStorage.removeItem(SESSION_CACHE_PREFIX + key);
        return null;
      }
      return stored.result;
    } catch (_) { return null; }
  };
  const saveCachedLookup = (key, result) => {
    try {
      if (result?.provider === 'rakuten' && result?.imageUrl && isLikelyProductMatch(result, key)) {
        sessionStorage.setItem(SESSION_CACHE_PREFIX + key, JSON.stringify({result,expires:Date.now()+SESSION_CACHE_TTL}));
      }
    } catch (_) {}
  };

  const ACCESSORY_TERMS = [
    'メディアカバーマーケット','覗き見防止','のぞき見防止','ベルモンド','キーボードカバー','PETフィルム','Perfect Shield','EarProfit','専用ヘッドカバー','シリコーンケース','シリコンカバー','シリコーンカバー','手帳型ケース','付属充電ケース','充電ケース単品','用ケース','用カバー','替刃','替え刃','交換刃','ブラウン用','フォリオケース','folioケース','ミヤビックス','ラスタバナナ','トラックパッド用','パームレストフィルム','PDA工房','パームレスト用','パームレスト保護','OverLay Eye Protector','OverLay 9H','S10専用 外付水タンク','W3211800-WGSX','W3211800-GT','ローラーモップ×2','ローラーモップ2個','保護フィルム','液晶保護','保護シート','保護ガラス','強化ガラス','ガラスフィルム','カメラフィルム','レンズ保護',
    'ケース単品','ケースのみ','カバーのみ','収納ケース','保護ケース','シリコンケース','クリアケース','レザーケース','ハードケース','ソフトケース','キャリングケース','専用ケース',
    'バンド単品','バンドのみ','交換バンド','ウォッチバンド単品','交換ベルト','交換用ストラップ','専用ホルダー','スマホスタンド','充電台','充電スタンド','ドック',
    'イヤーピース','イヤーチップ','交換用','スキンシール','ステッカー','バンパー','専用ポーチ','交換パーツ','ダストプラグ','防塵シール',
    'タッチペン','スタイラス','キーボードケース','キーボードカバー','ペン先','替え芯','保護プロテクター',
    'ケーブル単品','ケーブルのみ','交換用ケーブル','充電ケーブル単品','usb-cケーブル単品','type-cケーブル単品','延長コード','電源コード','変換アダプタ','変換アダプター','変換プラグ',
    'screen protector','protective film','tempered glass','case cover','silicone case','protective case','carrying case','watch band','replacement band','strap',
    'keyboard case','stylus','pencil case','charging stand','charging dock','usb cable','type-c cable','power cable','adapter cable','replacement tips','ear tips',
    'モニターアーム','モニタースタンド','壁掛け金具','vesaマウント','ノートパソコンケース','ノートpcケース','パソコンバッグ','pcバッグ','スリーブケース','キーボードカバー','lanケーブル','イーサネットケーブル','ルータースタンド','ルーター収納','交換アンテナ','monitor arm','monitor stand','wall mount','vesa mount','laptop sleeve','laptop bag','router stand','ethernet cable','lan cable','replacement antenna','替えブラシ','交換ブラシ','ブラシヘッド','ドライヤーホルダー','掃除機スタンド','交換フィルター','交換バッテリー','ロボット掃除機用モップ','モップパッド','紙パック','ダストバッグ','空気清浄機フィルター','加湿フィルター','炊飯器内釜','内ぶた','しゃもじ','交換モップ','交換用モップ','サイドブラシ','メインブラシ','ローラーブラシ','ブラシローラー','フィルターセット','ダストボックス','集じん袋','集塵袋','ノズル','アタッチメント','脱臭フィルター','集じんフィルター','蒸気キャップ','パッキン','電源アダプター','ACアダプター','専用充電器','replacement filter','side brush','main brush','roller brush','mop cloth','dust bag','replacement mop','power adapter'
  ];
  const GENERIC_TOKENS = new Set([
    'wifi','wi-fi','gps','bluetooth','モデル','製品','充電器','charger','watch','ウォッチ','tablet','タブレット','ipad','galaxy','google','apple','samsung','huawei','xiaomi','garmin','lenovo','anker','cio','ugreen','belkin',
    'gb','mah','usb','type','ports','port','インチ','inch','laptop','notebook','ノートpc','ノートパソコン','monitor','display','モニター','ディスプレイ','router','ルーター'
  ]);
  const BRAND_TOKENS = ["apple","samsung","google","huawei","xiaomi","redmi","garmin","lenovo","anker","cio","ugreen","belkin","sony","jbl","bose","technics","nothing","earfun","beats","soundcore","pixel","galaxy","microsoft","dell","hp","asus","acer","msi","lg","panasonic","dynabook","fujitsu","vaio","benq","eizo","iodata","japannext","philips","gigabyte","tp-link","tplink","buffalo","nec","aterm","netgear","eero","elecom","oral-b","oralb","braun","refa","salonia","dyson","shark","hitachi","toshiba","irobot","roomba","switchbot","roborock","ecovacs","eufy","daikin","tiger","zojirushi","logicool","logitech","buffalo","sandisk","sharp"];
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

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const normalize = (value) => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const tokenize = (value) => String(value || '').normalize('NFKC').toLowerCase().replace(/[()（）［］\[\]{}]/g, ' ').split(/[^\p{L}\p{N}+.-]+/u).map((x) => x.trim()).filter(Boolean);
  const isAccessoryTitle = (title) => {
    const compact = normalize(title);
    return ACCESSORY_TERMS.some((term) => compact.includes(normalize(term)));
  };
  const expectedBrandAliases = (query) => {
    const compact = normalize(query);
    const aliases = BRAND_ALIAS_GROUPS.find((group) => group.some((brand) => compact.includes(normalize(brand))));
    if (aliases) return aliases;
    const direct = BRAND_TOKENS.find((brand) => compact.includes(normalize(brand)));
    return direct ? [direct] : [];
  };
  const meaningfulTokens = (value) => tokenize(value).filter((token) => {
    const clean = token.replace(/^\d+(gb|mah|w|mm)$/i, '$1').toLowerCase();
    if (!token || GENERIC_TOKENS.has(token) || GENERIC_TOKENS.has(clean)) return false;
    if (/^\d+$/.test(token) && token.length < 2) return false;
    return token.length >= 2 || /\d/.test(token);
  });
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
  const beatsBudsVariants = value => [...new Set([...String(value||'').normalize('NFKC').matchAll(/studio[\s_-]*buds(?:[\s_-]*(\+|plus\b|プラス))?/gi)].map(m=>m[1]?'plus':'standard'))];
const beatsBudsCompatible = (title,query) => {
  const wanted=beatsBudsVariants(query);
  if(!wanted.length||!String(query).toLowerCase().includes('beats'))return true;
  const found=beatsBudsVariants(title);
  return wanted.length===1&&found.length===1&&found[0]===wanted[0];
};
  const repairKey = q => beatsBudsVariants(q).join(',')==='plus' && normalize(q).match(/^beatsstudiobuds(?:plus|プラス)?$/) ? 'beatsstudiobudsplus' : normalize(q);
  const VERIFIED_REPAIR_ITEMS = {
  oralbpro3:{brand:['オーラルB','ブラウン'],model:'D5075135BK',kind:'電動歯ブラシ',terms:['PRO3']},
  audiotechnicaaths220bt:{brand:['オーディオテクニカ','audio-technica'],model:'ATH-S220BT',kind:'ヘッドホン' },
  "lenovoyogaslim7iauraedition": {"brand": ["Lenovo", "レノボ"], "model": "83HM001KJP", "kind": "ノートパソコン", "terms": ["Yoga Slim 7i", "Aura Edition"]},
  "sonywh1000xm4": {"brand":["ソニー"],"model":"WH-1000XM4","kind":"ヘッドセット"},
  "xiaomiwatchs4": {"brand":["MI"],"model":"WATCH S4","kind":"シルバー"},
  "oralbio7": {"brand":["Oral-B"],"model":"IOM72J22BDBK-W","kind":"電動歯ブラシ"},
  "dysonmicro15kg": {"brand":["Dyson"],"model":"SV21FF2","kind":"Micro 1.5kg"},
  "roborocksaros10r": {"brand":["Roborock"],"model":"Saros10R","kind":"ロボット掃除機"},
  "roborocks8maxvultra": {"brand":["Roborock"],"model":"S8 MaxV Ultra","kind":"ロボット掃除機"},
  "iodatagigacrystalcdgdq271ja": {"brand":["gigacrysta"],"model":"LCD-GDQ271JA","kind":"ゲーミングモニター"},
  "sonywf1000xm6": {"brand":["sony"],"model":"WF-1000XM6(B)","kind":"イヤホン"},
  "soundcorep42i": {"brand":["soundcore"],"model":"P42I","kind":"イヤホン"},
  "asuszenbooks14": {"brand":["asus"],"model":"UX5406SA-TU7321GR","kind":"ZENBOOK S"},
  "dell14plus": {"brand":["dell"],"model":"DB14250","kind":"14 Plus"},
  "hpomnibookultra14": {"brand":["hp"],"model":"AN0T7PA-AAAN","kind":"OmniBook Ultra 14"},
  "surfacelaptop138インチ": {"brand":["マイクロソフト"],"model":"ZGJ00020","kind":"Surface Laptop","terms":["13.8型"]},
  "surfacelaptop13インチ": {"brand":["microsoft"],"model":"EP2-30766","kind":"Surface Laptop","terms":["13 インチ"]},
  "ankerpowerbank10000mah30w": {"brand":["anker"],"model":"A1256011","kind":"Power Bank","terms":["10000mAh","30W"]},
  "sonywh1000xm5": {"brand":["sony"],"model":"WH-1000XM5(S)","kind":"ヘッドホン"},
  "tplinkdecox50": {"brand":["tp-link"],"model":"DECO X50","kind":"1-PACK"},
  "iphoneair": {"brand":["apple"],"model":"MG284J/A","kind":"iPhone Air","terms":["256GB"]},
  "huaweiwatchgt646mm": {"brand":["huawei"],"model":"WATCH GT6","kind":"46MM"},

  "belkinboostchargepro65wdualusbcgan": {"model":"WCH013DQWH","kind":"GaN","brand":["belkin"]},
  "cionovaportslimduoii45w2c": {"model":"CIO-G45W2C-N2-S-BK","kind":"45W","brand":["cio"]},
  "ブラウンシリーズ770n1200s": {"model":"70-N1200s","kind":"シェーバー","brand":["ブラウン"]},
  "philipssonicare9900prestige": {"model":"HX9992/21","kind":"電動歯ブラシ","brand":["sonicare"]},
  "macbookair15インチm4": {"model":"MC7A4J/A","kind":"MacBook Air","brand":["apple"]},
  "macbookpro14インチm5": {"model":"MDE04J/A","kind":"MacBook Pro","brand":["apple"]},
  "logicoolmxanywhere3sformac": {"model":"MX1800MSG","kind":"マウス","brand":["logicool"]},
  "belkinboostchargepowerbank10kwithdisplay": {"model":"BPB027FQPK","kind":"BELKIN","brand":["belkin"]},
  "belkinboostchargepowerbank10kwithintegratedcable": {"model":"BPB021FQBL","kind":"BELKIN","brand":["belkin"]},
  "belkinslimqi2対応マグネット式モバイルバッテリー10k": {"model":"BPD016","kind":"Slim","brand":["belkin"],"terms":["10000mAh","Qi2"]},
  "belkinultrachargepro10kqi225w": {"model":"BPD014","kind":"UltraCharge Pro","brand":["belkin"],"terms":["10000mAh","25W"]},
  "elecomストラップ型ケーブル付きモバイルバッテリー10000mah30w": {"model":"DE-C88-10000BK","kind":"モバイルバッテリー","brand":["エレコム","elecom"]},
  "smartcobytrio35wss20000mah": {"model":"SMARTCOBY TRIO 35W SS","kind":"モバイルバッテリー","brand":["cio"],"terms":["20000mAh"]},
  "smartcobytrio67wss20000mah": {"model":"CIO-MB67W2C1A-SSA20000-EE-BK","kind":"モバイルバッテリー","brand":["cio"],"terms":["20000mAh"]},
  "11インチipadprom5256gbwifi": {"model":"IPAD PRO 11","kind":"256GB","brand":["apple"],"terms":["WI-FI","2025"]},
  "11インチipada16128gbwifi": {"model":"IPAD WI-FI","kind":"128GB","brand":["apple"],"terms":["2025"]},
  "13インチipadprom5256gbwifi": {"model":"IPAD PRO 13","kind":"256GB","brand":["apple"],"terms":["WI-FI","2025"]},
  "galaxytabs10fe128gb": {"model":"SM-X520NZAAXJP","kind":"GALAXY Tab","brand":["samsung"]},
  "ipadminia17pro128gbwifi": {"model":"MXN63J/A","kind":"iPad mini","brand":["apple"],"terms":["128GB","Wi-Fi"]},
  "アイリスオーヤマkeot201b": {"model":"KEOT-201-B","kind":"トースター","brand":["アイリスオーヤマ"]},
  "elgatofacecamneo": {"model":"10WAE9901","kind":"Facecam Neo","brand":["elgato"]},
  "11インチipadair128gbwifi": {"model":"MH304J/A","kind":"iPad Air","brand":["apple"],"terms":["128GB","Wi-Fi","11インチ"]},
  "13インチipadair128gbwifi": {"model":"MH5N4J/A","kind":"iPad Air","brand":["apple"],"terms":["128GB","Wi-Fi","13インチ"]},

  "ankernanopowerbank5000mah225wusbc端子内蔵": {"brand":["anker","アンカー"],"model":"A1653N11","kind":"モバイルバッテリー"},
  "philipssonicare7100series": {"brand":["philips","フィリップス"],"model":"HX7421/11","kind":"電動歯ブラシ","terms":["7100"]},
  "toshibatorneovcclx73": {"brand":["toshiba","東芝"],"model":"VC-CLX73(C)","kind":"コードレスクリーナ"},
  "panasonicnanocareehna7m": {"brand":["panasonic","パナソニック"],"model":"EH-NA7M-H","kind":"ヘアードライヤー"},
  "dell27plus4kusbcs2725qc": {"brand":["dell","デル"],"model":"S2725QC-R","kind":"液晶ディスプレイ"},
  "acernitroxv275kp3": {"brand":["acer","エイサー"],"model":"XV275KP3BIIPRUZX","kind":"液晶ディスプレイ"},
  "panasonicnanocareehna2k": {"brand":["panasonic","パナソニック"],"model":"EH-NA2K-W","kind":"ヘアードライヤー"},
  "sharkevopowersystemneoiilc551j": {"brand":["shark","シャーク"],"model":"LC551JBK","kind":"スティッククリーナー"},
  "panasonicbistrosrv10bb": {"brand":["panasonic","パナソニック"],"model":"SR-V10BB-H","kind":"炊飯器"},
  "cionovaportduoii120w2c": {"brand":["cio","シーアイオー"],"model":"CIO-G120W2C-N2-BK","kind":"120W2C"},
  "cionovaportslimduoii65w2c": {"brand":["cio","シーアイオー"],"model":"CIO-G65W2C-N2-S-BK","kind":"65W"},
  "cionovaporttrioii140w3c": {"brand":["cio","シーアイオー"],"model":"CIO-G140W3C-N2-WH","kind":"140W3C"},
  "redmipad211インチ": {"brand":["xiaomi","シャオミ"],"model":"VHU5650JP","kind":"Redmi Pad 2","terms":["6G","128G"]},
  "aladdinグラファイトトースターcatg8a": {"brand":["aladdin","アラジン"],"model":"CAT-G8A","kind":"トースター","terms":["1枚"]},
  "dellultrasharp274kthunderbolthubu2725qe": {"brand":["dell","デル"],"model":"U2725QE","kind":"液晶ディスプレイ"},
  "lgultrafine27uq850v": {"brand":["lg"],"model":"27UQ850V-W","kind":"液晶ディスプレイ"},
  "switchbotお掃除ロボットs10": {"brand":["switchbot","スイッチボット"],"model":"S10","kind":"ロボット掃除機"},
  "xiaomigamingmonitorgpro27i": {"brand":["xiaomi","シャオミ"],"model":"G Pro 27i","kind":"ゲーミングモニター"},
  "panasonicnanocareehna0k": {"brand":["panasonic","パナソニック"],"model":"EH-NA0K-H","kind":"ヘアードライヤー"},
  "logicoolsignatureslimkeyboardk950": {"brand":["logicool","ロジクール"],"model":"K950GR","kind":"キーボード"},
  "ankerpowerbank25000mahbuiltin巻取り式usbc": {"brand":["anker","アンカー"],"model":"Power Bank","kind":"165W","terms":["25000mAh","165W","巻取り式USB-C"]},
  "roomba105comboautoempty": {"brand":["roomba","ルンバ","irobot","アイロボット"],"modelAliases":["105 コンボ"],"model":"105 Combo","kind":"ロボット掃除機","terms":["AutoEmpty"]},
  "beatsstudiobudsplus": {"brand":["beats","ビーツ"],"model":"Studio Buds +","kind":"イヤホン"},
  "earfunairpro4i": {"brand":["earfun","イヤーファン"],"model":"Air Pro 4i","kind":"イヤホン"},
  "sharpcvr180": {"brand":["sharp","シャープ"],"model":"CV-R180-W","kind":"除湿機"},
  "logicoolaltokeysk98m": {
    "model": "K98M",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolpopiconkeys": {
    "model": "POP ICON KEYS",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolk250compact": {
    "model": "K250",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolwavekeys": {
    "model": "K820",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolk780multidevice": {
    "model": "K780",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolm331nsilentplus": {
    "model": "M331n",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolpebblemouse2m350s": {
    "model": "M350s",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolsignatureplusm750": {
    "model": "M750M",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolmxanywhere3s": {
    "model": "MX1800",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolmarathonmousem705m": {
    "model": "M705m",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolsignaturecomfortm840l": {
    "model": "M840L",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolergom575sp": {
    "model": "M575SP",
    "kind": "マウス",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "logicoolkeystogo2": {
    "model": "iK1043GRU",
    "kind": "キーボード",
    "brand": [
      "logicool",
      "ロジクール"
    ]
  },
  "panasonicnanocareehna9f": {
    "model": "EH-NA9F",
    "kind": "ドライヤー",
    "brand": [
      "panasonic",
      "パナソニック"
    ]
  },
  "panasonicnanocareehna9m": {
    "model": "EH-NA9M",
    "kind": "ドライヤー",
    "brand": [
      "panasonic",
      "パナソニック"
    ]
  },
  "panasonicnanocareultimateehnc80": {
    "model": "EH-NC80",
    "kind": "ドライヤー",
    "brand": [
      "panasonic",
      "パナソニック"
    ]
  },
  "anker323charger33w": {
    "model": "323 Charger",
    "kind": "充電器",
    "brand": [
      "anker",
      "アンカー"
    ],
    "terms": [
      "33W"
    ]
  },
  "ankerzolopowerbank10000": {
    "model": "Zolo Power Bank",
    "kind": "モバイルバッテリー",
    "brand": [
      "anker",
      "アンカー"
    ],
    "terms": [
      "10000mAh",
      "30W",
      "USB-Cケーブル"
    ]
  }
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
  const isLikelyProductMatch = (result, query) => {
    if(repairKey(query)==='msiprestige13aievo'&&!/prestige[\s-]*13[\s-]*ai\s*(?:\+|plus)[\s-]*evo/i.test(String(result?.title).normalize('NFKC')))return false;
    const title = result?.title || '';
    if(!airPro4Compatible(title,query)||!liberty5Compatible(title,query)||!beatsBudsCompatible(title,query)||!redmiPad2Compatible(title,query)||!initialFacecamCompatible(title,query))return false;
    const q = repairKey(query);
    // A feature boundary in the verified Belkin listings joins two unrelated words after normalization.
    const accessoryTitle = q === 'roborocks8maxvultra' && result.verifiedCatalogModel === q
      ? title.replace(/5way全自動ドック搭載/i, '')
      : q === 'belkinslimqi2対応マグネット式モバイルバッテリー10k'
      ? title.replace(/3台同時充電\s+スタンド付き/g, '3台同時充電')
      : q === 'belkinultrachargepro10kqi225w' ? title.replace(/ワイヤレス充電\s+スタンド付き/g, 'ワイヤレス充電') : title;
    if (!title || isAccessoryTitle(accessoryTitle)) return false;
    const t = normalize(title);
    if (result.provider === 'rakuten' && result.sourceType === 'product') {
      const catalog = {
        elecommxgxl30bbskbk: ['4549550285490', 'エレコム', 'マウス', 'XLサイズ'],
        elecomtkqt30dmbk: ['4549550274265', 'エレコム', 'キーボード', '静音'],
        logicoolmxvertical: ['4943765048978', 'ロジクール', 'MX Vertical', 'MXV1s'],
        logicoolk580slim: ['4943765060185', 'ロジクール', 'K580スリム', 'K580OW'],
        xiaomiwatchs441mm: ['6932554436803', 'MI WATCH S4 41MM', 'ミントグリーン']
      };
      if (Object.hasOwn(catalog, q)) {
        const [jan, ...terms] = catalog[q];
        if (result.productCode === jan) return terms.every(term => t.includes(normalize(term)));
      }
    }
    if (q === 'logicoolmxkeyss' && t.includes('formac')) return false;
    if (q === 'logicoolmxkeyssformac' && result.provider === 'rakuten' && result.sourceType === 'item' &&
        t.includes('ロジクール') && t.includes('キーボード') && t.includes('mxkeyssformackx800smsg')) return true;
    if (q === 'logicoolmxkeyss' && result.provider === 'rakuten' && result.sourceType === 'item' &&
        t.includes('ロジクールmxkeyss') && t.includes('キーボード') && t.includes('kx800sgr')) return true;
    const repair=Object.hasOwn(VERIFIED_REPAIR_ITEMS,q)?VERIFIED_REPAIR_ITEMS[q]:null;
    if(q==='roborocksaros10r'&&/交換|消耗品|クリーナー液|洗剤|フロアクリーナー|中古|ジャンク/.test(t))return false;
    if(repair)return result.provider==='rakuten'&&result.verifiedCatalogModel===q&&repair.brand.some(b=>t.includes(normalize(b)))&&[repair.model,...(repair.modelAliases||[])].some(m=>t.includes(normalize(m)))&&t.includes(normalize(repair.kind))&&(repair.terms||[]).every(term=>t.includes(normalize(term)));
    if (q === 'xiaomiwatchs4' && t.includes('41mm')) return false;
    if (!catalogVariant(t,q)) return false;
    if (q && t.includes(q)) return true;

    const brandAliases = expectedBrandAliases(query);
    if (brandAliases.length && !brandAliases.some((brand) => t.includes(normalize(brand)))) return false;

    // Exact model identifiers confirmed in official Logicool Rakuten listings.
    // Use only the exact catalog query and require both the brand and model;
    // accessory rejection and brand checks above remain active.
    const exactLogicoolModels={
      logicoolc922nprohd:'c922n',
      logicoolpebblekeys2k380s:'k380s',
      logicoolsignatureslimsolark980:'k980'
    };
    const exactLogicool=exactLogicoolModels[q];
    if(exactLogicool && (t.includes('logicool')||t.includes('ロジクール')) && t.includes(exactLogicool))return true;

    const tokens = meaningfulTokens(query);
    const modelTokens = tokens.filter((token) => /\d/.test(token) && normalize(token).length >= 2);
    if (modelTokens.length && !modelTokens.every((token) => t.includes(normalize(token)))) return false;
    if (!tokens.length) return true;
    const matched = tokens.filter((token) => t.includes(normalize(token)));
    const distinctive = tokens.filter((token) => /\d/.test(token) || token.length >= 4);
    const distinctiveMatched = distinctive.filter((token) => t.includes(normalize(token)));

    if (tokens.length <= 2) return matched.length >= 1 && (!distinctive.length || distinctiveMatched.length >= 1);
    const ratio = matched.length / tokens.length;
    return ratio >= 0.55 && (!distinctive.length || distinctiveMatched.length >= Math.min(2, distinctive.length));
  };

  const enqueueApiRequest = (task) => {
    const run = queueTail.then(async () => {
      const waitMs = Math.max(0, MIN_API_INTERVAL_MS - (Date.now() - lastApiRequestAt));
      if (waitMs) await sleep(waitMs);
      lastApiRequestAt = Date.now();
      return task();
    });
    queueTail = run.catch(() => null);
    return run;
  };

  const addStyles = () => {
    if (document.getElementById('affiliate-product-media-style')) return;
    const style = document.createElement('style');
    style.id = 'affiliate-product-media-style';
    style.textContent = `

      .earphone-product-gallery{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px!important;margin:16px 0 26px!important}
      .earphone-product-gallery .earphone-product-tile{min-width:0;display:flex;align-items:center;gap:12px;border:1px solid #dfe7f1;border-radius:16px;padding:10px;background:#fff}
      .earphone-product-gallery .earphone-product-photo{display:flex;align-items:center;justify-content:center;flex:0 0 74px;height:74px;background:#f3f7fd;border-radius:12px;overflow:hidden}
      .earphone-product-gallery .earphone-product-photo .api-product-thumb{width:100%;height:100%;border:0;border-radius:0;box-shadow:none}
      .earphone-product-gallery .earphone-product-photo img{object-fit:contain}
      .earphone-product-gallery .earphone-photo-fallback{font-size:29px}
      .earphone-product-gallery .earphone-product-title{min-width:0;flex:1;display:block!important;overflow-wrap:anywhere;font-size:12px!important;line-height:1.5;color:#24486e;font-weight:800;text-decoration:none}
      @media(max-width:900px){.earphone-product-gallery{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:590px){.earphone-product-gallery{grid-template-columns:1fr!important}.earphone-product-gallery .earphone-product-photo{flex-basis:68px;height:68px}}
      .api-product-thumb{display:flex;align-items:center;justify-content:center;width:86px;height:86px;border:1px solid #e1e8f1;border-radius:18px;background:#fff;overflow:hidden;text-decoration:none;box-shadow:0 6px 18px rgba(30,61,102,.05)}
      .api-product-thumb img{display:block;width:100%;height:100%;object-fit:contain;background:#fff}
      .api-product-thumb[data-provider="amazon"]::after,.api-product-thumb[data-provider="rakuten"]::after{content:attr(data-label);position:absolute;clip:rect(0 0 0 0);clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap}
      .big-product-icon.api-media-ready{padding:0!important;overflow:hidden;background:#fff!important}
      .big-product-icon.api-media-ready a{width:100%;height:100%;display:flex;align-items:center;justify-content:center}
      .big-product-icon.api-media-ready img{width:100%;height:100%;object-fit:contain;background:#fff}
      .catalog-api-media{float:left;margin:0 12px 8px 0;width:82px;height:82px}
      .product-visual.api-media-ready{font-size:0!important;padding:0!important;overflow:hidden;background:#fff!important}
      .product-visual.api-media-ready a,.product-visual.api-media-ready img{display:block;width:100%;height:100%}
      .product-visual.api-media-ready img{object-fit:contain;background:#fff}
      .api-detail-media{margin:8px 0 20px;width:200px;height:200px;max-width:100%}
      .catalog-detail-visual{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:220px;height:220px;max-width:100%;margin:14px 0 20px;border:1px solid #e1e9f4;border-radius:18px;background:#f6f9fe;color:#8291a6}
      .catalog-detail-visual .catalog-fallback-icon{font-size:56px;line-height:1.2}
      .catalog-detail-visual small{font-size:11px}
      .catalog-detail-visual.api-media-ready .api-product-thumb{width:100%;height:100%;border:0;box-shadow:none;border-radius:0}
      .api-compare-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:20px 0 26px}
      .api-compare-photo{display:flex;align-items:center;justify-content:center;width:100%;height:140px;overflow:hidden;border:1px solid #e1e9f4;background:#fff;border-radius:16px}
      .api-compare-photo .api-product-thumb{width:100%;height:100%;border:0;border-radius:0;box-shadow:none}
      .api-compare-photo .api-product-thumb img{object-fit:contain}
      .api-compare-photo .api-placeholder{font-size:13px;color:#8695a8}
      .api-compare-gallery .api-compare-tile{min-width:0;border:1px solid #e5eaf3;background:#f9fbfe;border-radius:20px;padding:12px}
      .api-compare-gallery .api-compare-tile p{font-size:12px;font-weight:800;line-height:1.5;margin:9px 0 1px;color:#33465f;overflow-wrap:anywhere}
      .api-compare-gallery .api-compare-note{grid-column:1/-1;margin:0;font-size:10px;color:#8594a7}
      .api-affiliate-note{font-size:10px;color:#7f8da0;line-height:1.55;margin:8px 0 0}
      .api-credit{margin-top:8px;font-size:10px}.api-credit a{color:inherit}
      .api-market-price{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;margin:8px 0 14px;font-size:11px;color:#6f7f92}
      .api-market-price strong{font-size:17px;color:#173b6a}.api-market-price small{font-size:10px;color:#8492a5}
      .api-market-price-inline{font-weight:800!important;color:#0f6cf9!important}
      @media(max-width:680px){.api-product-thumb{width:70px;height:70px;border-radius:15px}.catalog-api-media{width:68px;height:68px;margin-right:9px}.api-detail-media{width:170px;height:170px}.catalog-detail-visual{width:175px;height:175px}.api-compare-photo{height:104px}.api-compare-gallery{gap:9px}.api-compare-gallery .api-compare-tile{padding:9px}}
    `;
    document.head.appendChild(style);
  };

  const fetchLookup = async (key, provider = 'auto', attempt = 0) => {
    const providerPart = provider === 'auto' ? '' : `&provider=${encodeURIComponent(provider)}`;
    const url = `/api/product-media?q=${encodeURIComponent(key)}&v=${encodeURIComponent(MEDIA_API_VERSION)}${providerPart}`;
    const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (response.status === 429 && attempt < 2) {
      await sleep(1400 * (attempt + 1));
      return fetchLookup(key, provider, attempt + 1);
    }
    if (!response.ok) return null;
    const data = await response.json();
    return data?.ok ? data.result : null;
  };

  const lookup = async (name) => {
    const key = name.trim();
    if (!key) return null;
    const cached=cache.get(key);
    if(cached&&Number.isFinite(cached.observedAt)&&Date.now()-cached.observedAt<SESSION_CACHE_TTL)return cached;
    cache.delete(key);
    if (pending.has(key)) return pending.get(key);
    const stored = loadCachedLookup(key);
    if (stored) { cache.set(key, stored); return stored; }

    const request = enqueueApiRequest(async () => {
      // Only show Rakuten API images and return a real Rakuten product URL.
      // Never reuse a product image if model matching failed.
      const result = await fetchLookup(key, 'rakuten');
      return result?.provider === 'rakuten' && isLikelyProductMatch(result, key) ? result : null;
    }).then((result) => {
      // Do not persist a negative lookup: temporary rate limits or provider errors
      // must be retryable on the gateway without refreshing the whole browser.
      if (result) { result.observedAt=Date.now(); cache.set(key, result); saveCachedLookup(key, result); }
      return result;
    }).catch(() => null).finally(() => pending.delete(key));

    pending.set(key, request);
    return request;
  };

  const affiliateDisclosure = (provider) => {
    const footer = document.querySelector('footer');
    const target = footer?.firstElementChild || footer || document.body;
    if (provider === 'amazon' && !document.getElementById('amazon-associate-disclosure')) {
      const note = document.createElement('p');
      note.id = 'amazon-associate-disclosure';
      note.className = 'api-affiliate-note';
      note.textContent = 'Amazonのアソシエイトとして、みんなの比較表は適格販売により収入を得ています。';
      target.appendChild(note);
    }
    if (provider === 'rakuten' && !document.getElementById('rakuten-affiliate-disclosure')) {
      const note = document.createElement('p');
      note.id = 'rakuten-affiliate-disclosure';
      note.className = 'api-affiliate-note';
      note.textContent = 'PR：当サイトは楽天アフィリエイトを利用しています。商品画像は楽天APIの提供データを掲載しています。';
      target.appendChild(note);
    }
    if (provider === 'rakuten' && !document.querySelector('a[href="https://developers.rakuten.com/"]')) {
      const wrap = document.createElement('div');
      wrap.className = 'api-credit';
      wrap.insertAdjacentHTML('beforeend', '<a href="https://developers.rakuten.com/" target="_blank" rel="noopener noreferrer">Supported by Rakuten Developers</a>');
      target.appendChild(wrap);
    }
  };

  const officialRakutenAffiliate = (result) => {
    try {const u = new URL(result?.affiliateUrl || ''); return result?.isAffiliate === true && u.protocol === 'https:' && u.hostname === 'hb.afl.rakuten.co.jp' ? u.toString() : null;} catch (_) {return null;}
  };
  const affiliateGateway = (name) => `/rakuten/?q=${encodeURIComponent(name)}`;
  const imageLink = (result, name, extraClass = '') => {
    const link = document.createElement('a');
    link.className = `api-product-thumb ${extraClass}`.trim();
    const verified = officialRakutenAffiliate(result);
    link.href = verified || affiliateGateway(name);
    link.target = '_blank';
    link.rel = verified ? 'nofollow noopener noreferrer sponsored' : 'noopener noreferrer';
    link.dataset.provider = result.provider;
    link.dataset.label = `${result.provider === 'amazon' ? 'Amazon' : '楽天'}の商品画像`;
    link.dataset.track = result.provider === 'amazon' ? 'amazon_click' : 'rakuten_click';
    link.dataset.product = name;
    if (verified) link.dataset.affiliate = 'rakuten';
    link.setAttribute('aria-label', verified ? `${name}を楽天のPRリンクで見る` : `${name}の楽天PRリンクを確認する`);
    const img = document.createElement('img');

    img.alt = `${name} 商品画像`;
    img.loading = extraClass==='api-detail-media'?'eager':'lazy';
    img.decoding = 'async';
    if (result.width) img.width = result.width;
    if (result.height) img.height = result.height;
    img.fetchPriority = extraClass==='api-detail-media'?'high':'low';
    img.src = result.imageUrl;
    link.appendChild(img);
    affiliateDisclosure(result.provider);
    return link;
  };

  const marketPrice = (result) => {
    const value = Number(result?.price);
    return result?.provider === 'rakuten' && Number.isFinite(value) && value > 0 ? value : null;
  };

  const marketPriceText = (result) => {
    const value = marketPrice(result);
    return value ? `¥${Math.round(value).toLocaleString('ja-JP')}` : '';
  };

  const addMarketPrice = (scope, result, mode = 'detail') => {
    const value = marketPrice(result);
    if (!scope || !value || scope.querySelector?.('[data-live-market-price="1"]')) return;
    if (mode === 'catalog') {
      const specs = scope.querySelector?.('.specs');
      if (!specs) return;
      const chip = document.createElement('span');
      chip.className = 'api-market-price-inline';
      chip.dataset.liveMarketPrice = '1';
      chip.textContent = `楽天参考 ${marketPriceText(result)}`;
      chip.title = (Number.isFinite(result.observedAt)?new Date(result.observedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'確認。':'確認日時不明。')+'販売店・セール等で変動します。';
      const stamp=document.createElement('small');stamp.className='api-price-observed';stamp.textContent=Number.isFinite(result.observedAt)?new Date(result.observedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'確認':'確認日時不明';chip.append(stamp);
      specs.appendChild(chip);
      return;
    }
    const row = document.createElement('div');
    row.className = 'api-market-price';
    row.dataset.liveMarketPrice = '1';
    row.innerHTML = `<span>楽天市場参考価格</span><strong>${marketPriceText(result)}</strong><small>確認日時不明・販売店やセールで変動</small>`;
    if(Number.isFinite(result.observedAt)){row.querySelector('small').textContent=new Date(result.observedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'取得・販売店やセールで変動';}
    const anchor = scope.querySelector?.('.product-visual, .api-detail-media, h1');
    if (anchor) anchor.insertAdjacentElement('afterend', row);
  };

  const replaceVisualSafely = (visual, result, name) => {
    if (!visual || !result?.imageUrl) return;
    const fallback = visual.innerHTML;
    const link = imageLink(result, name);
    const img = link.querySelector('img');
    if(img&&location.pathname.includes("/products/")){img.loading="eager";img.fetchPriority="high"}
    img?.addEventListener('error', () => {
      visual.classList.remove('api-media-ready');
      visual.innerHTML = fallback;
    }, { once: true });
    visual.textContent = '';
    visual.classList.add('api-media-ready');
    visual.appendChild(link);
  };

  const applyRakutenAffiliateLink = (scope, result, name) => {
    if (!scope || result?.provider !== 'rakuten') return;
    const buttons = scope.querySelectorAll?.('.market-btn.rakuten') || [];
    for (const button of buttons) {
      if (button.dataset.verifiedAffiliate === '1') continue;
      const destination = officialRakutenAffiliate(result);
      const realAffiliate = Boolean(destination);
      if (!destination) {
        const internal = affiliateGateway(name);
        if (button.getAttribute('href') !== internal) button.setAttribute('href',internal);
        button.textContent = '楽天のPRリンクを確認';
        delete button.dataset.affiliate;
        delete button.dataset.affiliateVerified;
        button.dataset.affiliateStatus = 'unavailable';
        button.rel = 'noopener noreferrer';
        continue;
      }
      button.href = destination;
      button.dataset.track = 'rakuten_click';
      button.dataset.product = name || '';
      if (realAffiliate) {
        button.dataset.affiliate = 'rakuten';
        button.rel = 'nofollow noopener noreferrer sponsored';
        button.title = '楽天アフィリエイトの販売ページ';
        button.textContent = '楽天で見る（PR）';
        button.dataset.affiliateVerified = '1';
        button.dataset.affiliateStatus = 'verified';
      } else {
        delete button.dataset.affiliate;
        button.rel = 'nofollow noopener noreferrer';
        button.title = '楽天の販売ページ（成果報酬リンクとは限りません）';
        button.textContent = '楽天で探す（通常リンク）';
        delete button.dataset.affiliateVerified;
      }
    }
  };

  const enhanceReactCard = async (card) => {
    if (card.dataset.apiMediaProcessed) return;
    card.dataset.apiMediaProcessed = '1';
    const name = card.querySelector('.rank-main h3')?.textContent?.trim();
    const visual = card.querySelector('.big-product-icon');
    if (!name || !visual) return;
    const result = await lookup(name);
    if (!result) return;
    applyRakutenAffiliateLink(card, result, name);
    addMarketPrice(card, result, 'catalog');
    if (!result.imageUrl) return;
    replaceVisualSafely(visual, result, name);
  };

  const enhanceCatalogCard = async (card) => {
    if (card.dataset.apiMediaProcessed) return;
    card.dataset.apiMediaProcessed = '1';
    const name = card.querySelector('h3')?.textContent?.trim();
    const content = card.children?.[1];
    if (!name || !content) return;
    const result = await lookup(name);
    if (!result) return;
    applyRakutenAffiliateLink(card, result, name);
    addMarketPrice(card, result, 'catalog');
    if (!result.imageUrl) return;
    const legacyVisual = card.querySelector('.legacy-product-visual');
    if (legacyVisual) { replaceVisualSafely(legacyVisual, result, name); return; }
    const media = imageLink(result, name, 'catalog-api-media');
    const img = media.querySelector('img');
    img?.addEventListener('error', () => media.remove(), { once: true });
    const brand = content.querySelector('.brand');
    if (brand) brand.insertAdjacentElement('afterend', media);
    else content.prepend(media);
  };

  const addImageZoom=(main,visual,result,name)=>{
    if(!visual||!result.imageUrl||main.querySelector('.ux-image-zoom-button'))return;
    let source;try{source=new URL(result.imageUrl);if(source.protocol!=='https:')return}catch{return}
    const img=visual.querySelector('img');if(!img)return;
    const button=document.createElement('button');button.type='button';button.className='ux-image-zoom-button';button.textContent='商品画像を拡大';
    const mount=()=>{if(!button.isConnected&&img.isConnected&&img.naturalWidth>0)visual.after(button)};
    if(img.complete)mount();else img.addEventListener('load',mount,{once:true});
    img.addEventListener('error',()=>button.remove(),{once:true});
    button.addEventListener('click',()=>{
      const dialog=document.createElement('dialog');dialog.className='ux-image-dialog';dialog.setAttribute('aria-label',name+'の商品画像');
      const heading=document.createElement('strong');heading.textContent=name;
      const close=document.createElement('button');close.type='button';close.textContent='閉じる';
      const photo=document.createElement('img');photo.src=source.href;photo.alt=name+'の商品画像';
      const note=document.createElement('p');note.textContent='取得済み画像を表示しています。元画像の解像度以上の詳細は確認できません。';
      dialog.append(close,heading,photo,note);document.body.append(dialog);
      close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{dialog.remove();button.focus()},{once:true});
      dialog.showModal();close.focus();
    });
  };
  const enhanceDetailPage = async () => {
    if (!location.pathname.includes('/products/')) return;
    const main = document.querySelector('.guide-main');
    const heading = main?.querySelector('h1');
    if (!main || !heading || main.dataset.apiMediaProcessed) return;
    main.dataset.apiMediaProcessed = '1';
    const name = heading.textContent.replace(/を比較.*$/,'').replace(/詳細.*$/,'').trim();
    if (!name) return;
    const result = await lookup(name);
    if (!result) {
      const fallback = main.querySelector('.catalog-detail-visual small');
      if (fallback) fallback.textContent = '楽天画像は未取得';
      return;
    }
    applyRakutenAffiliateLink(main, result, name);
    addMarketPrice(main, result, 'detail');
    if (!result.imageUrl) return;
    const existing = main.querySelector('.product-visual');
    if (existing) {
      replaceVisualSafely(existing, result, name);
      addImageZoom(main,existing,result,name);
    } else {
      const media = imageLink(result, name, 'api-detail-media');
      const img = media.querySelector('img');
      img?.addEventListener('error', () => media.remove(), { once: true });
      heading.insertAdjacentElement('afterend', media);
      addImageZoom(main,media,result,name);
    }
  };

  const enhanceCompareGallery = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length !== 3 || parts[1] !== 'compare') return;
    const main = document.querySelector('.guide-main');
    const heading = main?.querySelector('h1');
    if (!main || !heading || main.querySelector('[data-compare-product-gallery]')) return;
    const headings = [...(main.querySelector('table thead tr')?.querySelectorAll('th') || [])];
    if (headings.length !== 3) return;
    const names = headings.slice(1).map((h) => h.textContent.trim());
    if (names.some((name) => !name)) return;

    const gallery = document.createElement('div');
    gallery.className = 'api-compare-gallery';
    gallery.dataset.compareProductGallery = '1';
    for (const name of names) {
      const tile = document.createElement('div');
      tile.className = 'api-compare-tile';
      const visual = document.createElement('div');
      visual.className = 'api-compare-photo';
      const placeholder = document.createElement('span');
      placeholder.className = 'api-placeholder';
      placeholder.textContent = '商品画像未取得';
      visual.appendChild(placeholder);
      const label = document.createElement('p');
      label.textContent = name;
      tile.append(visual, label);
      gallery.appendChild(tile);

      lookup(name).then((result) => {
        if (!result?.imageUrl || !visual.isConnected) return;
        const link = imageLink(result, name);
        link.querySelector('img')?.addEventListener('error', () => visual.replaceChildren(placeholder), {once:true});
        visual.replaceChildren(link);
      });
    }
    const note = document.createElement('p');
    note.className = 'api-compare-note';
    note.textContent = '取得できた商品画像のみ表示します。画像を押すと販売元のページへ移動します。';
    gallery.appendChild(note);
    (main.querySelector('.lead') || heading).insertAdjacentElement('afterend', gallery);
  };


  const enhanceEarphoneHub = () => {
    if (!['/earphones/','/earphones'].includes(location.pathname)) return;
    const links = [...document.querySelectorAll('.guide-main .related a[href^="/earphones/products/"]')];
    if (links.length < 10) return;
    const parent = links[0].parentElement;
    if (!parent || parent.dataset.productGalleryReady) return;
    parent.dataset.productGalleryReady = '1';
    parent.classList.add('earphone-product-gallery');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const name = entry.target.dataset.productName;
        const holder = entry.target.querySelector('.earphone-product-photo');
        if (!name || !holder) continue;
        lookup(name).then((result) => {
          if (!result?.imageUrl || !holder.isConnected) return;
          const previous = holder.firstElementChild;
          const photo = imageLink(result,name);
          photo.querySelector('img')?.addEventListener('error',()=>holder.replaceChildren(previous),{once:true});
          holder.replaceChildren(photo);
        });
      }
    },{rootMargin:'140px 0px'});
    links.forEach((link) => {
      const raw = link.textContent.trim();
      const name = raw.split(/\s+/).slice(1).join(' ') || raw;
      const tile = document.createElement('article');
      tile.className = 'earphone-product-tile';
      tile.dataset.productName = name;
      const photo = document.createElement('div');
      photo.className = 'earphone-product-photo';
      const icon = document.createElement('span');
      icon.className = 'earphone-photo-fallback';
      icon.textContent = '🎧';
      icon.setAttribute('aria-label','商品画像未取得');
      photo.append(icon);
      link.classList.add('earphone-product-title');
      tile.append(photo,link);
      parent.append(tile);
      observer.observe(tile);
    });
  };

  const observeCards = () => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        if (entry.target.matches('.rank-card')) enhanceReactCard(entry.target);
        else enhanceCatalogCard(entry.target);
      });
    }, { rootMargin: '250px 0px' });

    const scan = () => {
      document.querySelectorAll('.rank-card:not([data-api-media-processed]), .guide-main .list>.card:not([data-api-media-processed])').forEach((card) => observer.observe(card));
    };
    scan();
    const targets = [document.getElementById('root'), document.getElementById('list')].filter(Boolean);
    targets.forEach((target) => new MutationObserver(scan).observe(target, { childList: true, subtree: true }));
  };

  // Shared, read-only lookup used by lazy thumbnails in the global 430-product search.
  window.minnaRakutenMediaLookup = lookup;
  const start = () => {
    addStyles();
    enhanceDetailPage();
    enhanceCompareGallery();
    enhanceEarphoneHub();
    document.querySelectorAll('[data-model-photo]').forEach(holder=>{
      const name=holder.dataset.modelPhoto;
      if(!name||holder.dataset.photoStarted)return;
      holder.dataset.photoStarted='1';
      const render=async()=>{
        const result=await lookup(name);
        if(!result?.imageUrl||!holder.isConnected)return;
        const photo=imageLink(result,name);
        photo.querySelector('img')?.addEventListener('error',()=>photo.remove(),{once:true});
        holder.prepend(photo);
      };
      if(!window.IntersectionObserver){render();return;}
      const io=new IntersectionObserver(rows=>{if(rows.some(r=>r.isIntersecting)){io.disconnect();render();}});
      io.observe(holder);
    });
    observeCards();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
