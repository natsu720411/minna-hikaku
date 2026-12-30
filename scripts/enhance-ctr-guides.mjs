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
    "url": "/monitors/compare/",
    "title": "27インチモニター比較｜仕事向け4Kとゲーム向けQHD、60・120・180Hzの選び方",
    "h1": "PCモニター12組を比較｜4KとQHDの違い",
    "lead": "仕事で細かい文字や図面を見るなら解像度、ゲームで動きを追うならリフレッシュレートを先に比べましょう。27インチの4KとQHDでは、表示倍率を同じにしたときに置ける情報量が変わります。",
    "heading": "同じ27インチで迷ったら",
    "body": "<p>4K（3840×2160）はQHD（2560×1440）の2.25倍の画素数です。ただし、4Kで表示倍率を150%にすると、作業領域の目安はQHDの100%表示と同じです。文字をくっきり表示したいのか、ウィンドウを多く並べたいのかを分けて考えましょう。</p><ul><li><b>仕事用の4K：</b>Dell U2725QEは最大120Hzクラス、EIZO EV2740Xは60Hzクラス。PCの映像出力とケーブルが希望の解像度・周波数に対応するか確認してください。</li><li><b>ゲーム用のQHD：</b>Xiaomi G Pro 27iとI-O DATA LCD-GDQ271JAはどちらも180Hzクラス。使うゲームでPCが出せるフレーム数や、設置する机の奥行きも選ぶ目安です。</li></ul>",
    "links": [
      [
        "/monitors/compare/dell-u2725qe-vs-eizo-ev2740x/",
        "4Kの60Hzと120Hzを比較"
      ],
      [
        "/monitors/compare/xiaomi-g-pro-27i-vs-iodata-gdq271ja/",
        "QHDの180Hz同士を比較"
      ]
    ]
  },
  {
    "url": "/tablets/compare/",
    "title": "タブレット比較｜大学のノート用・持ち歩き用に選ぶiPadとAndroidの違い",
    "h1": "タブレットのサイズと重さを2機種ずつ比較",
    "lead": "授業のPDFとノートを並べるなら画面の広さ、片手で資料を読むなら重量を優先しましょう。11インチと13インチのiPad Pro（M5）はWi-Fiモデルの本体重量に135gの差があります。",
    "heading": "授業用の総額と通学時の重さを比べる",
    "body": "<p>11インチのiPad（A16）は477g、Galaxy Tab S10 FEは497gで、差は20gです。購入する構成でペンが付属するかを確かめ、本体・ペン・ケースの合計で予算を比べてください。</p><p>同じM5搭載のiPad Proなら、11インチは444g、13インチは579gです。講義資料に書き込む人は、普段のPDFを画面の半分に開いて文字を読めるか試すと、必要な広さを判断できます。</p>",
    "links": [
      [
        "/tablets/compare/ipad-a16-vs-galaxy-tab-s10-fe/",
        "iPadとGalaxy Tabのペン・仕様を比較"
      ],
      [
        "/tablets/compare/ipad-pro-m5-11-vs-ipad-pro-m5-13/",
        "iPad Proの11型と13型を比較"
      ],
      [
        "/tablets/student/",
        "授業で使うアプリとPDFの確認点"
      ]
    ]
  },
  {
    "url": "/robot-vacuums/",
    "title": "ロボット掃除機20製品比較｜水拭き・ゴミ収集・ドックの手入れで選ぶ",
    "h1": "ロボット掃除機20製品を掃除の手間で比較",
    "lead": "ゴミ捨てを減らすなら自動収集、水拭きの後片付けを減らすならモップ洗浄・乾燥を確認しましょう。下の比較表では、吸引・水拭き・障害物回避など重視する条件で候補を並べ替えられます。",
    "heading": "自動化しても残る作業から選ぶ",
    "body": "<ul><li><b>髪の毛やペットの毛が多い：</b>ゴミを自動収集できても、ブラシに絡んだ毛を取り除く作業は残る場合があります。ブラシの外し方と交換部品の価格を確認してください。</li><li><b>毎日水拭きしたい：</b>モップの自動洗浄と、給水・汚水の処理は別の機能です。タンクを持って流しまで移動しやすい場所にドックを置けるか確認しましょう。</li></ul>",
    "links": [
      [
        "/robot-vacuums/compare/deebot-n30-plus-vs-switchbot-k10-plus-pro/",
        "N30 PLUSとK10+ Proの拭き掃除を比較"
      ],
      [
        "/robot-vacuums/compare/roomba-max-775-combo-vs-deebot-t90-omni/",
        "ルンバとDEEBOTの自動化を比較"
      ]
    ]
  },
  {
    "url": "/laptops/student/",
    "title": "大学生向けノートパソコン3機種比較｜1kg前後の軽さと予算10万〜20万円の考え方",
    "h1": "大学生のノートPCは何インチ？重さ・予算・OSを比較",
    "lead": "毎日持ち歩くなら13〜14型で、本体と充電器の合計重量を比べましょう。掲載例はThinkPad X1 Carbon Gen 13が約1kgクラス、Surface Laptop 13が約1.22kgクラス、MacBook Air 13 M4が約1.24kgです。",
    "heading": "毎日の通学で何g変わる？ 予算別の本体上限も比較",
    "body": "<p>本体が1kgと1.24kgなら、差は240gです。仮に充電器とケースの合計が300gなら、持ち運ぶ重さはそれぞれ1.30kgと1.54kgになります。大学の必須ソフトが両方で動く場合は、通学時の荷物にこの重さを足してみてください。</p><p>保証と周辺機器に合計2万円を見込むと、総予算10万円なら本体8万円、15万円なら13万円、20万円なら18万円が上限です。大学から指定ソフトのライセンスが提供されるか確認し、自己負担分も差し引いてください。</p><p>同じ13型でも外寸は異なります。通学バッグの内寸と本体の幅・奥行きを照らし合わせ、教室の机にノートを広げる余地も確認しましょう。</p><ul><li><b>レポート・資料閲覧：</b>13〜14型を出発点に、毎日の携帯重量と文書作成環境を確認。大学推奨がmacOSならMacBook Air 13 M4、WindowsならSurface Laptop 13も比較候補。</li><li><b>理工系・専門ソフト：</b>CAD・解析ソフト・実験機器の対応OSとCPUを先に確認。Windows指定でもArm版Windowsで必須ソフトが動くか要確認。x86系PCの候補としてThinkPad X1 Carbon Gen 13も比較できます。</li></ul><p>機種例は掲載済みモデルの比較用で、学部指定を満たすことや現在の価格を保証しません。</p>",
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
      ],
      [
        "/tablets/student/",
        "講義ノートが中心ならタブレットも比較"
      ]
    ]
  },
  {
    "url": "/laptops/lightweight/",
    "title": "軽量ノートPC比較｜1kg前後の13・14型を充電器込みで選ぶ",
    "h1": "軽量ノートパソコンを比較｜1kg前後と持ち運び",
    "lead": "本体が軽くても、充電器や変換アダプターで荷物は増えます。持ち歩く日の総重量を計算し、画面の広さと必要な端子も比べましょう。",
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
    "title": "大学の授業4コマに必要な電池持ちは？ノートPCの駆動時間比較",
    "h1": "バッテリーが長持ちするノートパソコンの選び方",
    "lead": "90分授業が4コマなら授業だけで6時間です。動画再生時とアイドル時の公称値を分け、充電できない日の余裕とUSB-C給電の条件を確認できます。",
    "heading": "公称時間と自分の使用時間を分ける",
    "body": "<ul><li><b>測定条件：</b>JEITA 3.0は動画再生時とアイドル時の結果を別々に表示します。別のメーカー独自試験やオンライン会議の実使用時間と単純比較しないでください。</li><li><b>使う時間：</b>90分の授業4コマなら計6時間。休憩中の作業も見込んで、必要な使用時間に余裕を持たせましょう。</li><li><b>容量の見方：</b>仮に50Whのバッテリーから平均8Wを消費するなら理論上6.25時間、平均12Wなら約4.2時間。実際は電力変動・劣化などで変わります。</li></ul><p>測定法の確認：<a href=\"https://home.jeita.or.jp/pc_tablet/guideline/battery3.html\">JEITA バッテリ動作時間測定法</a>。掲載モデルを比較する際も同じ測定条件を優先しましょう。</p>",
    "links": [
      [
        "/mobile-batteries/laptop/",
        "外出先でのUSB-C給電を確認"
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
    "title": "Galaxy Watch8 40mmと44mmの違い｜重さは約4g差、画面と電池を比較",
    "h1": "Galaxy Watch8は40mmと44mmのどっち？",
    "lead": "軽さ重視なら約30gの40mm、通知の読みやすさ重視なら約1.47型の44mmが候補です。バンドを除く重さは約4g違いますが、常時表示をオフにした公称使用時間はどちらも最大40時間です。",
    "heading": "手首に合うサイズを選ぶには",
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
    "title": "2万円台のワイヤレスイヤホン比較｜2万円超〜3万円以下で選ぶノイキャン・開放型",
    "h1": "2万円台のワイヤレスイヤホン比較（2万円超〜3万円以下）",
    "lead": "予算2万5千円ならPixel Buds 2aとXiaomi Buds 5 Pro、耳をふさがずに聴きたいならLinkBuds OpenとFreeClip 2が比較候補です。2万円超〜3万円以下の比較表では、再生時間と防水性能を見比べられます。",
    "heading": "2万円を超えても欲しい機能は？",
    "body": "<p>上限が2万円なら<a href=\"/earphones/under-20000/\">2万円以下の機種一覧</a>へ。2万5千円までなら、Pixel Buds 2aとXiaomi Buds 5 Proが掲載参考価格の範囲に入ります。再生時間はノイズキャンセリングの設定をそろえて比べてください。</p><ul><li><b>電車や集中作業：</b>密閉型で ANC を重視する場合は、Beats Studio Buds +やLinkBuds Fitの仕様を確認。ANCを使う場合と使わない場合の駆動時間を区別します。</li><li><b>耳をふさぎたくない：</b>LinkBuds OpenやHUAWEI FreeClip 2など、開放型の装着感も比較。周囲の音が聞こえやすい一方、静かな環境と騒がしい環境では聴こえ方が変わります。</li></ul><p>装着感・ノイズ低減の実測順位ではなく、形状と機能による候補の絞り込みです。</p>",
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
    "title": "冷蔵庫の幅と容量を30製品で比較｜300L・500L前後の選び方",
    "h1": "冷蔵庫30製品を容量・設置サイズで比較",
    "lead": "設置場所の幅から放熱スペースを引いて、置ける本体幅を確認。300L以下・301〜499L・500L以上で絞り、扉を開けた奥行きや搬入経路も確認できます。",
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
    "title": "ソニーのテレビ11機種比較｜ブラビア9 II・5・X83Lの違い",
    "h1": "ソニーの4Kテレビ比較｜BRAVIA 9 II・5・X83L",
    "lead": "ソニーのブラビアをバックライト方式と画面サイズで比較。シリーズ名だけでは判断しにくい違いを、65インチの型番例や設置条件から確認できます。",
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
  },
  {
    "url": "/rice-cookers/compare/zojirushi-nw-nc10-vs-tiger-jri-s100/",
    "title": "象印 NW-NC10とタイガー JRI-S100の違い｜炎舞炊き・ご泡火炊き",
    "h1": "象印 NW-NC10とタイガー JRI-S100の違い",
    "lead": "どちらも5.5合の圧力IH。炎舞炊きの加熱方式、ご泡火炊きの内釜、毎日の洗い物を比較して選びます。",
    "heading": "同じ5.5合でも加熱方式と日々のお手入れが違う",
    "body": "<ul><li><b>NW-NC10：</b>4つの底IHヒーターを切り替えるローテーションIH方式と豪炎かまど釜を採用。炊き分けや保温モードを重視する場合に確認したい機種です。</li><li><b>JRI-S100：</b>遠赤5層土鍋蓄熱コート釜を採用。通常のお手入れは内釜とフラット内ぶたの2点とメーカーが案内しています。</li><li>どちらも圧力IHですが、本物の土鍋を採用する別シリーズや上位機種と混同しないよう型番を確認してください。炊き上がりの好みは実機や試食で判断しましょう。</li></ul><p>出典：<a href=\"https://www.zojirushi.co.jp/syohin/rice/ricecooker/nw-nc/spec.html\">象印公式仕様</a>、<a href=\"https://www.tiger-corporation.com/ja/jpn/product/rice-cooker/jri-sc/\">タイガー公式</a>。</p>",
    "links": [
      [
        "/rice-cookers/compare/",
        "ほかの炊飯器と直接比較"
      ],
      [
        "/rice-cookers/",
        "全炊飯器から探す"
      ]
    ]
  },
  {
    "url": "/routers/compare/tplink-archer-ax80-vs-iodata-wn-dax5400qr/",
    "title": "Archer AX80とWN-DAX5400QRの違い｜Wi-Fi 6・2.5GbE比較",
    "h1": "Archer AX80とWN-DAX5400QRの違い",
    "lead": "TP-Linkとアイ・オー・データのWi-Fi 6ルーターを、周波数帯ごとの規格速度・2.5GbEポート・回線条件で比較します。",
    "heading": "2.5GbEの使い方と2.4GHzの規格値を確認",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>公式仕様</th><th>Archer AX80</th><th>WN-DAX5400QR</th></tr></thead><tbody><tr><th>5GHz最大規格値</th><td>4804Mbps</td><td>4804Mbps</td></tr><tr><th>2.4GHz最大規格値</th><td>1148Mbps</td><td>574Mbps</td></tr><tr><th>2.5GbEポート</th><td>WAN/LAN切替×1</td><td>インターネット用×1</td></tr></tbody></table></div><p>2.5GbEでNASやPCをつなぎたい場合はLAN側の接続条件を確認します。AX6000・AX5400は周波数帯別の理論値を合わせた分類で、1台の端末で常にその速度が出るわけではありません。契約回線・IPv4 over IPv6サービス・端末の対応を確認しましょう。</p><p>出典：<a href=\"https://www.tp-link.com/jp/home-networking/wifi-router/archer-ax80/\">TP-Link公式</a>、<a href=\"https://www.iodata.jp/product/network/wnlan/wn-dax5400qr/spec.htm\">I-O DATA公式仕様</a>。</p>",
    "links": [
      [
        "/routers/compare/",
        "ルーター比較一覧"
      ],
      [
        "/routers/",
        "条件からルーターを探す"
      ]
    ]
  },
  {
    "url": "/air-conditioners/room-10/",
    "title": "10畳用エアコン4機種比較｜エオリア X・EX・GX・Jの違い",
    "h1": "10畳用エアコン4機種を比較",
    "lead": "掲載中の2026年パナソニック エオリア4機種を比較。冷房10畳の目安、機能、工事前に確認するポイントを整理しました。",
    "heading": "10畳用でも部屋の条件とシリーズで選び方が変わる",
    "body": "<ul><li><b>Xシリーズ：</b>冷暖房機能を重視する方向けの上位シリーズ。</li><li><b>EX・GXシリーズ：</b>フィルター自動お掃除機能を搭載するシリーズ。EXは奥行き、GXは高さのコンパクトさを確認します。</li><li><b>Jシリーズ：</b>基本機能を重視する場合の候補。</li></ul><p>10畳用という表示は冷房の目安です。暖房時の適用畳数、木造・鉄筋、日当たり、窓、専用コンセント・電圧、配管条件を販売店や施工業者に確認してください。メーカー比較表は容量クラスによって仕様が変わるため、必ず10畳用の掲載型番を確認しましょう（<a href=\"https://panasonic.jp/aircon/comparison.html\">パナソニック公式比較表</a>）。</p>",
    "links": [
      [
        "/air-conditioners/",
        "エアコン27機種比較"
      ],
      [
        "/air-conditioners/compare/",
        "型番同士を直接比較"
      ],
      [
        "/air-conditioners/room-8/",
        "8畳用を比較"
      ]
    ]
  },
  {
    "url": "/air-purifiers/compare/panasonic-f-px55d-vs-panasonic-f-px60c/",
    "title": "F-PX55DとF-PX60Cの違い｜新旧畳数基準・サイズ・清浄時間",
    "h1": "パナソニック F-PX55DとF-PX60Cの違い",
    "lead": "2026年の畳数基準変更に注意し、設置幅、8畳の清浄時間、メーカー公表値を同じ条件で比較します。",
    "heading": "新基準15畳と旧基準27畳をそのまま比べない",
    "body": "<div class=\"table-scroll\"><table><thead><tr><th>メーカー公表項目</th><th>F-PX55D</th><th>F-PX60C</th></tr></thead><tbody><tr><th>旧基準適用床面積</th><td>25畳</td><td>27畳</td></tr><tr><th>新基準適用床面積</th><td>15畳</td><td>未掲載</td></tr><tr><th>8畳の清浄時間</th><td>約12分</td><td>約11分</td></tr><tr><th>幅×奥行×高さ</th><td>125×380×500mm</td><td>340×208×550mm</td></tr></tbody></table></div><p>2026年のJEM1467は旧基準と評価方法が異なります。新旧の畳数を直接比較せず、同じ旧基準の数値や設置寸法を見てください。新基準の数値が未掲載の機種は推定換算していません。</p><p>出典：<a href=\"https://panasonic.jp/airrich/products/F-PX55D/spec.html\">F-PX55D</a>、<a href=\"https://panasonic.jp/airrich/products/F-PX60C/spec.html\">F-PX60C</a>、<a href=\"https://panasonic.jp/airrich/comparison.html\">基準の説明</a>。</p>",
    "links": [
      [
        "/air-purifiers/compare/panasonic-f-px55d-vs-sharp-fu-u40/",
        "F-PX55Dとシャープ製品の比較"
      ],
      [
        "/air-purifiers/",
        "空気清浄機を条件で比較"
      ]
    ]
  },
  {
    "url": "/air-purifiers/compare/panasonic-f-px55d-vs-sharp-fu-u40/",
    "title": "F-PX55Dとシャープ FU-U40の違い｜寸法・脱臭・フィルター",
    "h1": "パナソニック F-PX55Dとシャープ FU-U40の違い",
    "lead": "狭い場所に置くなら横幅だけでなく奥行きを確認。集じん、脱臭フィルター、8畳の清浄時間と畳数基準を比較します。",
    "heading": "設置寸法と脱臭フィルターの有無で比較",
    "body": "<ul><li><b>F-PX55D：</b>幅125×奥行380×高さ500mm、8畳の清浄時間約12分。集じん用静電HEPAを搭載し専用脱臭フィルターはありません。</li><li><b>FU-U40：</b>幅235×奥行235×高さ372mm、8畳15分。集じんと脱臭の一体型フィルターを備えます。</li><li>両機種の適用畳数は基準や測定条件が異なる場合があるため、表示畳数だけで優劣を断定しません。イオン発生機能の適用面積と空気清浄の適用面積も別です。</li></ul><p>出典：<a href=\"https://panasonic.jp/airrich/products/F-PX55D/spec.html\">F-PX55D公式仕様</a>、<a href=\"https://jp.sharp/kuusei/products/fuu40/spec/\">FU-U40公式仕様</a>。</p>",
    "links": [
      [
        "/air-purifiers/compare/panasonic-f-px55d-vs-panasonic-f-px60c/",
        "F-PX55DとF-PX60Cの比較"
      ],
      [
        "/air-purifiers/",
        "空気清浄機一覧"
      ]
    ]
  },
  {
    "url": "/cordless-vacuums/compare/",
    "title": "コードレス掃除機の違いを12組比較｜ダイソン・日立・シャーク",
    "h1": "コードレス掃除機の違いを12組で比較",
    "lead": "ダイソン、日立、シャークなど掲載済み機種の直接比較です。重さ・運転時間・ゴミ収集方法を確認し、候補を2製品まで絞れます。",
    "heading": "使う場所に応じて、まず見る比較を選ぶ",
    "body": "<ul><li><b>階段や棚の掃除：</b>ヘッド、パイプ、電池を含む標準使用時の重量とハンディ時の取り回しを確認。</li><li><b>長時間の掃除：</b>最長駆動時間はヘッドや運転モードで変わります。使用する床面に合うモードと充電時間も確認。</li><li><b>ゴミ捨てを減らしたい：</b>自動ゴミ収集モデルの設置面積、消耗品、集じん容量を確認しましょう。</li></ul><p>直接比較の一覧にない組み合わせもカテゴリページで2製品を選んで比較できます。掲載スコアは実測吸引力ではありません。</p>",
    "links": [
      [
        "/cordless-vacuums/",
        "20製品から比較する"
      ],
      [
        "/cordless-vacuums/lightweight/",
        "軽量モデル"
      ],
      [
        "/cordless-vacuums/auto-empty/",
        "自動収集モデル"
      ]
    ]
  },
  {
    "url": "/televisions/",
    "title": "テレビ31製品の比較｜サイズ・有機EL・Mini LED・液晶で選ぶ",
    "h1": "テレビ31製品をサイズ・パネルで比較",
    "lead": "画面サイズ、解像度、パネル方式をメーカー公表仕様から比較。設置寸法、部屋の明るさ、ゲームや録画の条件で候補を絞ります。",
    "heading": "テレビを置く場所と使い方から選ぶ",
    "body": "<ul><li><b>サイズ：</b>画面の対角線と本体外寸は違います。テレビ台の幅・奥行、スタンド脚の間隔、耐荷重を先に確認。</li><li><b>画面方式：</b>液晶はバックライト方式も確認し、有機ELは画素自体が発光する方式です。方式だけで明るさや反射、画質の優劣は決まりません。</li><li><b>外部機器：</b>ゲーム機の4K/120HzやVRR、サウンドバーのeARC、録画用USBなどは対応する端子と条件まで確認しましょう。</li></ul><p>表示サイズ別・メーカー別の既存比較から、実際の設置条件と必要機能を満たす機種を選べます。</p>",
    "links": [
      [
        "/televisions/size-65/",
        "65インチテレビ"
      ],
      [
        "/televisions/sony/",
        "ソニー ブラビア比較"
      ],
      [
        "/televisions/compare/",
        "直接比較を探す"
      ]
    ]
  },
  {
    "url": "/laptops/compare/thinkpad-x1-carbon-gen13-vs-vaio-sx14-r/",
    "title": "ThinkPad X1 Carbon Gen 13とVAIO SX14-Rの違い｜軽さ・端子・構成",
    "h1": "ThinkPad X1 Carbon Gen 13とVAIO SX14-Rの違い",
    "lead": "14型のモバイルノート2機種を比較。最軽量構成の重量、ディスプレイ、キーボード、持ち運び時の使い方を整理します。",
    "heading": "最軽量値だけで決めず、買う構成で比較する",
    "body": "<ul><li><b>ThinkPad X1 Carbon Gen 13：</b>メーカーのモデル紹介では約986gから（最小構成）。TrackPoint、USB-C Thunderbolt 4などを備え、液晶の種類によって構成が変わります。</li><li><b>VAIO SX14-R：</b>最軽量構成は約999gと公表。選択する画面やCPUなどに応じて重量が変わるほか、新旧世代があるので型番を確認してください。</li><li>授業や出張に持ち運ぶ場合は本体・充電器の合計重量、必要な端子、キーボード配列、バッテリーの測定条件、保証をチェックします。</li></ul><p>出典：<a href=\"https://www.lenovo.com/jp/ja/p/laptops/thinkpad/thinkpadx1/thinkpad-x1-carbon-gen-13-aura-edition-14-inch-intel/len101t0108\">Lenovo公式</a>、<a href=\"https://store.vaio.com/shop/pages/sx14r1.aspx\">VAIO旧世代公式ページ</a>。構成差があるため一律の性能順位は示しません。</p>",
    "links": [
      [
        "/laptops/lightweight/",
        "軽量ノートPC比較"
      ],
      [
        "/laptops/battery/",
        "電池持ち重視の比較"
      ],
      [
        "/laptops/",
        "全ノートPC比較"
      ]
    ]
  },
  {
    "url": "/electric-toothbrushes/compare/oralb-io5-vs-oralb-io4/",
    "title": "オーラルB iO5とiO4の違い｜モード・圧センサー・替えブラシ",
    "h1": "オーラルB iO5とiO4の違い",
    "lead": "iOシリーズの2機種を、ブラッシングモード、圧センサー、アプリ、替えブラシを中心に比較します。",
    "heading": "ブラッシングの機能と維持費で比較",
    "body": "<ul><li>掲載仕様ではiO5は5モード、iO4は4モード。使いたいモード名を購入前にメーカーのモデル別仕様で確認してください。</li><li>両機種とも圧センサーとアプリ連携があるため、機能の有無だけでなくアプリで確認できる内容と機種別のセット品も選ぶ際のポイントです。</li><li>本体代だけでなく対応するiO専用替えブラシの価格や入手性、充電器・ケースの付属有無を確認しましょう。iOシリーズ以外の替えブラシとの互換性には注意してください。</li></ul><p>出典：<a href=\"https://www.oralb.braun.co.jp/ja-jp/products/electric-toothbrushes/oral-b-io-series-5\">iO5メーカー公式</a>、<a href=\"https://www.oralb.braun.co.jp/ja-jp/product-collections/electric-toothbrushes/io\">iOシリーズ公式</a>。機能の比較であり、歯科的な効果の優劣は判断していません。</p>",
    "links": [
      [
        "/electric-toothbrushes/compare/",
        "電動歯ブラシの直接比較"
      ],
      [
        "/electric-toothbrushes/",
        "全機種一覧"
      ]
    ]
  },
  {
    "url": "/earphones/compare/soundcore-p31i-vs-soundcore-p42i/",
    "title": "Anker Soundcore P31iとP42iの違い｜再生時間と価格を比較",
    "h1": "Soundcore P31iとP42iの違い",
    "lead": "長時間の移動で選ぶなら、充電ケースを使わずに聴ける時間がポイントです。P31iとP42iの本体再生時間と掲載価格を比較します。",
    "heading": "片道の長さより、充電できない時間で比べる",
    "body": "<p>往復で2時間、仕事中に6時間使う日は合計8時間。途中でケースに戻せるなら連続使用は短くなります。ノイズキャンセリングのオン・オフをそろえて下の表を確認してください。</p>",
    "links": [
      [
        "/earphones/compare/earfun-air-pro-4-vs-soundcore-p42i/",
        "P42iとAir Pro 4の比較"
      ],
      [
        "/earphones/under-20000/",
        "2万円以下から探す"
      ]
    ]
  },
  {
    "url": "/earphones/compare/earfun-air-pro-4-vs-wf-1000xm6/",
    "title": "EarFun Air Pro 4とソニー WF-1000XM6の違い｜価格・防水・再生時間",
    "h1": "Air Pro 4とWF-1000XM6を比較",
    "lead": "移動中のノイズ対策や雨天の利用を想定し、掲載価格、防塵・防水表示、バッテリーの違いを比較します。",
    "heading": "価格差を払う前に確認したいこと",
    "body": "<p>IP表記のXはその項目の保護等級が示されていないという意味です。雨への耐性は末尾の数字で確認しましょう。ノイズ低減の体感は装着状態でも変わるので、長時間使うならイヤーピースの相性も確認してください。</p>",
    "links": [
      [
        "/earphones/compare/soundcore-liberty-5-vs-earfun-air-pro-4/",
        "Air Pro 4とLiberty 5の比較"
      ],
      [
        "/earphones/compare/wf-1000xm6-vs-liberty-5/",
        "ソニーとLiberty 5の比較"
      ]
    ]
  },
  {
    "url": "/over-ear-headphones/compare/wh-1000xm6-vs-wh-1000xm5/",
    "title": "ソニー WH-1000XM6とXM5の違い｜買い替え前に比較する項目",
    "h1": "WH-1000XM6とWH-1000XM5の新旧比較",
    "lead": "買い替えで重視するのが通勤中の使い勝手か、長時間の装着かで、注目する項目が変わります。手持ちのXM5と新しいXM6の仕様を並べました。",
    "heading": "買い替える理由を一つに絞る",
    "body": "<p>今の不満が電池の劣化なら、まず修理見積もりと買い替え費用を比べます。持ち歩きにくさなら収納時の寸法、装着疲れなら重量と側圧を店頭で確認すると判断しやすくなります。</p>",
    "links": [
      [
        "/over-ear-headphones/compare/wh-1000xm6-vs-wh-ch720n/",
        "XM6とCH720Nを比較"
      ],
      [
        "/over-ear-headphones/compare/",
        "他のヘッドホンも比較"
      ]
    ]
  },
  {
    "url": "/robot-vacuums/compare/",
    "title": "ロボット掃除機の機種別比較｜ルンバ・Roborock・DEEBOTの違い",
    "h1": "ロボット掃除機を型番で比較",
    "lead": "機種を絞ったら、家具下に入る高さ、ドックの設置場所、水拭き後の手入れを2台ずつ比較できます。",
    "heading": "設置場所から候補を減らす",
    "body": "<p>家具の下は一番低い場所で測ります。ドックは本体の幅と奥行きに加え、上からタンクを外す空間や正面の出入りにも余裕が必要です。</p>",
    "links": [
      [
        "/robot-vacuums/compare/roborock-saros-10r-vs-roborock-saros-10/",
        "Saros 10Rと10の違い"
      ],
      [
        "/robot-vacuums/compare/roomba-max-775-combo-vs-deebot-t90-omni/",
        "ルンバとDEEBOTを比較"
      ],
      [
        "/robot-vacuums/",
        "条件を指定して全機種から選ぶ"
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
// Preserve the publication date of each group of editorial changes.
// Do not refresh other sitemap dates merely because a deployment was rebuilt.
const release=new Set(['/monitors/compare/','/tablets/compare/','/robot-vacuums/'].map(p=>'https://minna-hikaku.vercel.app'+p));
const revised=new Set(['/laptops/student/','/earphones/20000-to-30000/'].map(p=>'https://minna-hikaku.vercel.app'+p));
const changedUrls=new Set(entries.map(e=>'https://minna-hikaku.vercel.app'+e.url));
changedUrls.add('https://minna-hikaku.vercel.app/dehumidifiers/');
const found=new Set();
for(const name of fs.readdirSync(root).filter(n=>/^sitemap(?:-[a-z-]+)?\.xml$/.test(n))){
 const p=path.join(root,name);
 const xml=fs.readFileSync(p,'utf8');
 const next=xml.replace(/<url>[\s\S]*?<\/url>/g,block=>{
  const loc=block.match(/<loc>([^<]+)<\/loc>/)?.[1];
  if(!changedUrls.has(loc))return block;
  found.add(loc);
  const changeDate=release.has(loc)?'2026-12-31':revised.has(loc)?'2026-12-30':'2026-12-24';
  const updated=block.replace(/<lastmod>[^<]*<\/lastmod>/g,'').replace('</loc>','</loc><lastmod>'+changeDate+'</lastmod>');
  if(check)assert.ok(block.includes('<lastmod>'+changeDate+'</lastmod>'),loc+' lastmod');
  return updated;
 });
 if(!check&&next!==xml)fs.writeFileSync(p,next);
}
assert.equal(found.size,changedUrls.size,'All updated guide URLs must be in a sitemap');
console.log('Search-intent guide checks: '+entries.length+' pages and sitemap dates passed.');
