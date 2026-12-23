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
  },
  {
    "url": "/over-ear-headphones/compare/soundcore-q30i-vs-soundcore-space-q45/",
    "title": "Soundcore Q30iとSpace Q45の違い｜電池持ち・LDAC・重量比較",
    "h1": "Soundcore Q30iとSpace Q45の違いを比較",
    "lead": "Q30iは通常再生最大80時間、Space Q45は最大65時間。ANC使用時は両方とも最大50時間です。重量とLDAC対応も含めて、通勤・長時間使用の用途から選びます。",
    "heading": "電池持ちだけでなく接続端末・持ち運びで選ぶ",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>メーカー公表仕様</th><th>Q30i</th><th>Space Q45</th></tr></thead><tbody><tr><th>通常再生</th><td>最大80時間</td><td>最大65時間</td></tr><tr><th>ANC使用時</th><td>最大50時間</td><td>最大50時間</td></tr><tr><th>重量</th><td>約263g</td><td>約295g</td></tr><tr><th>BluetoothでのLDAC</th><td>非対応（SBC・AAC）</td><td>対応</td></tr></tbody></table></div><p>軽さを優先するならQ30i、LDACに対応した端末で高音質コーデックを利用したいならQ45を候補にできます。LDAC使用や通話で駆動時間が変わるため、公称値を実測評価として扱わないでください。出典：<a href=\"https://www.ankerjapan.com/products/a3028n14\">Q30i公式仕様</a>、<a href=\"https://www.ankerjapan.com/products/a3040\">Space Q45公式仕様</a>。</p>",
    "links": [
      [
        "/over-ear-headphones/products/soundcore-q30i/",
        "Q30iの詳細"
      ],
      [
        "/over-ear-headphones/products/soundcore-space-q45/",
        "Space Q45の詳細"
      ],
      [
        "/over-ear-headphones/compare/soundcore-q20i-vs-soundcore-q30i/",
        "Q20iとQ30iの違い"
      ]
    ]
  },
  {
    "url": "/over-ear-headphones/compare/wh-ult900n-vs-wh-ch730n/",
    "title": "ソニー ULT WEARとWH-CH730Nの違い｜電池持ち・LDAC・重低音",
    "h1": "Sony ULT WEAR（WH-ULT900N）とWH-CH730Nの違い",
    "lead": "ソニーのULT WEARとWH-CH730Nを、ノイズキャンセリング時の再生時間、対応コーデック、充電時間で比較。重低音重視か、長時間使用重視かで候補を選びます。",
    "heading": "ANCを使う人・重低音を重視する人の選び方",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>メーカー公表仕様</th><th>ULT WEAR</th><th>WH-CH730N</th></tr></thead><tbody><tr><th>音楽再生（NCオン）</th><td>最大30時間</td><td>最大50時間</td></tr><tr><th>音楽再生（NCオフ）</th><td>最大50時間</td><td>最大75時間</td></tr><tr><th>連続通話（NCオン）</th><td>最大30時間</td><td>最大35時間</td></tr><tr><th>対応コーデック</th><td>SBC・AAC・LDAC</td><td>SBC・AAC・LC3</td></tr><tr><th>充電時間</th><td>約3.5時間</td><td>約3時間</td></tr></tbody></table></div><p>重低音モードやLDACを使いたいならULT WEAR、充電頻度を抑えたいならWH-CH730Nが比較候補です。LC3・LDACは接続側の対応も必要です。音質・NCの強さ・装着感は公称時間から順位付けできません。旧モデルWH-CH720Nとは仕様が異なるため、購入時に型番を確認してください。</p><p>出典：<a href=\"https://www.sony.jp/headphone/products/ULT_WEAR/\">ULT WEAR公式</a>、<a href=\"https://www.sony.jp/headphone/products/WH-CH730N/spec.html\">WH-CH730N公式仕様</a>。</p>",
    "links": [
      [
        "/over-ear-headphones/products/wh-ult900n/",
        "ULT WEARの詳細"
      ],
      [
        "/over-ear-headphones/products/wh-ch730n/",
        "WH-CH730Nの詳細"
      ],
      [
        "/over-ear-headphones/compare/",
        "ヘッドホン比較一覧"
      ]
    ]
  },
  {
    "url": "/refrigerators/",
    "title": "冷蔵庫30製品の比較｜容量・幅・設置サイズで選ぶ",
    "h1": "冷蔵庫30製品を容量・設置サイズで比較",
    "lead": "パナソニック・シャープの掲載30製品を、内容積・幅・奥行・高さで比較。冷凍食品の利用頻度や搬入経路、放熱スペースを確認して絞り込めます。",
    "heading": "容量を決める前に、置ける冷蔵庫を絞る",
    "body": "<ol><li><b>食品の買い方：</b>毎日買うか、週末にまとめ買いするか。冷凍食品や作り置きが多い場合は、総容量だけでなく冷凍室の内容積も確認します。</li><li><b>設置位置：</b>仮に幅650mmの設置場所に幅600mmの本体を置くと左右合計50mmの隙間です。ただし背面・側面・上部の必要放熱スペースとドアの開閉条件が機種ごとに異なるため、この計算だけで設置可能とは判断しないでください。</li><li><b>搬入と総額：</b>玄関、廊下、曲がり角、エレベーター等を測り、販売店に搬入可否・設置料金・旧冷蔵庫の引き取り費用を確認しましょう。</li></ol><p>以下の容量別ガイドと設置サイズ診断から探せます。掲載品には旧型も含まれます。</p>",
    "links": [
      [
        "/refrigerators/capacity-under-300/",
        "300L以下"
      ],
      [
        "/refrigerators/capacity-301-499/",
        "301〜499L"
      ],
      [
        "/refrigerators/capacity-500-plus/",
        "500L以上"
      ],
      [
        "/appliance-size-check/",
        "設置サイズ診断"
      ]
    ]
  },
  {
    "url": "/televisions/sony/",
    "title": "ソニー ブラビア11モデル比較｜BRAVIA 9 II・5・X83Lの違い",
    "h1": "ソニーの4Kテレビ比較｜BRAVIA 9 II・5・X83L",
    "lead": "掲載しているソニーのブラビア11機種を、シリーズ・画面サイズ・バックライト方式から整理。65V型など同じサイズで機種の違いを確認できます。",
    "heading": "BRAVIA 9 II・BRAVIA 5・X83Lの方式の違い",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>掲載シリーズ</th><th>バックライト（公式仕様）</th><th>比較例</th></tr></thead><tbody><tr><th>BRAVIA 9 II（XR90M2）</th><td>RGB Mini LED</td><td><a href=\"/televisions/products/sony-k-65xr90m2/\">K-65XR90M2</a></td></tr><tr><th>BRAVIA 5（XR50）</th><td>Mini LED</td><td><a href=\"/televisions/products/sony-k-65xr50/\">K-65XR50</a></td></tr><tr><th>X83L</th><td>LED</td><td><a href=\"/televisions/products/sony-kj-65x83l/\">KJ-65X83L</a></td></tr></tbody></table></div><p>方式の違いだけで画質を断定できません。明るい部屋での反射、ゲーム機接続時のHDMI機能、スタンド寸法なども購入前に確認しましょう。出典：<a href=\"https://www.sony.jp/bravia/products/K-XR90M2/spec.html\">XR90M2</a>、<a href=\"https://www.sony.jp/bravia/products/K-XR50/spec.html\">XR50</a>、<a href=\"https://www.sony.jp/bravia/products/KJ-X83L/spec.html\">X83L</a>。</p>",
    "links": [
      [
        "/televisions/size-65/",
        "65V型でメーカーをまたいで比較"
      ],
      [
        "/televisions/",
        "テレビ全モデル"
      ],
      [
        "/appliance-size-check/",
        "設置サイズ診断"
      ]
    ]
  },
  {
    "url": "/televisions/size-65/",
    "title": "65インチテレビ8製品比較｜サイズ・有機EL・Mini LED・液晶",
    "h1": "65インチ（65V型）テレビの比較｜サイズとパネル方式",
    "lead": "65V型の掲載8製品を、4K有機EL・Mini LED液晶・その他の液晶モデルで比較。外形寸法と設置場所にも注意して選びましょう。",
    "heading": "65インチテレビはどのくらい大きい？",
    "body": "<p>65インチは画面対角約165cmです。16:9の画面と仮定すると表示部分は横約144cm・縦約81cmですが、外枠やスタンドを含む本体寸法とは異なります。</p><p>例えば<a href=\"/televisions/products/sony-kj-65x83l/\">KJ-65X83L</a>のメーカー公表外形寸法は幅145.2cm。スタンド込み奥行は33.4cmです。幅145cmのくぼみに設置することは寸法上できないため、本体の余裕とメーカー指定の設置条件を確認してください（<a href=\"https://www.sony.jp/bravia/products/KJ-X83L/spec.html\">公式仕様</a>）。</p><p>視聴距離、部屋の明るさ、録画・ゲーム機の接続、スタンド脚の位置・耐荷重も比較しましょう。展示や実機確認ができれば画面の大きさを判断しやすくなります。</p>",
    "links": [
      [
        "/televisions/sony/",
        "ソニーのシリーズ比較"
      ],
      [
        "/televisions/",
        "サイズを変更して比較"
      ],
      [
        "/appliance-size-check/",
        "設置サイズ診断"
      ]
    ]
  },
  {
    "url": "/earphones/remote-work/",
    "title": "在宅勤務・Web会議用イヤホンの選び方｜貸与・自費購入とマイク",
    "h1": "在宅勤務・オンライン会議用イヤホンの選び方",
    "lead": "オンライン会議に使うイヤホンは、マイク、PC接続、長時間の装着、通話時間を確認。会社からの貸与・指定機材があるかも購入前に確認しましょう。",
    "heading": "会社からの貸与・レンタル・自費購入で迷ったら",
    "body": "<ul><li><b>貸与：</b>IT担当や上長に、指定の型番、接続方法、貸与の可否、交換・返却方法を確認します。購入より先に既存の備品を利用できるか確認しましょう。</li><li><b>一時的な利用：</b>レンタルや貸出が使える場合は期間、付属品、返却時の条件を確認します。</li><li><b>自費購入：</b>予算、経費精算の可否、PCのOSや会議ソフトとの対応を確認。まず実際の会議アプリのマイクテストで音声品質を確認すると安心です。</li></ul><p>貸与や費用負担の条件は勤務先によって異なります。このページでは機材の比較を提供しており、レンタル事業者の比較・貸与の手配は行っていません。</p>",
    "links": [
      [
        "/earphones/under-20000/",
        "2万円以下のイヤホン"
      ],
      [
        "/earphones/glossary/",
        "マイク・コーデック用語"
      ],
      [
        "/over-ear-headphones/",
        "ヘッドホン型も比較"
      ]
    ]
  },
  {
    "url": "/cordless-vacuums/",
    "title": "コードレス掃除機20製品比較｜軽量・運転時間・自動ゴミ収集で選ぶ",
    "h1": "コードレス掃除機20製品を条件で比較",
    "lead": "掲載20製品の重さ・運転時間・毛絡み対策・集じん方法を比較。掃除する広さと床材、ゴミ捨ての頻度を基準に選べます。",
    "heading": "掃除する時間と使うヘッドを基準に選ぶ",
    "body": "<ul><li><b>階段や毎日の掃除：</b>本体重量ではなく標準のヘッドやパイプ、バッテリー込みの重さを比較します。例として日立PV-BL3Mは標準質量1.1kg（<a href=\"https://kadenfan.hitachi.co.jp/clean/lineup/pv-bl3m/spec.html\">公式仕様</a>）。</li><li><b>広い部屋：</b>10分ずつ3部屋を掃除するなら稼働時間の目安は30分。最長時間だけでなく、実際に使うヘッド・標準モード・交換バッテリーの条件を確認します。</li><li><b>毛やゴミ捨て：</b>ペットや長い髪がある場合はブラシの手入れ、自動ゴミ収集機能を使う場合は設置場所と消耗品の費用も確認しましょう。</li></ul><p>スコアは選ぶ条件に合わせるための目安であり、吸引力などの実測順位ではありません。</p>",
    "links": [
      [
        "/cordless-vacuums/lightweight/",
        "軽量モデル"
      ],
      [
        "/cordless-vacuums/auto-empty/",
        "自動ゴミ収集モデル"
      ],
      [
        "/cordless-vacuums/pet/",
        "ペット・髪の毛向け"
      ],
      [
        "/cordless-vacuums/products/hitachi-pv-bl3m/",
        "PV-BL3Mの詳細"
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
