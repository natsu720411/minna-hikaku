import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'public');
const origin='https://minna-hikaku.vercel.app';
const file=u=>path.join(root,u.slice(1),'index.html');
const exists=u=>fs.existsSync(file(u));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(u,label)=>'<a href="'+esc(u)+'">'+esc(label)+'</a>';
const related=list=>'<div class="related">'+list.filter(([url])=>!url.startsWith('/')||exists(url)).map(([url,label])=>link(url,label)).join('')+'</div>';
const price='/purchase-price-check/',popular='/popular-products/',older='/earphones/soundcore-previous-models/';
const urls=[];
function write(u,title,desc,body){
  const dest=file(u);if(fs.existsSync(dest)&&!fs.readFileSync(dest,'utf8').includes('data-merchant-guide="1"'))throw Error('Existing page conflict: '+u);
  const html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'｜みんなの比較表</title><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+origin+u+'"><link rel="stylesheet" href="/guides.css"><link rel="stylesheet" href="/site-ui.css"><link rel="icon" href="/favicon.svg"></head><body><header class="guide-header"><div class="guide-header-inner"><a class="guide-logo" href="/">みんなの比較表</a><nav class="guide-nav"><a href="/">全カテゴリ</a></nav></div></header><main class="guide-main" data-merchant-guide="1"><div class="breadcrumbs"><a href="/">トップ</a> › '+esc(title)+'</div><h1>'+esc(title)+'</h1><p class="lead">'+esc(desc)+'</p>'+body+'</main><footer class="guide-footer"><a href="/methodology/">比較方法</a> ｜ <a href="/affiliate-disclosure/">広告・アフィリエイト方針</a></footer><script src="/market-links.js" defer></script></body></html>';
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html);urls.push(u);
}
function patch(u,marker,html){
  if(!exists(u))return false;
  const dest=file(u),before=fs.readFileSync(dest,'utf8');
  if(before.includes('data-'+marker+'="1"'))return true;
  if(!before.includes('</main>'))return false;
  const after=before.replace('</main>','<section class="discovery-block" data-'+marker+'="1">'+html+'</section></main>');
  fs.writeFileSync(dest,after);return true;
}
write(price,'Amazon・楽天で家電を買う前の価格比較チェック','同じ型番・仕様の販売価格に送料や設置費を加えて、支払総額を比較する方法。最新価格は販売サイトで確認します。',
  '<h2>価格を比べる順番</h2><ol><li>本体の型番・容量・色・付属品を揃える。セット品や整備済み品は別商品として扱います。</li><li>販売ページの税込価格、送料、設置費、回収費を確認する。</li><li>確実に使える値引きだけを引く。ポイントは付与条件と利用期限を確認し、支払総額と分けて考える。</li><li>納期、販売元、返品条件、メーカー保証を確認する。</li></ol><h2>購入先の比較欄の見方</h2><p>Amazonは販売ページで最新価格を確認できます。楽天の参考価格は、取得できたときだけ取得日時付きで表示します。同じモデルでも販売店・色・セット内容で価格が変わるため、サイト上で最安値とは断定していません。</p><h2>大型家電で忘れやすい費用</h2><p>冷蔵庫・洗濯機は搬入経路や設置費、古い製品の回収費を確認してください。エアコンは標準工事の範囲や追加工事費、配管・電源条件も明細で確認します。</p>'+related([['/appliance-size-check/','設置サイズ診断'],['/buying-calculators/','費用・予算の計算ツール'],['/','家電を比較']]));
// The retailer pages themselves own the rankings. Never manufacture a sales ranking.
const demand=[
['/smartwatches/compare/galaxy-watch8-40-vs-galaxy-watch8-44/','Galaxy Watch8 40mmと44mmの違い','手首周り、ケースサイズ、画面の見やすさ、バンド適合、通信方式を確認して選びましょう。サイズの違いだけで性能の優劣は決められません。','表示増加'],
['/laptops/student/','学生向けノートPC','大学・学部指定のOS、必要ソフト、メモリとストレージ条件を確認。学内への持ち運びでは本体とACアダプターを含めた重量、端子、オンライン授業のカメラも確認してください。','低CTR'],
['/rice-cookers/compare/','炊飯器の直接比較','炊飯容量、加熱方式、保温、お手入れ、内釜と交換部品の入手性を揃えて比較。価格だけでなく、普段炊く量に合った候補を探してください。','表示増加'],
['/over-ear-headphones/compare/soundcore-q20i-vs-soundcore-q30i/','Soundcore Q20iとQ30i','ノイズ低減機能の利用条件、対応コーデック、装着感、充電と接続方式を公式仕様で比較しましょう。公称時間と実測の音質は別の指標です。','表示増加'],
['/laptops/lightweight/','軽量ノートPC','本体重量に加えて充電器・ケースも含めた携帯重量を確認。画面サイズ、USB-C充電の条件、実際に使うソフトに必要な性能も確認しましょう。','低CTR']
];
const rising=demand.filter(([u,,,reason])=>reason==='表示増加'&&exists(u));
write(popular,'家電の売れ筋ランキングと注目の比較','販売サイトの売れ筋ランキングを直接確認し、気になる製品を仕様比較するためのページです。',
'<h2>販売サイトのランキング</h2><p>掲載順位は販売サイトごとに異なり、日時で変化します。当サイト独自の販売数ランキングではありません。</p><div class="related"><a href="https://www.amazon.co.jp/gp/bestsellers" rel="noopener noreferrer" target="_blank">Amazon 売れ筋ランキング</a><a href="https://ranking.rakuten.co.jp/daily/562637/" rel="noopener noreferrer" target="_blank">楽天市場 家電ランキング</a></div><h2>検索で表示が増えた比較ページ</h2><p>2026年11月23日〜12月20日のGoogle Search Console週次点検で、前28日より表示が増えた改善候補のうち、公開ページを確認できたものです。販売数・閲覧数ランキングではありません。</p>'+ (rising.length?'<ul>'+rising.map(([u,label,advice])=>'<li>'+link(u,label)+'：'+esc(advice)+'</li>').join('')+'</ul>':'<p>現在、掲載する比較候補はありません。</p>')+'<h2>ランキングから買う前に</h2><p>上位の製品でも利用環境に合わないことがあります。型番、送料、保証と仕様を比較してください。</p>'+related([[price,'購入前の価格比較チェック'],['/','カテゴリ横断の商品比較']]));
write(older,'Soundcoreの新旧モデル比較｜Liberty 5・P42iと従来モデル','メーカーが明示した世代関係に基づく選び方。旧製品の販売状況と最新価格は公式情報・販売ページで確認します。',
'<h2>Liberty 5とLiberty 4</h2><p>メーカーの発売資料ではLiberty 5をLiberty 4の次世代モデルとしています。Liberty 5はノイズキャンセリング機能、再生時間、防塵・防水規格が更新されました。Liberty 4 NCやLiberty 4 Proは別モデルなので混同しないようにしてください。</p>'+related([['/earphones/products/soundcore-liberty-5/','Liberty 5の仕様比較'],['https://corp.ankerjapan.com/news/542','Anker公式：Liberty 5発売資料']])+'<h2>P42iとP40i</h2><p>メーカーのP42i製品ページでは従来モデルにP40iを挙げています。ケースと本体が小型化し、ノイズキャンセリングが更新されたと説明されています。音の好みや実際の装着感は試聴・試着で確認し、旧製品は価格・保証・在庫も確認しましょう。</p>'+related([['/earphones/products/soundcore-p42i/','P42iの掲載仕様'],['https://www.ankerjapan.com/products/d1205','Anker公式：P42iの製品情報']])+'<h2>旧モデルを購入する前に</h2><p>現在の販売価格を比べ、必要な機能が旧モデルに備わっているか確認します。未確認の旧製品の価格や販売数を登録していません。</p>'+related([[price,'価格比較チェック'],['/earphones/','イヤホン一覧']]));
let targeted=0;
for(const [u,label,advice] of demand){
 if(patch(u,'purchase-intent','<h2>購入前に確認するポイント</h2><p>'+esc(advice)+'</p>'+related([[price,'Amazon・楽天の価格比較方法'],[popular,'注目の比較・売れ筋ランキング']]))){targeted++;}
}
for(const u of ['/earphones/','/earphones/products/soundcore-liberty-5/','/earphones/products/soundcore-p42i/'])patch(u,'verified-generation-links','<h2>旧モデルと比較する</h2>'+related([[older,'Liberty 5・P42iと従来モデルの違い']]));
const catalog=JSON.parse(fs.readFileSync(path.join(root,'product-catalog.json'),'utf8'));
let categories=0;
for(const key of new Set(catalog.map(p=>p.category))){if(patch('/'+key+'/','merchant-guide-links','<h2>販売先・売れ筋を確認する</h2>'+related([[price,'購入前の総額比較'],[popular,'Amazon・楽天の売れ筋ランキング']]))){categories++;}}
const sitemap=path.join(root,'sitemap-guides.xml');let xml=fs.readFileSync(sitemap,'utf8');
for(const u of urls){if(!xml.includes('<loc>'+origin+u+'</loc>')){if(!xml.includes('</urlset>'))throw Error('Invalid guide sitemap');xml=xml.replace('</urlset>','  <url><loc>'+origin+u+'</loc></url>\n</urlset>');}}
fs.writeFileSync(sitemap,xml);
console.log('Merchant guides: '+urls.length+' guide pages; '+targeted+' GSC candidate pages; '+categories+' category entry points. No product or price claims invented.');
