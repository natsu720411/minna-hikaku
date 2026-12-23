import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(),out=path.join(root,'public'),origin='https://minna-hikaku.vercel.app';
const data=JSON.parse(fs.readFileSync(path.join(root,'scripts','large-appliance-models-2026.json'),'utf8'));
// Source specification dataset first committed in 041d777 (JST 2026-12-05); unchanged since.
// Registration date is not a fresh manual verification or the build date.
const registeredAt='2026-12-05';
const registeredLabel=registeredAt.replace(/^(\d{4})-(\d{2})-(\d{2})$/,(_,y,m,d)=>y+'年'+Number(m)+'月'+Number(d)+'日');
const dataDate='<p class="note" data-spec-provenance="1">メーカー公表仕様の初回登録日：<time datetime="'+registeredAt+'" data-spec-date="registered">'+registeredLabel+'</time>。以後の再確認日は未記録です。最新の仕様は下記のメーカー公式情報をご確認ください。</p>';
const settings={
  refrigerators:{label:'冷蔵庫',icon:'🧊',focus:'定格内容積・幅・奥行・高さ',rows:[['定格内容積（L）','capacity'],['幅（mm）','width'],['奥行（mm）','depth'],['高さ（mm）','height'],['種類・ドア','type']],priorities:[['large','500L以上'],['narrow','幅600mm以下'],['small','300L以下']],matches:(p,k)=>k==='large'?p.capacity>=500:k==='narrow'?p.width<=600:p.capacity<=300,sorts:[['容量が大きい順','capacity','desc'],['幅が小さい順','width','asc']],guide:'容量だけでなく、搬入経路、放熱スペース、ドアの開き方、冷凍室の使い方を確認します。外形寸法は据付必要寸法とは異なります。'},
  'washing-machines':{label:'洗濯機',icon:'🧺',focus:'洗濯・乾燥容量・方式・設置寸法',rows:[['洗濯容量（kg）','capacity'],['乾燥容量（kg、0は乾燥機能なし）','dry'],['幅（mm、ホース含む）','width'],['奥行（mm、ホース含む）','depth'],['高さ（mm、ホース含む）','height'],['方式','type']],priorities:[['large','洗濯10kg以上'],['dry','乾燥機能あり'],['narrow','幅600mm以下']],matches:(p,k)=>k==='large'?p.capacity>=10:k==='dry'?p.dry>0:p.width<=600,sorts:[['洗濯容量が大きい順','capacity','desc'],['幅が小さい順','width','asc']],guide:'洗濯容量と乾燥容量は異なります。防水パン、給排水ホース、蛇口の高さ、扉の開閉スペースを実測し、メーカーの設置条件を確認してください。左右開きは別商品に水増しせず掲載型番を代表としています。'},
  televisions:{label:'テレビ',icon:'📺',focus:'画面サイズ・解像度・パネル方式',rows:[['画面サイズ（V型）','size'],['解像度','resolution'],['パネル','panel'],['シリーズ','series']],priorities:[['large','65V型以上'],['compact','50V型以下'],['oled','有機EL']],matches:(p,k)=>k==='large'?p.size>=65:k==='compact'?p.size<=50:p.panel==='有機EL',sorts:[['画面が大きい順','size','desc'],['画面が小さい順','size','asc']],guide:'画面サイズだけでなく、設置台の寸法、視聴距離、外部機器との接続、録画・配信サービスへの対応を確認しましょう。パネル方式のみで画質の優劣は判断しません。'},
  'air-conditioners':{label:'エアコン',icon:'❄️',focus:'冷房目安畳数・シリーズ',rows:[['冷房時おもな適用畳数','room'],['シリーズ','series'],['方式','type'],['モデル年','year']],priorities:[['small','6〜8畳用'],['medium','10〜14畳用'],['large','18畳以上']],matches:(p,k)=>k==='small'?p.room<=8:k==='medium'?p.room>=10&&p.room<=14:p.room>=18,sorts:[['畳数が小さい順','room','asc'],['畳数が大きい順','room','desc']],guide:'冷房時の畳数表示は目安です。断熱性、窓、日射、暖房負荷、電源電圧、コンセント、配管・室外機の設置条件は施工業者に確認してください。設置費用込みの価格や在庫は未確認です。'}
};
const expected={refrigerators:30,'washing-machines':27,televisions:31,'air-conditioners':27};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=p=>p.brand.toLowerCase()+'-'+p.model.toLowerCase();
const categories=Object.entries(settings).map(([key,c])=>{
 const rows=data[key];if(rows.length!==expected[key])throw Error('Unexpected count '+key);
 const seen=new Set();
 const products=rows.map(p=>{
   const pid=id(p);if(seen.has(pid)||!/^[-a-z0-9]+$/.test(pid)||!p.source.startsWith('https://')||c.rows.some(([,k])=>p.facts[k]===undefined))throw Error('Invalid source model '+pid);
   seen.add(pid);
   return {id:pid,name:p.brand+' '+p.model,brand:p.brand,source:p.source,price:null,facts:p.facts,badges:c.rows.slice(0,3).map(([l,k])=>l+'：'+p.facts[k]),scores:Object.fromEntries(c.priorities.map(([k])=>[k,c.matches(p.facts,k)?100:0]))};
 });
 return {...c,key,count:products.length,products};
});
if(categories.reduce((n,c)=>n+c.count,0)!==115)throw Error('Expected 115 verified models');
const file=u=>path.join(out,u.slice(1),'index.html');
const productUrl=(c,p)=>'/'+c.key+'/products/'+p.id+'/';
const pairUrl=(c,a,b)=>'/'+c.key+'/compare/'+a.id+'-vs-'+b.id+'/';
const link=(u,label)=>'<a href="'+esc(u)+'">'+esc(label)+'</a>';
const rel=links=>'<div class="related">'+links.map(x=>link(...x)).join('')+'</div>';
const write=(u,title,desc,body,extra='')=>{
 const f=file(u);
 if(fs.existsSync(f)&&!fs.readFileSync(f,'utf8').includes('data-large-appliance="1"'))throw Error('Refusing to overwrite '+u);
 fs.mkdirSync(path.dirname(f),{recursive:true});
 fs.writeFileSync(f,'<!doctype html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'｜みんなの比較表</title><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+origin+u+'"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/guides.css"><link rel="stylesheet" href="/site-ui.css">'+extra+'</head><body><header class="guide-header"><div class="guide-header-inner"><a class="guide-logo" href="/">みんなの比較表</a><nav class="guide-nav"><a href="/compare/">全カテゴリ</a></nav></div></header><main class="guide-main" data-large-appliance="1">'+body+'</main><footer class="guide-footer"><div class="guide-footer-inner"><a href="/">みんなの比較表</a> ｜ <a href="/methodology/">比較方法</a> ｜ <a href="/affiliate-disclosure/">広告・アフィリエイト方針</a></div></footer><script src="/market-links.js" defer></script></body></html>');
};
const note='<p class="note">メーカーの公開仕様をもとに掲載。販売中かどうか、最新の価格、在庫、設置費用は未確認です。旧型・販売終了品を含む場合があります。実機レビューや性能順位ではありません。</p>';
const breadcrumb=c=>'<div class="breadcrumbs"><a href="/">トップ</a> › '+link('/'+c.key+'/',c.label)+'</div>';
const table=(c,ps)=>'<div class="table-scroll"><table><thead><tr><th>比較項目</th>'+ps.map(p=>'<th>'+link(productUrl(c,p),p.name)+'</th>').join('')+'</tr></thead><tbody>'+c.rows.map(([l,k])=>'<tr><th>'+esc(l)+'</th>'+ps.map(p=>'<td>'+esc(p.facts[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
for(const c of categories){
 const base='/'+c.key+'/',cfg={categoryKey:c.key,categoryName:c.label,itemLabel:'製品',defaultPriority:c.priorities[0][0],budgets:[{label:'価格は公式で確認',value:null}],priorities:c.priorities.map(([key,label])=>({key,label})),compareRows:c.rows.map(([label,key])=>({label,key})),sorts:c.sorts.map(([label,key,direction],i)=>({value:'spec-'+i,label,key,direction})),products:c.products};
 const body=breadcrumb(c)+'<h1>'+c.label+'比較｜'+c.count+'製品</h1><p class="lead">'+esc(c.focus)+'を公式仕様から比較します。条件一致度は指定した数値条件への該当を点数化したもので、実測性能や品質の評価ではありません。</p><section class="generic-finder"><h2>条件から候補を探す</h2><div id="budgetControls" class="generic-control-row"></div><div id="priorityControls" class="generic-control-row"></div></section><section class="catalog-tools"><input id="searchInput" type="search" placeholder="製品名・型番を検索"><select id="brandFilter" aria-label="メーカーで絞り込み"></select><select id="sortSelect" aria-label="並び替え"></select><button id="clearTools" type="button">リセット</button><div id="toolsCount"></div></section><div class="generic-summary"><h2>条件別の比較結果</h2><span id="conditionText"></span></div><div id="list" class="generic-list" aria-live="polite"></div><section id="compare" class="generic-compare" hidden><h2>選んだ製品を比較 <span id="compareCount"></span></h2><div class="table-scroll"><table><thead id="compareHead"></thead><tbody id="compareBody"></tbody></table></div><button id="clearCompare" type="button">比較をクリア</button></section><h2>選ぶ前の確認ポイント</h2><p>'+esc(c.guide)+'</p>'+rel([[base+'compare/','2製品の直接比較一覧'],['/first-apartment/','新生活の家電選び']])+'<section class="static-product-list"><h2>掲載'+c.count+'製品</h2><div class="static-product-grid">'+c.products.map(p=>link(productUrl(c,p),p.name)).join('')+'</div></section>'+note;
 write(base,c.label+'の比較｜'+c.count+'製品の'+c.focus,c.label+'の'+c.count+'製品を'+c.focus+'で比較。型番検索・メーカー絞り込み・公式仕様への案内。',body,'<link rel="stylesheet" href="/category-comparison.css"><script>window.COMPARISON_CONFIG='+JSON.stringify(cfg).replace(/</g,'\\u003c')+';</script><script src="/category-comparison.js" defer></script>');
 for(const p of c.products){
   const u=productUrl(c,p),desc=p.name+'の'+c.rows.slice(0,3).map(([l,k])=>l+' '+p.facts[k]).join('、')+'をメーカー公式情報から整理。価格・設置条件は公式で確認。';
   const schema={'@context':'https://schema.org','@graph':[{'@type':'Product',name:p.name,brand:{'@type':'Brand',name:p.brand},model:data[c.key].find(x=>id(x)===p.id).model,category:c.label,url:origin+u,description:desc},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'トップ',item:origin+'/'},{'@type':'ListItem',position:2,name:c.label,item:origin+base},{'@type':'ListItem',position:3,name:p.name,item:origin+u}]}]};
   const body=breadcrumb(c)+'<h1>'+esc(p.name)+'</h1><div class="product-visual catalog-detail-visual"><span class="catalog-fallback-icon" aria-hidden="true">'+c.icon+'</span><small>商品画像未取得</small></div><p class="lead">'+esc(desc)+'</p><h2>メーカー公表仕様</h2><div class="table-scroll"><table><tbody>'+c.rows.map(([l,k])=>'<tr><th>'+esc(l)+'</th><td>'+esc(p.facts[k])+'</td></tr>').join('')+'</tbody></table></div>'+dataDate+'<p>価格・在庫：未確認</p><h2>購入・設置前の確認</h2><p>'+esc(c.guide)+'</p><a class="official" href="'+esc(p.source)+'" rel="noopener noreferrer" target="_blank">メーカー公式の比較表・仕様を確認</a><h2>同カテゴリの比較</h2>'+rel([[base,c.label+'一覧'],[base+'compare/','直接比較一覧'],[base+'?compare='+encodeURIComponent(p.id+','+c.products.find(x=>x.id!==p.id).id),'2商品を比較']])+note;
   write(u,p.name+'の仕様・比較',desc,body,'<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>');
 }
 // Pair models with distinct specs or same family; link every product, no cross-category pair.
 const pairs=[];for(let i=0;i<c.products.length;i+=2){pairs.push([c.products[i],c.products[(i+1)%c.products.length]])}
 for(const [a,b] of pairs){
   const u=pairUrl(c,a,b),desc=a.name+'と'+b.name+'の'+c.focus+'を公式情報から横並びで確認。実売価格・設置可否は未確認。';
   const differences=c.rows.filter(([,k])=>a.facts[k]!==b.facts[k]);
   write(u,a.name+'と'+b.name+'の違い',desc,breadcrumb(c)+'<h1>'+esc(a.name)+'と'+esc(b.name)+'を比較</h1><p class="lead">'+esc(desc)+'</p>'+table(c,[a,b])+'<h2>掲載仕様の主な違い</h2>'+(differences.length?'<ul>'+differences.map(([l,k])=>'<li>'+esc(l)+'：'+esc(a.facts[k])+' ／ '+esc(b.facts[k])+'</li>').join('')+'</ul>':'<p>掲載項目の範囲では同じです。メーカーの詳細仕様で追加の違いを確認してください。</p>')+'<h2>購入前の確認</h2><p>'+esc(c.guide)+'</p>'+rel([[productUrl(c,a),a.name+' 詳細'],[productUrl(c,b),b.name+' 詳細'],[a.source,a.brand+' 公式仕様'],[b.source,b.brand+' 公式仕様'],[base+'compare/','比較一覧']])+note);
 }
 write(base+'compare/',c.label+'の直接比較一覧｜'+pairs.length+'組',c.label+'の'+pairs.length+'組の仕様を直接比較。容量・サイズなどの公式情報と購入前の確認項目。',breadcrumb(c)+'<h1>'+c.label+'の直接比較'+pairs.length+'組</h1><p class="lead">'+esc(c.focus)+'を比較します。</p>'+rel(pairs.map(([a,b])=>[pairUrl(c,a,b),a.name+' vs '+b.name]))+'<h2>候補を探し直す</h2><p>'+esc(c.guide)+'</p>'+rel([[base,c.count+'製品の条件比較']])+note);
}
const patch=(name,fn)=>{const p=path.join(root,name),old=fs.readFileSync(p,'utf8'),next=fn(old);if(next===undefined)throw Error('Invalid patch '+name);if(next!==old)fs.writeFileSync(p,next)};
const insert=(s,start,stop,content)=>{const a=s.indexOf(start),b=s.indexOf(stop,a);if(a<0||b<0)throw Error('Missing insertion anchor '+start);return s.slice(0,b)+content+s.slice(b)};
const totals=s=>s.replaceAll('25カテゴリ','29カテゴリ').replaceAll('585商品','700商品');
const navLinks=categories.map(c=>'<a href="/'+c.key+'/">'+c.icon+' '+c.label+c.count+'製品</a>').join('');
patch('index.html',s=>{
 s=totals(s);const m=s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);if(!m)throw Error('Homepage schema missing');
 const j=JSON.parse(m[1]),list=j['@graph'].find(x=>x['@type']==='ItemList');
 for(const c of categories){const url=origin+'/'+c.key+'/';if(!list.itemListElement.some(x=>x.url===url))list.itemListElement.push({'@type':'ListItem',position:list.itemListElement.length+1,name:c.label+'比較',url})}
 list.numberOfItems=list.itemListElement.length;if(list.numberOfItems!==29)throw Error('Homepage category count '+list.numberOfItems);
 s=s.replace(m[0],'<script type="application/ld+json">'+JSON.stringify(j)+'</script>');
 if(!s.includes('href="/refrigerators/"'))s=s.replace('<h2>比較方針</h2>','<h2>大型家電の比較</h2><nav class="initial-links" aria-label="大型家電">'+navLinks+'</nav><h2>比較方針</h2>');
 return s;
});
patch('public/compare/index.html',s=>{
 s=totals(s);
 if(!s.includes('href="/refrigerators/"')){
 const cards=categories.map(c=>'<article><h2>'+c.icon+' '+c.label+'</h2><p>'+c.count+'製品を公式仕様で比較。</p><div class="directory-actions">'+link('/'+c.key+'/',c.count+'製品の比較')+' '+link('/'+c.key+'/compare/','直接比較一覧')+'</div></article>').join('');
 const anchor='</section><h2>カテゴリ別の直接比較</h2>';if(!s.includes(anchor))throw Error('Missing comparison directory anchor');
 s=s.replace(anchor,cards+anchor);
 }
 return s;
});
patch('public/category-home.js',s=>{
 s=totals(s);
 if(!s.includes("['/refrigerators/'"))s=insert(s,'const categoryAdditions = [','\n  ];','\n'+categories.map(c=>"    ['/"+c.key+"/','"+c.icon+" "+c.label+c.count+"製品','"+c.key+"'],").join('\n'));
 if(!s.includes("key:'refrigerators'"))s=insert(s,'const guideSections = [','\n  ];','\n'+categories.map(c=>"    {key:'"+c.key+"',eyebrow:'NEW GUIDES',title:'"+c.label+"の選び方',description:'"+c.focus+"で比較。',links:[['/"+c.key+"/','"+c.count+"製品を比較'],['/"+c.key+"/compare/','直接比較一覧']]},").join('\n'));
 return s;
});
patch('public/market-links.js',s=>{s=totals(s);if(!s.includes("href:'/refrigerators/'"))s=insert(s,'const categoryCards = [','\n  ];','\n'+categories.map(c=>"    {href:'/"+c.key+"/',icon:'"+c.icon+"',title:'"+c.label+"',count:'"+c.count+"製品',desc:'"+c.focus+"',category:'"+c.key.replaceAll('-','_')+"',badge:'NEW'},").join('\n'));return s});
patch('scripts/enhance-static-navigation.mjs',s=>{s=totals(s);if(!s.includes("key: 'refrigerators'"))s=insert(s,'const categories = [','\n];','\n'+categories.map(c=>"  {key: '"+c.key+"',href:'/"+c.key+"/',icon:'"+c.icon+"',label:'"+c.label+"',count:'"+c.count+"製品'},").join('\n'));return s});
patch('scripts/build-product-catalog.mjs',s=>{
 if(!s.includes("'refrigerators':'冷蔵庫'"))s=insert(s,'const categoryNames = {','\n};',',\n'+categories.map(c=>"  '"+c.key+"':'"+c.label+"'").join(',\n'));
 return s.replace('output.length<530','output.length<700').replace('size<25','size<29');
});
patch('scripts/enhance-product-seo.mjs',s=>s.includes("'refrigerators':'冷蔵庫'")?s:insert(s,'const CATEGORY_LABELS = {','\n};','\n'+categories.map(c=>"  '"+c.key+"':'"+c.label+"',").join('\n')));
patch('public/category-comparison.js',s=>{
 if(!s.includes("'refrigerators'")){s=s.replace(/const hasDetail = \(\) => \[([^\]]+)\]/,(m,a)=>"const hasDetail = () => ["+a+','+categories.map(c=>"'"+c.key+"'").join(',')+"]");s=s.replace(/const imageIcons = \{([^}]+)\}/,(m,a)=>"const imageIcons = {"+a+','+categories.map(c=>"'"+c.key+"':'"+c.icon+"'").join(',')+"}")}
 return s;
});
for(const n of ['scripts/validate-generated-site.mjs','scripts/validate-added-categories.mjs','scripts/site-quality-audit.mjs','scripts/apply-site-finishing.mjs','public/og-image.svg'])patch(n,s=>totals(s).replaceAll('"numberOfItems":25','"numberOfItems":29').replaceAll('numberOfItems:25','numberOfItems:29').replaceAll('size !== 25) fail','size !== 29) fail').replaceAll('must include 25 categories','must include 29 categories'));
patch('scripts/validate-added-categories.mjs',s=>{
 if(s.includes('Validate new large appliance categories'))return s;
 return s+'\n// Validate new large appliance categories and exact inventory at build time.\n'+
 'for(const [key,count] of Object.entries('+JSON.stringify(expected)+')){const html=read(key+"/index.html"),m=html.match(/window\\.COMPARISON_CONFIG\\s*=\\s*(\\{[^<]+\\});\\s*<\\/script>/);if(!m)fail("Missing new category config "+key);const cfg=JSON.parse(m[1]);if(cfg.products.length!==count||cfg.categoryKey!==key)fail("Wrong count "+key);if(!root.includes("/"+key+"/")||!directory.includes("/"+key+"/")||!categorySitemap.includes("<loc>"+origin+"/"+key+"/</loc>"))fail("Missing category navigation "+key);for(const p of cfg.products){const url="/"+key+"/products/"+p.id+"/",detail=read(url.slice(1)+"index.html");if(p.price!==null||!p.source.startsWith("https://")||!detail.includes(p.name)||!detail.includes(p.source)||!productSitemap.includes("<loc>"+origin+url+"</loc>")||!searchIndex.some(x=>x.url===url))fail("Invalid new model "+url)}}\nif(searchIndex.length!==700||new Set(searchIndex.map(x=>x.category)).size!==29)fail("Expected 700 models across 29 categories");\n';
});
for(const name of ['sitemap.xml','sitemap-categories.xml'])patch('public/'+name,s=>{
 for(const c of categories){const u=origin+'/'+c.key+'/';if(!s.includes('<loc>'+u+'</loc>'))s=s.replace('</urlset>','<url><loc>'+u+'</loc></url>\n</urlset>')}
 return s;
});
console.log('Added 115 verified large appliance models: '+categories.map(c=>c.key+' '+c.count).join(', ')+'; expected total 700 products / 29 categories.');
