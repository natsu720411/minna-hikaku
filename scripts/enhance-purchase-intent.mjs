// Build static, labelled purchase navigation from the existing catalogue only.
// Runtime upgrades links from verified manufacturer evidence; no external API at build time.
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'public');
const cat=JSON.parse(fs.readFileSync(path.join(root,'product-catalog.json'),'utf8'));
const file=u=>path.join(root,u.replace(/^\//,''),'index.html');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decode=s=>String(s).replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ');
const norm=s=>decode(s).normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const removeFallback=html=>html.replace(/<section[^>]*data-merchant-fallback="(?:product|pair)"[^>]*>[\s\S]*?<\/section>/g,'');
const insertAfterLead=(html,block)=>{
 const lead=/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>[\s\S]*?<\/p>/i;
 if(lead.test(html))return html.replace(lead,m=>m+block);
 if(/<\/h1>/i.test(html))return html.replace(/<\/h1>/i,'</h1>'+block);
 throw Error('Missing page heading');
};
const patch=(u,fn)=>{const dest=file(u);if(!fs.existsSync(dest))throw Error('Missing purchase-intent target '+u);const old=fs.readFileSync(dest,'utf8'),next=fn(old);if(next!==old)fs.writeFileSync(dest,next);};
const meta=(html,title,description)=>{
 html=html.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>');
 for(const [attr,key,value] of [['name','description',description],['name','twitter:title',title],['name','twitter:description',description],['property','og:title',title],['property','og:description',description]]){
  const pattern=new RegExp('<meta\\s+'+attr+'=["\\x27]'+key+'["\\x27][^>]*>','i');
  const tag='<meta '+attr+'="'+key+'" content="'+esc(value)+'">';
  html=pattern.test(html)?html.replace(pattern,tag):html.replace('</head>',tag+'</head>');
 }
 return html;
};
const decision=(html,body)=>{
 const block='<section class="summary-box" data-purchase-decision="1">'+body+'</section>';
 const re=/<section[^>]*data-purchase-decision="1"[^>]*>[\s\S]*?<\/section>/;
 return re.test(html)?html.replace(re,block):insertAfterLead(html,block);
};
// Verified official specifications: Anker Q20i and Q30i model pages.
// Reference only documented attributes, not current merchant price or estimated sound quality.
const q='/over-ear-headphones/compare/soundcore-q20i-vs-soundcore-q30i/';
const air='/earphones/compare/earfun-air-pro-4-vs-soundcore-p42i/';
patch(q,html=>decision(meta(html,
 'Soundcore Q20iとQ30iの違い｜電池持ち・重さ・Bluetoothを比較',
 'Anker Soundcore Q20iとQ30iを比較。ANC使用時の公称再生時間は40時間と50時間、重さ約246gと263g。Bluetooth規格や購入前の確認ポイント、販売先を整理。'),
 '<h2>Q20iとQ30i、どちらを選ぶ？</h2><p>Q20iは約246g、Q30iは約263g。軽さを重視するならQ20i、充電頻度を減らしたいなら公称時間の長いQ30iも候補です。</p><p>ANC使用時は最大40時間と50時間、通常再生では最大60時間と80時間。BluetoothはQ20iが5.0、Q30iが5.3で、双方がSBC・AACに対応します（2026年12月23日メーカー公表仕様確認）。</p><p>公称時間・規格だけで実際の音質やANC性能は判断できません。装着感、接続端末、現在の販売価格を確認して選びましょう。</p><div class="related"><a href="https://www.ankerjapan.com/products/a3004" target="_blank" rel="noopener noreferrer">Q20iメーカー公式仕様</a><a href="https://www.ankerjapan.com/products/a3028n14" target="_blank" rel="noopener noreferrer">Q30iメーカー公式仕様</a></div>'));
patch(air,html=>decision(meta(html,
 'EarFun Air Pro 4とSoundcore P42iの違い｜価格・電池・防塵を比較',
 'EarFun Air Pro 4とAnker Soundcore P42iの違いを比較。ANC使用時の公称再生7.5時間と8.5時間、IPX5とIP55、LDAC・aptX対応の確認ポイント。最新価格は販売先で確認。'),
 '<h2>購入前の選び分け</h2><ul><li>対応Android端末でaptX系コーデックを使いたい場合はAir Pro 4の掲載仕様を確認。</li><li>ANC使用時の公称再生時間や防塵等級の表記を重視する場合はP42iも候補。</li><li>どちらもLDAC対応ですが、スマートフォン側の対応条件と装着感を確認。実売価格は販売ページで確認してください。</li></ul><div class="related"><a href="/earphones/products/earfun-air-pro-4/">Air Pro 4の商品詳細</a><a href="/earphones/products/soundcore-p42i/">P42iの商品詳細</a></div>'));
for(const [u,title,url,label] of [
 ['/over-ear-headphones/','予算・電池持ちで迷ったら',q,'Q20iとQ30iの違いを見る'],
 ['/earphones/','電池持ち・対応コーデックで迷ったら',air,'Air Pro 4とP42iの違いを見る']
]){
 patch(u,html=>{
  const block='<section class="ux-buying-quick" data-comparison-entry="1"><h2>'+esc(title)+'</h2><div class="related"><a href="'+url+'">'+esc(label)+'</a></div></section>';
  const re=/<section[^>]*data-comparison-entry="1"[^>]*>[\s\S]*?<\/section>/;
  return re.test(html)?html.replace(re,block):insertAfterLead(html,block);
 });
}
const byCategory=new Map();
for(const p of cat){
 if(!p.name||!p.url||!p.category)throw Error('Incomplete catalogue row');
 const a=byCategory.get(p.category)||[];a.push(p);byCategory.set(p.category,a);
}
function row(p,placement){
 // A search link is safe in static HTML even after direct-link verification expires.
 const amazon='https://www.amazon.co.jp/s?k='+encodeURIComponent(p.name)+'&tag=minnahikaku-22';
 const rakuten='/rakuten/?q='+encodeURIComponent(p.name);
 const attrs=' data-product="'+esc(p.name)+'" data-category="'+esc(p.category)+'" data-placement="'+placement+'"';
 return '<div class="merchant-row" data-merchant-product="'+esc(p.name)+'"><b>'+esc(p.name)+'</b><div class="market-links"><a class="market-btn amazon" href="'+esc(amazon)+'" target="_blank" rel="nofollow noopener noreferrer sponsored" data-track="amazon_click" data-affiliate="amazon" data-link-kind="search"'+attrs+'>Amazonで探す（PR）</a><a class="market-btn rakuten" href="'+esc(rakuten)+'" target="_blank" rel="nofollow noopener noreferrer" data-track="rakuten_click" data-affiliate-status="pending"'+attrs+'>楽天で販売先を探す</a></div></div>';
}
function fallback(products,kind){
 const placement=kind==='pair'?'comparison_article':'product_detail';
 return '<section class="merchant-entry" data-merchant-fallback="'+kind+'"><strong>最新価格・販売先を確認</strong><p>広告リンクを含みます。型番・色・送料・保証・最新価格は販売ページでご確認ください。</p>'+products.map(p=>row(p,placement)).join('')+'</section>';
}
function place(html,products,kind){
 html=removeFallback(html);
 const block=fallback(products,kind);
 const decisionRe=/<section[^>]*data-purchase-decision="1"[^>]*>[\s\S]*?<\/section>/;
 return decisionRe.test(html)?html.replace(decisionRe,m=>m+block):insertAfterLead(html,block);
}
function matchPair(html,products){
 const main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||html;
 for(const h of main.matchAll(/<thead\b[^>]*>([\s\S]*?)<\/thead>/gi)){
  const labels=[...h[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(x=>norm(x[1]));
  if(labels.length!==3)continue;
  const matched=labels.slice(1).map(s=>products.filter(p=>norm(p.name)===s));
  if(matched.every(a=>a.length===1)&&matched[0][0].url!==matched[1][0].url)return matched.map(a=>a[0]);
 }
 // Only use explicit links when exactly two catalogue products appear in the article.
 const hrefs=new Set([...main.matchAll(/href=["']([^"']+)["']/g)].map(x=>x[1]));
 const matched=products.filter(p=>hrefs.has(p.url));
 return matched.length===2?matched:null;
}
let productCount=0,pairCount=0,unresolved=0;
for(const p of cat){patch(p.url,html=>place(html,[p],'product'));productCount++;}
for(const [category,products] of byCategory){
 const dir=path.join(root,category,'compare');
 if(!fs.existsSync(dir))continue;
 for(const d of fs.readdirSync(dir,{withFileTypes:true})){
  if(!d.isDirectory()||!fs.existsSync(path.join(dir,d.name,'index.html')))continue;
  const url='/'+category+'/compare/'+d.name+'/';
  patch(url,html=>{
   const clean=removeFallback(html);
   const matched=matchPair(clean,products);
   if(!matched){unresolved++;return clean;}
   pairCount++;return place(clean,matched,'pair');
  });
 }
}
console.log('Purchase-intent navigation: '+productCount+' products, '+pairCount+' exact-catalogue pair pages; '+unresolved+' unresolved pairs retain existing runtime UI. Two priority comparisons and category entries updated.');
