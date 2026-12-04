import fs from 'node:fs';
import path from 'node:path';
import { specOnlyEarphones as models } from '../src/data/earphone-spec-additions.js';
const dest=path.resolve(process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'public');
const origin='https://minna-hikaku.vercel.app';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=p=>'/earphones/products/'+p.id+'/';
const yen=p=>p.price.toLocaleString('ja-JP')+'円';
const page=(title,desc,href,body,schema='')=>'<!doctype html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+origin+href+'"><link rel="stylesheet" href="/guides.css"><link rel="stylesheet" href="/site-ui.css"><link rel="icon" href="/favicon.svg" type="image/svg+xml">'+schema+'</head><body><header class="guide-header"><div class="guide-header-inner"><a class="guide-logo" href="/">みんなの比較表</a><nav class="guide-nav"><a href="/earphones/">イヤホン</a><a href="/earphones/compare/">直接比較</a></nav></div></header><main class="guide-main">'+body+'</main><footer class="guide-footer"><div class="guide-footer-inner"><a href="/">みんなの比較表</a> ｜ <a href="/methodology/">比較方法</a></div></footer><script src="/market-links.js" defer></script></body></html>';
const write=(href,html)=>{const file=path.join(dest,href.slice(1),'index.html');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html)};
const patch=(href,html)=>{const file=path.join(dest,href.slice(1),'index.html');let old=fs.readFileSync(file,'utf8');if(old.includes('data-verified-additions="1"'))return;const anchor='</main>';if(!old.includes(anchor))throw Error('Missing main: '+href);fs.writeFileSync(file,old.replace(anchor,html+anchor))};
const facts=p=>[['掲載参考価格',yen(p)],['Bluetooth',p.bluetooth],['ドライバー',p.driver],['主な対応コーデック',p.codec],['公称再生時間',p.batteryText],['防塵・防水',p.waterRating]];
const section=(title,links)=>'<section class="discovery-block" data-verified-additions="1"><h2>'+esc(title)+'</h2><div class="related">'+links.map(([href,label])=>'<a href="'+esc(href)+'">'+esc(label)+'</a>').join('')+'</div></section>';
const [plus,i]=models;
const pairHref='/earphones/compare/earfun-air-pro-4i-vs-earfun-air-pro-4-plus/';
const oldHref='/earphones/compare/earfun-air-pro-4-vs-earfun-air-pro-4i/';
for(const p of models.filter(p=>p.brand==='EarFun')){
 const href=url(p),description=p.name+'の公式公開仕様を、掲載参考価格・Bluetooth・対応コーデック・再生時間・防水規格から比較。編集スコアは未評価。';
 const schema='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Product',name:p.name,brand:{'@type':'Brand',name:p.brand},description,url:origin+href},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'トップ',item:origin+'/'},{'@type':'ListItem',position:2,name:'イヤホン比較',item:origin+'/earphones/'},{'@type':'ListItem',position:3,name:p.name,item:origin+href}]}]}).replace(/</g,'\\u003c')+'</script>';
 const links=[[pairHref,'Air Pro 4iと4+の比較'],[oldHref,'Air Pro 4と4iの比較'],['/earphones/compare/earfun-air-pro-4-vs-earfun-air-pro-4-plus/','Air Pro 4と4+の比較']];
 const body='<div class="breadcrumbs"><a href="/">トップ</a> › <a href="/earphones/">イヤホン</a> › '+esc(p.name)+'</div><span class="update-pill">2026年12月4日 公式公開情報確認</span><h1>'+esc(p.name)+'を比較</h1><div class="product-visual catalog-detail-visual"><span class="catalog-fallback-icon" aria-hidden="true">🎧</span><small>商品画像未取得</small></div><p class="lead">'+esc(description)+'</p><h2>メーカー公表仕様</h2><div class="table-scroll"><table><tbody>'+facts(p).map(([label,value])=>'<tr><th>'+esc(label)+'</th><td>'+esc(value)+'</td></tr>').join('')+'</tbody></table></div><p>ANC・マルチポイント・ワイヤレス充電対応。装着感、音質、遮音性は実測比較していません。再生時間は利用条件によって変化します。</p><a class="official" href="'+esc(p.sourceUrl)+'" target="_blank" rel="noopener noreferrer">EarFun公式で仕様・販売状況を確認 ↗</a>'+section('関連モデルの仕様比較',links)+'<div class="cta"><h2>他の商品と比較する</h2><a href="/?compare='+encodeURIComponent(p.id+',earfun-air-pro-4')+'">Air Pro 4と比較表を開く →</a></div><p class="note">価格はメーカー公式サイトの掲載参考値です。最新価格・在庫・実際の性能を保証しません。</p>';
 write(href,page(p.name+'の仕様・価格を比較｜みんなの比較表',description,href,body,schema));
}
const old={name:'EarFun Air Pro 4',id:'earfun-air-pro-4',price:9990,bluetooth:'5.4',driver:'10mmダイナミック',codec:'LDAC・aptX Lossless',batteryOff:'最大11時間／52時間（本体／ケース込み、ANCオフ）',waterRating:'IPX5（公式個別仕様欄）',sourceUrl:'https://www.myearfun.com/jp/headphones/earfun-air-pro-4-adaptive-anc-true-wireless-earbuds-black'};
for(const [a,b,href] of [[i,plus,pairHref],[old,i,oldHref]]){
 const title=a.name+'と'+b.name+'の違い';
 const rows=[['掲載参考価格',yen(a),yen(b)],['Bluetooth',a.bluetooth,b.bluetooth],['ドライバー',a.driver,b.driver],['主な対応コーデック',a.codec,b.codec],['公称再生時間（本体／ケース）',a.batteryOff,b.batteryOff],['防塵・防水',a.waterRating,b.waterRating]];
 const difference=Math.abs(a.price-b.price).toLocaleString('ja-JP');
 const desc=title+'をメーカー公表仕様・参考価格で比較。価格差・ドライバー・対応コーデック・防水の確認ポイントを整理。';
 const body='<div class="breadcrumbs"><a href="/">トップ</a> › <a href="/earphones/">イヤホン</a> › <a href="/earphones/compare/">直接比較</a></div><span class="update-pill">2026年12月4日 公式公開情報確認</span><h1>'+esc(title)+'</h1><p class="lead">'+esc(desc)+'</p><div class="summary-box"><h2>購入前に確認したい違い</h2><p>掲載参考価格の差は'+difference+'円です。ドライバー構成、対応コーデック、再生条件の違いを確認してください。構成の違いのみで音質やANCの優劣は断定できません。</p></div><h2>公称仕様比較</h2><div class="table-scroll"><table><thead><tr><th>項目</th><th>'+esc(a.name)+'</th><th>'+esc(b.name)+'</th></tr></thead><tbody>'+rows.map(row=>'<tr><th>'+esc(row[0])+'</th><td>'+esc(row[1])+'</td><td>'+esc(row[2])+'</td></tr>').join('')+'</tbody></table></div><p class="note">条件が異なる公称再生時間は単純な性能ランキングに使えません。Air Pro 4の公式比較表と個別仕様欄には防塵表記の差があるため個別仕様欄を採用しました。</p><h2>比較後に確認すること</h2><p>使用端末のコーデック対応、装着感、保証、最新の販売価格を確認してください。</p><div class="related">'+[a,b].map(p=>'<a href="'+url(p)+'">'+esc(p.name)+' 詳細</a><a href="'+esc(p.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(p.name)+' 公式仕様 ↗</a>').join('')+'</div><p class="note">実機レビューではありません。価格・仕様は変動します。</p>';
 write(href,page(title+'｜価格・電池・防水比較',desc,href,body));
}
const comparisons=[[pairHref,'Air Pro 4i vs Air Pro 4+'],[oldHref,'Air Pro 4 vs Air Pro 4i']];
patch('/earphones/',section('追加の仕様比較モデル',[...models.filter(p=>p.brand==='EarFun').map(p=>[url(p),p.name]),...comparisons]));
patch('/earphones/compare/',section('EarFunのモデル違いを比較',comparisons));
patch('/earphones/under-10000/',section('公式掲載価格1万円以下の追加候補',[[url(i),i.name+'（掲載参考価格7,990円）'],[oldHref,'Air Pro 4と4iの比較']]));
patch('/earphones/under-20000/',section('公式掲載価格2万円以下の追加候補',models.filter(p=>p.price<=20000).map(p=>[url(p),p.name+'（掲載参考価格'+yen(p)+'）'])));
patch('/earphones/products/earfun-air-pro-4/',section('他のAir Pro 4シリーズと比較',comparisons));

const [pro,max]=models.filter(p=>p.brand==='Anker');
const ankerGuide='/earphones/soundcore/';
const proPair='/earphones/compare/soundcore-liberty-5-pro-vs-soundcore-liberty-5-pro-max/';
const officialSeries='https://www.ankerjapan.com/pages/soundcore-liberty-5-pro-series';
const ankerLinks=[[ankerGuide,'Soundcoreイヤホンの比較ガイド'],[proPair,'Liberty 5 ProとPro Maxの違い']];
for(const p of [pro,max]){
  const href=url(p),desc=p.name+'（'+p.modelCode+'）の公称仕様・掲載参考価格・購入前の確認ポイント。実機評価は未実施。';
  const schema='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Product',name:p.name,brand:{'@type':'Brand',name:p.brand},description:desc,url:origin+href},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'トップ',item:origin+'/'},{'@type':'ListItem',position:2,name:'イヤホン比較',item:origin+'/earphones/'},{'@type':'ListItem',position:3,name:p.name,item:origin+href}]}]}).replace(/</g,'\\u003c')+'</script>';
  const rows=[...facts(p),['型番',p.modelCode],['通常モード',p.batteryOff],['重量',p.weight],['ケース・機能',p.feature]];
  const body='<div class="breadcrumbs"><a href="/">トップ</a> › <a href="/earphones/">イヤホン</a> › '+esc(p.name)+'</div><span class="update-pill">2026年12月4日 公式資料確認</span><h1>'+esc(p.name)+'を比較</h1><p class="lead">'+esc(desc)+'</p><div class="product-visual catalog-detail-visual"><span class="catalog-fallback-icon" aria-hidden="true">🎧</span><small>商品画像未取得</small></div><h2>メーカー公表仕様</h2><div class="table-scroll"><table><tbody>'+rows.map(([label,value])=>'<tr><th>'+esc(label)+'</th><td>'+esc(value)+'</td></tr>').join('')+'</tbody></table></div><h2>購入前の確認</h2><p>2026年5月発売。掲載参考価格はメーカーのシリーズ紹介ページの値で、販売価格・在庫は変動します。録音・文字起こし等の機能にはアプリ接続などの条件があります。音質・ノイズキャンセリングの実測評価は行っていません。</p><a class="official" href="'+esc(p.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Anker公式で仕様を確認 ↗</a> · <a href="'+officialSeries+'">シリーズ公式情報</a>'+section('関連比較',ankerLinks)+'<div class="cta"><h2>仕様を比較</h2><a href="/?compare='+encodeURIComponent(p.id+',soundcore-liberty-5')+'">Liberty 5との比較表を開く →</a></div><p class="note">参考価格・メーカー公称値です。実売価格や実機性能を保証しません。</p>';
  write(href,page(p.name+'の仕様・価格を比較｜みんなの比較表',desc,href,body,schema));
}
const pairRows=[['掲載参考価格',yen(pro),yen(max)],['ANCオン（本体）',pro.batteryText,max.batteryText],['通常モード',pro.batteryOff,max.batteryOff],['防塵・防水',pro.waterRating,max.waterRating],['Bluetooth',pro.bluetooth,max.bluetooth],['ケース込み重量',pro.weight,max.weight],['機能・充電方式',pro.feature,max.feature]];
write(proPair,page('Soundcore Liberty 5 ProとPro Maxの違い｜仕様・価格比較','Liberty 5 ProとPro Maxを参考価格、ケース機能、重量、電池持ちで比較。',proPair,'<div class="breadcrumbs"><a href="/">トップ</a> › <a href="/earphones/compare/">直接比較</a></div><h1>Soundcore Liberty 5 ProとPro Maxの違い</h1><p class="lead">同シリーズの2機種をメーカー公称値で比較。参考価格の差は10,000円です。</p><div class="table-scroll"><table><thead><tr><th>比較項目</th><th>'+esc(pro.name)+'</th><th>'+esc(max.name)+'</th></tr></thead><tbody>'+pairRows.map(r=>'<tr><th>'+esc(r[0])+'</th><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td></tr>').join('')+'</tbody></table></div><h2>選ぶときの確認点</h2><p>Pro Maxはケースによる対面会議の録音機能やマグネット対応充電が主な確認点です。録音する際は相手の同意や所属先のルールを確認してください。文字起こしにはネット接続が必要です。両モデルのANCオン公称時間は同じですが、実測の音質・遮音性は未確認です。</p><div class="related">'+[pro,max].map(p=>'<a href="'+url(p)+'">'+esc(p.name)+' 詳細</a><a href="'+p.sourceUrl+'">メーカー公式情報</a>').join('')+'</div><p><a href="'+officialSeries+'">シリーズ公式資料（2026年12月4日確認）</a></p><p class="note">実売価格・在庫は販売店で確認してください。</p>'));
const brandGuideLinks=[['/earphones/products/soundcore-liberty-5/','Liberty 5：通常モデル'],[url(pro),'Liberty 5 Pro'],[url(max),'Liberty 5 Pro Max'],['/earphones/products/soundcore-p31i/','P31i：価格重視の候補'],['/earphones/products/soundcore-p42i/','P42i：価格重視の候補'],['/earphones/products/soundcore-sport-x20/','Sport X20：スポーツ向け'],proPair?[proPair,'ProとPro Maxを比較']:null].filter(Boolean);
write(ankerGuide,page('Anker Soundcoreイヤホン比較｜Liberty・P・スポーツ系の選び方','掲載済みSoundcore製品をシリーズ、価格帯、利用目的から探せるメーカー別ガイド。',ankerGuide,'<div class="breadcrumbs"><a href="/">トップ</a> › <a href="/earphones/">イヤホン</a></div><h1>Anker Soundcoreイヤホン比較ガイド</h1><p class="lead">Libertyシリーズ、Pシリーズ、スポーツ向けの掲載製品から用途に応じて候補を探すためのガイドです。販売状況や実測性能は各製品の公式情報と実機で確認してください。</p><h2>Libertyシリーズの違い</h2><p>Liberty 5 ProとPro MaxはBluetooth 6.1、ANCオン最大6.5時間の公称値を掲載。ケース機能と参考価格の違いを比較してください。</p><h2>予算・用途で絞り込む</h2><p>価格重視はPシリーズと1万円以下の既存ガイド、運動時は装着形状・耐汗規格を比較します。価格や音質だけで順位を断定しません。</p>'+section('掲載商品と直接比較',brandGuideLinks)+section('用途別の選び方',[['/earphones/under-10000/','1万円以下'],['/earphones/sports/','スポーツ向け'],['/earphones/noise-cancelling/','ノイズキャンセリング重視']])+'<p><a href="'+officialSeries+'">メーカー公式のシリーズ情報</a></p><p class="note">掲載済み商品の一部を紹介しています。市場の全製品・販売順位を示すものではありません。</p>'));
function addAnkerLinks(href,links){
  const file=path.join(dest,href.slice(1),'index.html');let html=fs.readFileSync(file,'utf8');
  if(html.includes('data-anker-additions="1"'))return;
  if(!html.includes('</main>'))throw Error('Missing main '+href);
  html=html.replace('</main>',section('Soundcoreの関連比較',links).replace('data-verified-additions','data-anker-additions')+'</main>');
  fs.writeFileSync(file,html);
}
for(const href of ['/earphones/','/earphones/compare/','/earphones/products/soundcore-liberty-5/','/earphones/noise-cancelling/'])addAnkerLinks(href,ankerLinks);
// Preserve existing guide URLs; add the verified manufacturer guide to the guide sitemap.
const sitemap=path.join(dest,'sitemap-guides.xml');let xml=fs.readFileSync(sitemap,'utf8');if(!xml.includes('<loc>'+origin+ankerGuide+'</loc>')){if(!xml.includes('</urlset>'))throw Error('Invalid guide sitemap');fs.writeFileSync(sitemap,xml.replace('</urlset>','  <url><loc>'+origin+ankerGuide+'</loc></url>\n</urlset>'))}
console.log('Added '+models.length+' specification-only earphones, 3 direct comparisons, and Soundcore brand guide.');

