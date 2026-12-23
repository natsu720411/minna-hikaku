// Search-intent improvements for existing guides. No new URLs or product data.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv.find(x=>x.startsWith('--target='))?.slice(9)||'public');
const check=process.argv.includes('--check');
const file=u=>path.join(root,u.slice(1),'index.html');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const entries=[
  {
    "url": "/laptops/student/",
    "title": "大学生向けノートパソコンの選び方｜Windows・Mac・重さ・予算",
    "h1": "大学生向けノートパソコンの選び方",
    "lead": "入学後のレポート、オンライン授業、通学に使うノートPCを比較。まず大学指定のOS・ソフト・必要メモリを確認し、持ち運びや予算に合う機種から絞り込みます。",
    "heading": "学部・授業の使い方から候補を選ぶ",
    "body": "<ul><li><b>レポート・資料閲覧：</b>13〜14型を出発点に、毎日の携帯重量と文書作成環境を確認。大学推奨がmacOSならMacBook Air 13 M4、WindowsならSurface Laptop 13も比較候補。</li><li><b>理工系・専門ソフト：</b>CAD・解析ソフト・実験機器の対応OSとCPUを先に確認。Windows指定でもArm版Windowsで必須ソフトが動くか要確認。x86系PCの候補としてThinkPad X1 Carbon Gen 13も比較できます。</li><li><b>予算：</b>仮に総額15万円、周辺機器1万円・保証1万円を確保するなら本体上限は13万円。学割や大学生協の保証条件も比較し、現時点の販売価格を確認します。</li></ul><p>機種例は掲載済みモデルの比較用で、学部指定を満たすことや現在の価格を保証しません。</p>",
    "links": [
      [
        "/laptops/products/macbook-air-13-m4/",
        "MacBook Air 13 M4"
      ],
      [
        "/laptops/products/surface-laptop-13/",
        "Surface Laptop 13"
      ],
      [
        "/laptops/products/thinkpad-x1-carbon-gen13/",
        "ThinkPad X1 Carbon Gen 13"
      ],
      [
        "/laptops/compare/macbook-air-13-m4-vs-surface-laptop-13/",
        "MacBook AirとSurfaceの違い"
      ],
      [
        "/laptops/lightweight/",
        "軽量ノートPC"
      ]
    ]
  },
  {
    "url": "/laptops/lightweight/",
    "title": "軽量ノートパソコン比較｜1kg前後・13〜14型の持ち運びやすさ",
    "h1": "軽量ノートパソコンを比較｜1kg前後と持ち運び",
    "lead": "本体の重さだけでなく、ACアダプターやUSB-C充電器を含めた通学・通勤時の総重量で選びましょう。掲載モデルから13〜14型の候補を比べられます。",
    "heading": "1kg台の差は荷物全体で考える",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>モデル例</th><th>本体公称重量</th><th>メーカー仕様</th></tr></thead><tbody><tr><th><a href=\"/laptops/products/thinkpad-x1-carbon-gen13/\">ThinkPad X1 Carbon Gen 13 Aura Edition</a></th><td>1kg未満の構成</td><td><a href=\"https://www.lenovo.com/jp/ja/article/tieup/thinkpad-x1-carbon-gen13/\">Lenovo</a></td></tr><tr><th><a href=\"/laptops/products/surface-laptop-13/\">Surface Laptop 13（第1世代）</a></th><td>1.22kg</td><td><a href=\"https://www.microsoft.com/ja-jp/store/configure/surface-laptop-13-inch/8mzbmmcjzqv3\">Microsoft</a></td></tr><tr><th><a href=\"/laptops/products/macbook-air-13-m4/\">MacBook Air 13 M4</a></th><td>1.24kg</td><td><a href=\"https://support.apple.com/ja-jp/122209\">Apple</a></td></tr></tbody></table></div><p>例：本体1.24kg、充電器とケーブル合計250g、ケース150gなら、持ち運ぶ合計は1.64kg。充電器を持たずに済むかも含めて選ぶと、重量だけの比較より実用的です。構成で重量が異なる場合は販売仕様をご確認ください。</p>",
    "links": [
      [
        "/laptops/battery/",
        "電池持ち重視の選び方"
      ],
      [
        "/laptops/student/",
        "大学生のノートPC選び"
      ]
    ]
  },
  {
    "url": "/laptops/battery/",
    "title": "バッテリーが長持ちするノートパソコンの選び方｜駆動時間・充電",
    "h1": "バッテリーが長持ちするノートパソコンの選び方",
    "lead": "ノートPCの駆動時間は試験条件によって変わります。授業・外出先・出張で使う時間と、充電できる場所を基準に比較します。",
    "heading": "公称時間と自分の使用時間を分ける",
    "body": "<ul><li><b>測定条件：</b>JEITA 3.0は動画再生時とアイドル時の結果を別々に表示します。別のメーカー独自試験やオンライン会議の実使用時間と単純比較しないでください。</li><li><b>使う時間：</b>90分の授業4コマなら計6時間。休憩中の作業も見込んで、必要な使用時間に余裕を持たせましょう。</li><li><b>容量の見方：</b>仮に50Whのバッテリーから平均8Wを消費するなら理論上6.25時間、平均12Wなら約4.2時間。実際は電力変動・劣化などで変わります。</li></ul><p>測定法の確認：<a href=\"https://home.jeita.or.jp/pc_tablet/guideline/battery3.html\">JEITA バッテリ動作時間測定法</a>。掲載モデルを比較する際も同じ測定条件を優先しましょう。</p>",
    "links": [
      [
        "/mobile-batteries/laptop/",
        "ノートPC向けモバイルバッテリー"
      ],
      [
        "/laptops/lightweight/",
        "携帯時の重量も比較"
      ],
      [
        "/laptops/student/",
        "大学生の選び方"
      ]
    ]
  },
  {
    "url": "/smartwatches/compare/galaxy-watch8-40-vs-galaxy-watch8-44/",
    "title": "Galaxy Watch8 40mmと44mmの違い｜どっち？画面・重さ・電池",
    "h1": "Galaxy Watch8 40mmと44mmの違いを比較",
    "lead": "Galaxy Watch8の40mmと44mmを、ケース・画面・本体重量・公称電池持ちで比較。何を優先するかでサイズの選び方が変わります。",
    "heading": "文字の読みやすさ・装着感を具体的に確認",
    "body": "<p>同じ通知を表示したときに読みやすい文字サイズか、袖口に引っ掛からないか、睡眠計測中も邪魔にならないかを店頭で試せると安心です。普段の腕時計がある方は、メーカー公式の本体寸法とバンドの対応手首周りを比較してください。40mm・44mmの表記だけで外形全体の大きさやバンド適合を決めないようにしましょう。</p>",
    "links": [
      [
        "/smartwatches/products/galaxy-watch8-40/",
        "40mmの詳細"
      ],
      [
        "/smartwatches/products/galaxy-watch8-44/",
        "44mmの詳細"
      ]
    ]
  },
  {
    "url": "/earphones/20000-to-30000/",
    "title": "2万円台のワイヤレスイヤホン比較｜ノイキャン・装着感・電池持ち",
    "h1": "2万円台のワイヤレスイヤホン比較（2万円超〜3万円以下）",
    "lead": "2万円前後から3万円までの予算で迷う方へ。表は掲載参考価格2万円超〜3万円以下のモデルを比較し、2万円以下も別ガイドから探せます。",
    "heading": "2万円台で迷ったら装着形状から選ぶ",
    "body": "<ul><li><b>電車や集中作業：</b>密閉型で ANC を重視する場合は、Beats Studio Buds +やLinkBuds Fitの仕様を確認。ANCを使う場合と使わない場合の駆動時間を区別します。</li><li><b>耳をふさぎたくない：</b>LinkBuds OpenやHUAWEI FreeClip 2など、開放型の装着感も比較。周囲の音が聞こえやすい一方、静かな環境と騒がしい環境では聴こえ方が変わります。</li><li><b>上限2万円の場合：</b>この表だけに限定せず、2万円以下のモデルを確認。実売価格・送料・対応端末の条件を販売ページで確認してください。</li></ul><p>装着感・ノイズ低減の実測順位ではなく、形状と機能による候補の絞り込みです。</p>",
    "links": [
      [
        "/earphones/under-20000/",
        "2万円以下の候補"
      ],
      [
        "/earphones/products/beats-studio-buds-plus/",
        "Beats Studio Buds +"
      ],
      [
        "/earphones/products/linkbuds-open/",
        "LinkBuds Open"
      ],
      [
        "/earphones/products/linkbuds-fit/",
        "LinkBuds Fit"
      ],
      [
        "/earphones/products/huawei-freeclip-2/",
        "FreeClip 2"
      ]
    ]
  },
  {
    "url": "/mobile-batteries/laptop/",
    "title": "ノートPC向けモバイルバッテリーの選び方｜USB-C PD・65W・100W",
    "h1": "ノートPC向けモバイルバッテリー｜65W・100Wと容量",
    "lead": "ノートPCを外で充電するためのモバイルバッテリーは、USB-C PD対応と必要出力から選びます。容量だけでなく1ポートの出力・ケーブルの対応も確認しましょう。",
    "heading": "必要出力と容量の確認手順",
    "body": "<ol><li>PCのマニュアル・純正ACアダプターで必要電力と対応電圧を確認します。PCがUSB-C PD充電対応であることが前提です。</li><li>モバイルバッテリーの合計出力ではなく、PCをつなぐ単一ポートとケーブルが必要な出力に対応するか確認します。同時充電時は出力が変わります。</li><li>容量はWhで比較。仮にバッテリーの定格エネルギーが74Whで、PCが50Whを必要とするなら単純比は約1.48回ですが、変換ロス・使用中の消費・充電制御で実際には少なくなります。</li></ol><p>例えば掲載のAnker 25000mAhモデルは合計165Wの表記でも、各USB-Cポートの最大は100Wです（<a href=\"https://www.ankerjapan.com/products/a1695\">メーカー仕様</a>）。PC側の必要出力や同時利用時の配分を確認してください。</p>",
    "links": [
      [
        "/mobile-batteries/products/anker-25000-165w/",
        "Anker 25000mAhの詳細"
      ],
      [
        "/laptops/battery/",
        "ノートPCの電池持ち"
      ],
      [
        "/mobile-batteries/",
        "容量・出力から候補を比較"
      ]
    ]
  }
];
for(const e of entries){
 let html=fs.readFileSync(file(e.url),'utf8');
 const links=e.links.map(([u,l])=>'<a href="'+u+'">'+esc(l)+'</a>').join('');
 for(const [u] of e.links)assert.ok(fs.existsSync(file(u)),u);
 for(const m of e.body.matchAll(/href="(\/[^"]+)"/g))assert.ok(fs.existsSync(file(m[1])),m[1]);
 const block='<section class="summary-box" data-ctr-guide="1"><h2>'+esc(e.heading)+'</h2>'+e.body+'<div class="related">'+links+'</div></section>';
 if(!check){
  html=html.replace(/<section class="summary-box" data-ctr-guide="1">[\s\S]*?<\/section>/g,'');
  html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+esc(e.title)+'</title>');
  html=html.replace(/<h1([^>]*)>[\s\S]*?<\/h1>/,'<h1$1>'+esc(e.h1)+'</h1>');
  html=html.replace(/<p class="lead">[\s\S]*?<\/p>/,'<p class="lead">'+esc(e.lead)+'</p>'+block);
  for(const [key,v] of [['description',e.lead],['og:title',e.title],['og:description',e.lead],['twitter:title',e.title],['twitter:description',e.lead]]){
    html=html.replace(new RegExp('<meta (name|property)="'+key+'"[^>]*>','g'),(_,attr)=>'<meta '+attr+'="'+key+'" content="'+esc(v)+'">');
  }
  fs.writeFileSync(file(e.url),html);
 }
 assert.equal(html.split('data-ctr-guide="1"').length,2,e.url);
 assert.ok(html.includes('<title>'+esc(e.title)+'</title>'),e.url+' title');
 assert.ok(html.includes('>'+esc(e.h1)+'</h1>'),e.url+' heading');
 assert.ok(html.includes('content="'+esc(e.lead)+'"'),e.url+' description');
 assert.ok(html.includes(block),e.url+' content');
}
console.log('Search-intent guide checks: '+entries.length+' pages passed.');
