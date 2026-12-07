import { compareOwnership } from '../public/ownership-cost.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Attach the same navigation/favorites/comparison UX to all generated HTML pages.
// Some comparison hubs do not load market-links.js; this avoids leaving them behind.
assert.deepEqual(compareOwnership(3,30000,5000,40000,1000),{a:45000,b:43000,difference:2000,cheaper:'B'});
assert.equal(compareOwnership(0,1,1,1,1),null);
assert.equal(compareOwnership(3,-1,1,1,1),null);
const dir=path.resolve(process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'public');
let changed=0,visited=0;
const addStaticDetailNavigation=html=>{
  if(html.includes('class="ux-detail-contents"'))return html;
  return html.replace(/<main\b[^>]*class="[^"]*\bguide-main\b[^"]*"[^>]*>[\s\S]*?<\/main>/i,main=>{
    const headings=[...main.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi)].slice(0,10);
    if(headings.length<3)return main;
    const used=new Set([...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]));
    const links=[];
    let n=0;
    const body=main.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi,(full,attrs,content)=>{
      if(n>=10)return full;n++;
      let id=attrs.match(/\bid\s*=\s*["']([a-zA-Z0-9_-]+)["']/)?.[1];
      if(!id&&/\bid\s*=/.test(attrs))return full;
      if(!id){id='product-section-'+n;while(used.has(id))id+='-a';used.add(id);attrs+=' id="'+id+'"'}
      const label=content.replace(/<[^>]*>/g,'').trim();if(!label)return full;
      links.push('<li><a href="#'+id+'">'+label+'</a></li>');
      return '<h2'+attrs+'>'+content+'</h2>';
    });
    if(links.length<3)return main;
    const nav='<nav class="ux-detail-contents" aria-label="商品詳細の目次"><strong>このページの目次</strong><ul>'+links.join('')+'</ul></nav>';
    return /<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>[\s\S]*?<\/p>/i.test(body)?body.replace(/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>[\s\S]*?<\/p>/i,m=>m+nav):body.replace(/<\/h1>/i,'</h1>'+nav);
  });
};
const walk=folder=>{
  for(const item of fs.readdirSync(folder,{withFileTypes:true})){
    const full=path.join(folder,item.name);
    if(item.isDirectory()){walk(full);continue}
    if(!item.isFile()||!item.name.endsWith('.html'))continue;
    visited++;
    let html=fs.readFileSync(full,'utf8'),next=html;
    if(!next.includes('href="/site-experience.css"')&&next.includes('</head>')) next=next.replace('</head>','<link rel="stylesheet" href="/site-experience.css"></head>');
    if(!next.includes('src="/site-experience.js"')&&next.includes('</body>')) next=next.replace('</body>','<script src="/site-experience.js" defer></script></body>');
    // Product photo + merchant actions are available on every one of the 430
    // detail pages, main category pages, and pair comparison pages.
    const rel=path.relative(dir,full).split(path.sep).join('/');

    // Search-intent guides for the highest-impression comparison entry points.
    const intentGuides = {
      'monitors/compare/index.html': {
        title: 'モニターの比較一覧｜仕事・ゲーム・4K・USB-Cで選ぶ｜みんなの比較表',
        description: 'PCモニターを仕事・ゲーム・画面サイズ・解像度・接続端子から比較。候補の2製品を直接比較し、必要な仕様を確認できます。',
        html: '<h2>モニターを比較する前に決める3つの条件</h2><ol><li><strong>作業領域：</strong>机の奥行きと置ける幅を測り、文字の大きさも含めてサイズ・解像度を選ぶ。27型のフルHDと4Kは同じ画面サイズでも表示密度が異なります。</li><li><strong>ゲーム：</strong>PCやゲーム機が出力できる解像度・フレームレートと、モニターの対応端子・リフレッシュレートを組み合わせて確認する。</li><li><strong>ノートPC接続：</strong>USB-C端子があるだけでは映像出力や給電に対応するとは限りません。必要な給電W数と映像出力規格を双方の仕様で確認する。</li></ol><p>まだ2製品に絞れていない場合は<a href="/monitors/">条件別モニター比較</a>、<a href="/monitors/work/">仕事用</a>、<a href="/monitors/gaming/">ゲーム用</a>、<a href="/monitors/4k/">4K</a>から候補を探せます。</p>'
      },
      'tablets/compare/index.html': {
        title: 'タブレット比較一覧｜勉強・動画・イラスト・ゲームで選ぶ｜みんなの比較表',
        description: 'タブレットを勉強・動画・イラスト・ゲームなどの用途から選び、気になる2製品の画面・性能・使いやすさを直接比較できます。',
        html: '<h2>タブレットは本体と付属品を合わせて比較</h2><ol><li><strong>ノート・勉強：</strong>手書きアプリの対応、ペンの付属有無、PDFとノートを同時に開ける画面サイズを確認。</li><li><strong>イラスト：</strong>使いたいアプリとペンの対応機種、筆圧・傾き検知の必要性を確認。</li><li><strong>動画・ゲーム：</strong>画面比率・音声・必要なストレージやゲームの対応OSを確認。通信モデルの有無も用途に合わせて選ぶ。</li></ol><p>本体価格だけでなく、必要なペン・ケース・キーボードを含めた予算で比較しましょう。<a href="/tablets/">タブレット条件別比較</a>・<a href="/tablets/student/">勉強向け</a>・<a href="/tablets/drawing/">イラスト向け</a>・<a href="/tablets/gaming/">ゲーム向け</a>から候補を絞れます。</p>'
      },
      'robot-vacuums/index.html': {
        html: '<h2>ロボット掃除機のコスパを総費用で比較</h2><p>本体の価格が同じでも、紙パック・ブラシ・フィルター・モップなどの交換費用によって数年間の負担は変わります。比較する年数をそろえて「本体と必要な付属品の価格＋年間消耗品費×使用年数」を計算しましょう。交換頻度はメーカーの案内と使用状況で確認してください。</p><p>自動化にお金をかける場合は、ゴミ捨て・モップ洗浄・乾燥のうちどの手間を減らしたいかを先に決めましょう。<a href="/robot-vacuums/mop/">水拭き重視</a>・<a href="/robot-vacuums/auto-empty/">自動ゴミ収集</a>・<a href="/robot-vacuums/small-home/">一人暮らし向け</a>から比較できます。</p>'
      }
    };
    const intent = intentGuides[rel];
    if (intent && !next.includes('data-gsc-dec07-buying-guide="1"')) {
      if (!next.includes('</main>')) throw Error('SEO target main missing: '+rel);
      const section = '<section class="summary-box" data-gsc-dec07-buying-guide="1">'+intent.html+'</section>';
      for (const m of section.matchAll(/href="\/([^"]+)"/g)) {
        if (!fs.existsSync(path.join(dir,m[1],'index.html'))) throw Error('Missing guide link: '+m[1]);
      }
      // Use the generated page's existing comparison cards and product information unchanged.
      next=next.replace('</main>',section+'</main>');
      if (intent.title) {
        next=next.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+intent.title+'</title>');
        next=next.replace(/<meta\s+name="description"\s+content="[^"]*"/i,'<meta name="description" content="'+intent.description+'"');
      }
    }

    if(rel==='robot-vacuums/index.html'&&!next.includes('data-ownership-cost="1"')){
      if(!next.includes('</main>')||!next.includes('</body>'))throw Error('Ownership cost placement missing');
      const form='<section class="summary-box" data-ownership-cost="1"><h2>購入費＋維持費の比較計算機</h2><p>候補A・Bの実際の見積額を入力してください。年間維持費には消耗品など、同じ範囲の費用を含めます。未確認の価格は自動入力しません。</p><form id="ownership-cost-form"><label>使用年数 <input name="years" type="number" min="1" max="20" step="1" value="3" required></label><div class="criteria-grid"><fieldset><legend>候補A</legend><label>購入費（円） <input name="aPrice" type="number" min="0" max="100000000" step="1" required></label><label>年間維持費（円） <input name="aAnnual" type="number" min="0" max="100000000" step="1" required></label></fieldset><fieldset><legend>候補B</legend><label>購入費（円） <input name="bPrice" type="number" min="0" max="100000000" step="1" required></label><label>年間維持費（円） <input name="bAnnual" type="number" min="0" max="100000000" step="1" required></label></fieldset></div><button type="submit" class="official">比較する</button><button type="reset">クリア</button><p id="ownership-cost-result" role="status" aria-live="polite">金額を入力すると総費用と差額を表示します。</p></form><small>入力値による試算です。修理費・電気代などを比較したい場合は年間維持費に含めてください。</small></section>';
      next=next.replace('</main>',form+'</main>').replace('</body>','<script type="module" src="/ownership-cost.mjs"></script></body>');
    }
    const onCatalogue = /^[^/]+\/index\.html$/.test(rel);
    const onProduct = /^[^/]+\/products\/[^/]+\/index\.html$/.test(rel);
    const onComparison = /^[^/]+\/compare\/[^/]+\/index\.html$/.test(rel);
    if ((onCatalogue||onProduct||onComparison) && !next.includes('src="/market-links.js"') && next.includes('</body>')) {
      next=next.replace('</body>','<script src="/market-links.js" defer></script></body>');
    }
    if(onProduct && !next.includes('class="product-visual') && !next.includes(' catalog-detail-visual')) {
      const icons={earphones:'🎧',smartphones:'📱','mobile-batteries':'🔋',smartwatches:'⌚',tablets:'📱',chargers:'🔌',laptops:'💻',monitors:'🖥️',routers:'📶','electric-toothbrushes':'🪥','hair-dryers':'💨','cordless-vacuums':'🧹','robot-vacuums':'🤖','air-purifiers':'🌬️','rice-cookers':'🍚',mice:'🖱️',keyboards:'⌨️','external-ssds':'💾',microwaves:'🍳',dehumidifiers:'💧'};
      const icon=icons[rel.split('/')[0]]||'📦';
      next=next.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/i,(full,attrs,title)=>full+'<div class="product-visual catalog-detail-visual" aria-label="楽天の商品画像を確認中"><span aria-hidden="true" class="catalog-fallback-icon">'+icon+'</span><small>画像は確認中</small></div>');
    }
    if(onProduct){
      next=addStaticDetailNavigation(next);
      if(!next.includes('class="ux-detail-fav"'))next=next.replace(/<\/h1>/i,'</h1><div class="ux-detail-fav" aria-label="お気に入り操作"></div>');
    }
    if(next!==html){fs.writeFileSync(full,next);changed++}
  }
};
walk(dir);
console.log('Universal comparison UX attached: '+changed+' of '+visited+' HTML pages.');
