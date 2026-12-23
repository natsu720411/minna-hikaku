import fs from 'node:fs';
import path from 'node:path';
import {earphones} from '../src/data/earphones.js';
import {specOnlyEarphones} from '../src/data/earphone-spec-additions.js';
const root=path.resolve(process.argv.find(x=>x.startsWith('--target='))?.slice(9)||'public'),origin='https://minna-hikaku.vercel.app';
const all=[...earphones,...specOnlyEarphones];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const file=u=>path.join(root,u.slice(1),'index.html');
const link=(u,label)=>'<a href="'+esc(u)+'">'+esc(label)+'</a>';
const group=links=>'<div class="related">'+links.map(x=>link(...x)).join('')+'</div>';
const check=u=>{if(!fs.existsSync(file(u)))throw Error('Guide target missing: '+u)};
const urls=[];
function write(u,title,description,body){
  if(fs.existsSync(file(u)))throw Error('Refusing to overwrite existing guide: '+u);
  const html='<!doctype html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'｜みんなの比較表</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+origin+u+'"><link rel="stylesheet" href="/guides.css"><link rel="stylesheet" href="/site-ui.css"><link rel="icon" href="/favicon.svg" type="image/svg+xml"></head><body><header class="guide-header"><div class="guide-header-inner"><a class="guide-logo" href="/">みんなの比較表</a><nav class="guide-nav"><a href="/earphones/">イヤホン</a><a href="/compare/">全カテゴリ比較</a></nav></div></header><main class="guide-main"><div class="breadcrumbs"><a href="/">トップ</a> › <a href="/compare/">全カテゴリ比較</a></div><h1>'+esc(title)+'</h1><p class="lead">'+esc(description)+'</p>'+body+'<p class="note">掲載済みの参考値を利用しています。最新の仕様・価格・販売状況は購入前にメーカー・販売店で確認してください。実機による性能評価はしていません。</p></main><footer class="guide-footer"><div class="guide-footer-inner"><a href="/">みんなの比較表</a> ｜ <a href="/methodology/">比較方法</a></div></footer></body></html>';
  fs.mkdirSync(path.dirname(file(u)),{recursive:true});fs.writeFileSync(file(u),html);urls.push(u);
}
function specs(rows){
  if(rows.length<2)throw Error('Insufficient existing products');
  return '<div class="table-scroll"><table><thead><tr><th>掲載モデル</th><th>掲載参考価格</th><th>公称再生時間</th><th>防水・防塵</th></tr></thead><tbody>'+rows.map(p=>{
    const u='/earphones/products/'+p.id+'/';check(u);
    return '<tr><th>'+link(u,p.name)+'</th><td>'+esc(Number.isFinite(p.price)?p.price.toLocaleString('ja-JP')+'円':'未確認')+'</td><td>'+esc(p.batteryText||'未確認')+'</td><td>'+esc(p.waterRating||'未確認')+'</td></tr>';
  }).join('')+'</tbody></table></div><p>再生条件（ANC・コーデック等）が異なる値を単純な性能順位として扱わないでください。</p>';
}
const guides=[
 {u:'/earphones/sony/',brand:'Sony',title:'ソニーのワイヤレスイヤホン比較',desc:'掲載済みSonyイヤホンを参考価格、再生条件、防水等級で見比べるメーカー別ガイド。',body:'<h2>シリーズと装着方法を確認</h2><p>通勤・集中作業で使う場合は遮音と外音取り込み、周囲の音を聞きたい場合は装着形状を確認します。装着感には個人差があります。音質の優劣を価格だけで判断しないようにしましょう。</p>',official:'https://www.sony.jp/headphone/special/wireless_compare/'},
 {u:'/earphones/earfun/',brand:'EarFun',title:'EarFun Air Proシリーズ比較',desc:'掲載済みのAir Pro 4・4+・4iを参考価格と公称仕様から比較するガイド。',body:'<h2>4・4+・4iの型番を確認</h2><p>末尾の違いは別のモデルです。利用端末のコーデック対応、再生時間の測定条件と防水規格を比較してから選びます。</p>'+group([['/earphones/compare/earfun-air-pro-4-vs-earfun-air-pro-4-plus/','4と4+の比較'],['/earphones/compare/earfun-air-pro-4-vs-earfun-air-pro-4i/','4と4iの比較'],['/earphones/compare/earfun-air-pro-4i-vs-earfun-air-pro-4-plus/','4iと4+の比較']]),official:'https://www.myearfun.com/jp/'}
];
for(const g of guides){write(g.u,g.title,g.desc,g.body+'<h2>掲載モデルの仕様一覧</h2>'+specs(all.filter(p=>p.brand===g.brand))+'<h2>さらに確認する</h2>'+group([['/earphones/','全イヤホン比較'],['/earphones/under-20000/','2万円以下の候補'],[g.official,'メーカー公式情報']]))}
write('/earphones/remote-work/','在宅勤務・オンライン会議用イヤホンの選び方','オンライン会議に使うイヤホンを、通話、複数端末、装着感、電池持ちの確認項目から選ぶガイド。','<h2>会議前に確認する4項目</h2><ol><li>マイクと通話用ノイズ低減：聞く側のANCとは別の機能なので仕様欄で確認します。</li><li>複数端末：PCとスマートフォンを併用する場合は接続切替やマルチポイントの制約を確認します。</li><li>装着感：長時間使用するため、耳の形や圧迫感も重視します。</li><li>連続使用：音楽再生時間と通話時間は条件が異なります。会議の途中で充電が必要か確認します。</li></ol><h2>掲載済み製品の比較へ</h2><p>下のモデルは比較候補への入口であり、マイク性能・オンライン会議適性を実測して順位付けしたものではありません。</p>'+specs(all.filter(p=>['soundcore-liberty-5','soundcore-liberty-5-pro','linkbuds-fit','earfun-air-pro-4'].includes(p.id)))+group([['/earphones/sony/','Sony掲載モデル'],['/earphones/soundcore/','Soundcore掲載モデル'],['/earphones/glossary/','イヤホンの用語解説']]));
write('/earphones/glossary/','ワイヤレスイヤホン用語集｜ANC・LDAC・IP規格','イヤホン比較で頻出するANC、外音取り込み、コーデック、マルチポイント、防水規格の見方。','<h2 id="anc">ANC（アクティブノイズキャンセリング）</h2><p>周囲の騒音を低減する機能です。効果は装着状態や騒音の種類などで変わり、通話時のマイクのノイズ低減とは区別して確認します。</p><h2 id="ambient">外音取り込み</h2><p>周囲の音を聞きやすくする機能です。安全な交通行動を保証する機能ではありません。</p><h2 id="codec">LDAC・AACなどのコーデック</h2><p>Bluetooth音声の伝送形式です。イヤホンだけでなく再生機器も対応する必要があります。設定や接続環境で利用条件が異なります。</p><h2 id="multipoint">マルチポイント</h2><p>複数の機器との接続を扱う機能です。接続台数、同時再生や機能の併用条件はモデルごとに確認してください。</p><h2 id="ip">IPX4・IPX5・IP55</h2><p>IPコードの最初の数字は固形物への保護、次の数字は水への保護を示します。Xはその等級が示されていないことを意味します。IPX5とIP55は水に対する数字は同じですが、IP55には固形物への等級も表示されています。ケースにも適用されるとは限りません。水没や入浴使用が可能とは限らないため、取扱説明書の条件を守ってください。</p><h2>参照したメーカー資料</h2>'+group([['https://www.sony.jp/headphone/special/wireless_compare/','ソニー 機能比較表'],['https://www.ankerjapan.com/pages/point-tws','Anker 完全ワイヤレスイヤホンの選び方'],['https://www.ankerjapan.com/blogs/magazine/waterproof_dustproof','Anker 防塵・防水規格の説明'],['/earphones/','掲載モデル比較']]));
write('/first-apartment/','一人暮らし・新生活の家電選びチェックリスト','初めて一人暮らしを始めるときに、家電の予算、置き場所、利用頻度を確認して比較するガイド。','<h2>最初に予算と設置場所を確認</h2><p>必要なものから順に予算を配分し、設置場所の幅・奥行き・高さ、扉の開く向き、コンセントの位置、メーカー指定の放熱スペースを測ります。すべての家電を一度に買う必要はありません。</p><h2>冷蔵庫・洗濯機・エアコン・テレビの選び方</h2><p>冷蔵庫は冷凍室の使い方と搬入経路、洗濯機は洗濯量・乾燥容量と防水パンを確認します。エアコンは部屋の断熱性や電源・設置条件、テレビは視聴距離と設置台の幅を確かめてから候補を選びましょう。</p>'+group([['/refrigerators/','冷蔵庫の容量・幅を比較'],['/washing-machines/','洗濯機の容量・設置寸法を比較'],['/air-conditioners/','エアコンの畳数を比較'],['/televisions/','テレビの画面サイズを比較']])+'<h2>食事の準備に使う家電</h2><p>炊飯器は炊く量や内釜のお手入れ、電子レンジは庫内サイズと使う容器、電気ケトルは必要な容量と取り扱い方法を確認しましょう。</p>'+group([['/rice-cookers/','炊飯器比較'],['/microwaves/','電子レンジ比較'],['/electric-kettles/','電気ケトル比較']])+'<h2>掃除・室内環境の家電</h2><p>掃除機は収納場所や床材、空気清浄機は設置面積と交換部品、除湿機は排水や運転音を確認します。部屋の条件や使う時間帯から選びましょう。</p>'+group([['/cordless-vacuums/','コードレス掃除機比較'],['/robot-vacuums/','ロボット掃除機比較'],['/air-purifiers/','空気清浄機比較'],['/dehumidifiers/','除湿機比較']])+'<h2>購入前にチェック</h2><ul><li>必要な機能と不要な機能を分ける</li><li>本体価格に加えて送料、設置費、消耗品を確認する</li><li>賃貸住宅のルールや電源・設置条件を確認する</li></ul><p>用途ごとの一般的な確認項目であり、個々の製品の適合や最安値を保証しません。</p>');
// Use existing manufacturer-published reference prices, never infer current sale prices.
const under30=all.filter(p=>Number.isFinite(p.price)&&p.price>20000&&p.price<=30000).sort((a,b)=>a.price-b.price);
write('/earphones/20000-to-30000/','2万円超〜3万円以下のワイヤレスイヤホン比較','掲載参考価格が2万円を超え3万円以下のイヤホンを、価格・公称再生時間・防水規格で比較。1万円以下・2万円以下とは価格帯を分けて探せます。','<h2>この価格帯で比較すること</h2><p>必要な装着形状、対応コーデック、ノイズキャンセリング、通話機能を先に確認します。価格が高いほど自分の用途に合うとは限りません。価格は掲載時点の参考値です。</p><h2>2万円超〜3万円以下の掲載モデル</h2>'+specs(under30)+'<h2>予算を変更する</h2>'+group([['/earphones/under-10000/','1万円以下'],['/earphones/under-20000/','2万円以下'],['/?budget=30000&finder=1#quiz','3万円以下の全候補を条件比較'],['/earphones/glossary/','仕様の用語集']])+'<p>3万円以下の全候補は条件比較から選べます。このページの表は2万円超の価格帯に限定しています。</p>');
const earLinks=[[guides[0].u,'ソニーの比較'],[guides[1].u,'EarFunの比較'],['/earphones/remote-work/','在宅勤務・オンライン会議'],['/earphones/glossary/','イヤホン用語集'],['/earphones/20000-to-30000/','2万円超〜3万円以下']];
function patch(u,links){
  check(u);const f=file(u),html=fs.readFileSync(f,'utf8');if(!html.includes('</main>'))throw Error('Missing guide main '+u);
  const marker=/<section class="discovery-block" data-editorial-guides="1"><h2>メーカー別・目的別の選び方<\/h2><div class="related">([\s\S]*?)<\/div><\/section>/;
  const existing=html.match(marker);
  if(existing){const add=links.filter(([href])=>!existing[1].includes('href="'+esc(href)+'"')).map(x=>link(...x)).join('');fs.writeFileSync(f,html.replace(marker,m=>m.replace('</div></section>',add+'</div></section>')))}
  else fs.writeFileSync(f,html.replace('</main>','<section class="discovery-block" data-editorial-guides="1"><h2>メーカー別・目的別の選び方</h2>'+group(links)+'</section></main>'));
}
for(const u of ['/earphones/','/earphones/noise-cancelling/','/earphones/soundcore/'])patch(u,earLinks);
patch('/earphones/under-20000/',[['/earphones/20000-to-30000/','2万円超〜3万円以下の候補']]);
patch('/rice-cookers/',[['/first-apartment/','一人暮らし・新生活の家電選び']]);
patch('/microwaves/',[['/first-apartment/','一人暮らし・新生活の家電選び']]);

const appliances=JSON.parse(fs.readFileSync(path.resolve('scripts/large-appliance-models-2026.json'),'utf8'));
const productHref=(key,p)=>'/'+key+'/products/'+p.brand.toLowerCase()+'-'+p.model.toLowerCase()+'/';
const fitData=Object.fromEntries(['refrigerators','washing-machines'].map(key=>[key,appliances[key].map(p=>({name:p.brand+' '+p.model,id:p.brand.toLowerCase()+'-'+p.model.toLowerCase(),url:productHref(key,p),facts:p.facts}))]));
for(const rows of Object.values(fitData))for(const p of rows)check(p.url);
const toolsCSS='<link rel="stylesheet" href="/buying-tools.css">';
const fitForm='<form id="fit-form" class="bt-form"><label>商品カテゴリ<select id="fit-category"><option value="refrigerators">冷蔵庫</option><option value="washing-machines">洗濯機</option></select></label><label>入力単位<select id="fit-unit"><option value="mm">mm（ミリ）</option><option value="cm">cm（センチ）</option></select></label><p id="fit-example">入力例：幅650・奥行700・高さ1850 mm</p><div class="bt-fields">'+['幅','奥行','高さ'].map((label,i)=>'<label>'+label+'<input id="fit-'+['width','depth','height'][i]+'" type="number" min="1" max="10000" step="1" required placeholder="設置場所の寸法"></label>').join('')+'</div><fieldset><legend>確保したい余裕の合計（任意・選択した単位）</legend><p>メーカー指定の放熱・配管などの必要寸法を確認し、各方向の余裕の合計を入力してください。0は追加余裕を考慮しない計算です。</p><div class="bt-fields">'+['幅','奥行','高さ'].map((label,i)=>'<label>'+label+'の余裕<input id="fit-margin-'+['width','depth','height'][i]+'" type="number" min="0" max="10000" step="1" value="0" required></label>').join('')+'</div></fieldset><button type="submit">寸法内の候補を探す</button><button type="reset" class="bt-secondary">入力をクリア</button></form><p id="fit-message" role="status" aria-live="polite"></p><div id="fit-results"></div><button type="button" id="fit-compare" hidden disabled>選択した候補を比較（最大3件）</button>';
write('/appliance-size-check/','冷蔵庫・洗濯機の設置サイズ診断','設置場所の幅・奥行・高さと任意の余裕を入力し、掲載済み57製品の寸法を比較します。設置可能の保証ではありません。',toolsCSS+'<p class="bt-warning">この診断は掲載寸法の大小だけを計算します。搬入経路、放熱、ドア開閉、蛇口、防水パン、配管、メーカー指定の据付寸法を必ず確認してください。洗濯機の掲載寸法はホースを含む表記です。</p>'+fitForm+'<h2>測る前に確認</h2><p>床面だけでなく上部の障害物や狭い箇所も測りましょう。余裕は全方向の合計で入力します。寸法内でも設置できない場合があります。</p>'+group([['/refrigerators/','冷蔵庫比較'],['/washing-machines/','洗濯機比較']])+'<script id="fit-data" type="application/json">'+JSON.stringify(fitData).replace(/</g,'\\u003c')+'</script><script src="/buying-tools.js" defer></script>');
const fields=(items)=>'<div class="bt-fields">'+items.map(([id,label,unit,min,max,step])=>'<label>'+label+'（'+unit+'）<input name="'+id+'" type="number" required min="'+min+'" max="'+max+'" step="'+step+'" inputmode="decimal"></label>').join('')+'</div>';
const calc=(key,title,desc,items)=>'<section class="bt-card"><h2>'+title+'</h2><p>'+desc+'</p><form class="bt-form" data-calculator="'+key+'">'+fields(items)+'<button type="submit">計算する</button><output aria-live="polite"></output></form></section>';
write('/buying-calculators/','家電購入前の計算ツール｜電気代・充電回数・予算・テレビ画面寸法','自分で入力した数値から購入前の費用や寸法を計算する無料ツール。個々の製品の消費電力や価格を推定しません。',toolsCSS+
calc('electric','電気代シミュレーション','平均消費電力を入力。定格・最大消費電力を使うと実際の使用量と異なる場合があります。基本料金等は含みません。',[['watts','平均消費電力','W',0,100000,'any'],['hours','1日の使用時間','時間',0,24,'any'],['days','使用日数','日',0,366,1],['rate','電力量単価','円/kWh',0,1000,'any']])+
calc('battery','モバイルバッテリーの充電回数（目安）','同じ電圧と仮定せず、電力量Whで計算します。バッテリーと端末の公称電力量および変換効率を入力。実際の充電回数は使用状況で変動します。',[['battery','バッテリー電力量','Wh',0.01,10000,'any'],['device','端末の電力量','Wh',0.01,10000,'any'],['efficiency','想定変換効率','%',1,100,'any']])+
calc('budget','新生活の家電予算計算','冷蔵庫・洗濯機などの購入予定額と設置費を自分で入力してください。現在の販売価格は自動取得しません。',[['budget','総予算','円',0,100000000,1],['fridge','冷蔵庫','円',0,100000000,1],['washer','洗濯機','円',0,100000000,1],['other','その他の家電','円',0,100000000,1],['fees','送料・設置費など','円',0,100000000,1]])+
calc('tv','テレビ画面の横幅・高さ','16:9画面の対角サイズから表示部分の理論寸法を計算します。外枠・スタンドを含む本体寸法ではありません。',[['size','対角サイズ','インチ',1,300,'any'],['distance','視聴距離','cm',1,3000,'any']])+
'<h2>製品を比較する</h2>'+group([['/mobile-batteries/','モバイルバッテリー'],['/chargers/','USB充電器'],['/televisions/','テレビ'],['/first-apartment/','新生活ガイド'],['/appliance-size-check/','家電の寸法診断']])+'<script src="/buying-tools.js" defer></script>');
const targeted=[
 ['refrigerators','capacity-under-300','300L以下の冷蔵庫比較','capacity',p=>p<=300,'定格内容積だけでなく冷凍室の内訳、扉の開き方、設置スペースを確認しましょう。'],
 ['refrigerators','capacity-301-499','301〜499Lの冷蔵庫比較','capacity',p=>p>300&&p<500,'冷凍・冷蔵の使い方と搬入経路を確認。容量が同じでも幅や奥行は異なります。'],
 ['refrigerators','capacity-500-plus','500L以上の冷蔵庫比較','capacity',p=>p>=500,'大容量モデルは特に搬入経路・放熱スペース・ドア開閉を確認してください。'],
 ...[6,8,10].map(n=>['air-conditioners','room-'+n,n+'畳用エアコン比較','room',p=>p===n,'冷房時のおもな適用畳数で分類。暖房能力、断熱、電源、室外機、工事条件を確認してください。']),
 ...[43,55,65].map(n=>['televisions','size-'+n,n+'V型テレビ比較','size',p=>p===n,'画面サイズは対角線の寸法です。外枠・スタンド、設置台、接続端子、視聴距離を確認してください。'])
];
const guideLinks={};
for(const [key,slug,title,field,filter,advice] of targeted){
 const rows=appliances[key].filter(p=>filter(p.facts[field]));
 if(rows.length<2)continue;
 const labels=key==='refrigerators'?[['容量（L）','capacity'],['幅（mm）','width'],['奥行（mm）','depth'],['高さ（mm）','height']]:key==='televisions'?[['画面（V型）','size'],['パネル','panel'],['解像度','resolution']]:[['冷房目安畳数','room'],['シリーズ','series']];
 const u='/'+key+'/'+slug+'/';
 for(const p of rows)check(productHref(key,p));
 const table='<div class="table-scroll"><table><thead><tr><th>掲載モデル</th>'+labels.map(([l])=>'<th>'+esc(l)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr><th>'+link(productHref(key,p),p.brand+' '+p.model)+'</th>'+labels.map(([,k])=>'<td>'+esc(p.facts[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 write(u,title,title+'。掲載済み'+rows.length+'製品の公表仕様と購入前の確認点を整理しました。','<h2>購入前の確認</h2><p>'+esc(advice)+'</p><h2>該当する掲載モデル（'+rows.length+'製品）</h2>'+table+'<h2>条件を変えて比較</h2>'+group([['/'+key+'/','全モデルの比較'],[key==='refrigerators'?'/appliance-size-check/':'/buying-calculators/',key==='refrigerators'?'設置サイズ診断':'購入前の計算ツール']]));
 (guideLinks[key]??=[]).push([u,title]);
}
for(const key of ['refrigerators','washing-machines','televisions','air-conditioners'])patch('/'+key+'/',[...(guideLinks[key]||[]),[key==='refrigerators'||key==='washing-machines'?'/appliance-size-check/':'/buying-calculators/',key==='refrigerators'||key==='washing-machines'?'設置サイズ診断':'購入前の計算ツール']]);
patch('/first-apartment/',[['/appliance-size-check/','冷蔵庫・洗濯機の設置サイズ診断'],['/buying-calculators/','家電予算・電気代計算']]);
patch('/mobile-batteries/',[['/buying-calculators/','充電回数の計算']]);
patch('/chargers/',[['/buying-calculators/','購入前の計算ツール']]);


// Build brand guides from the existing published specs, without new product claims.
for(const [key,brand,slug,label,fields] of [
 ['refrigerators','Panasonic','panasonic','パナソニック',[['容量（L）','capacity'],['幅（mm）','width'],['奥行（mm）','depth'],['高さ（mm）','height']]],
 ['refrigerators','SHARP','sharp','シャープ',[['容量（L）','capacity'],['幅（mm）','width'],['奥行（mm）','depth'],['高さ（mm）','height']]],
 ['televisions','Panasonic','panasonic','パナソニック',[['画面（V型）','size'],['パネル','panel'],['解像度','resolution']]],
 ['televisions','Sony','sony','ソニー',[['画面（V型）','size'],['パネル','panel'],['解像度','resolution']]]
]){
 const rows=appliances[key].filter(p=>p.brand===brand),category=key==='refrigerators'?'冷蔵庫':'テレビ',u='/'+key+'/'+slug+'/';
 if(rows.length<2)throw Error('Insufficient existing brand models '+u);
 for(const p of rows)check(productHref(key,p));
 const tab='<div class="table-scroll"><table><thead><tr><th>掲載モデル</th>'+fields.map(([l])=>'<th>'+esc(l)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr><th>'+link(productHref(key,p),p.model)+'</th>'+fields.map(([,k])=>'<td>'+esc(p.facts[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const advice=key==='refrigerators'?'容量・本体寸法・扉と搬入経路を確認してください。放熱スペースは別途必要です。':'画面の対角サイズと設置台の寸法、スタンドの幅、接続端子を確認してください。';
 write(u,label+'の'+category+'比較',label+'の'+category+'、掲載済み'+rows.length+'モデルのメーカー公表仕様を比較します。','<h2>選ぶ際の確認ポイント</h2><p>'+advice+'</p><h2>掲載モデル一覧</h2>'+tab+'<h2>ほかの候補も比較</h2>'+group([['/'+key+'/',category+'全モデル'],[key==='refrigerators'?'/appliance-size-check/':'/buying-calculators/','購入前の計算ツール']]));
 patch('/'+key+'/',[[u,label+'の'+category+'比較']]);
}
// Output shortlist on the existing charger category; data is already in COMPARISON_CONFIG.
const chargerFile=file('/chargers/');let chargerHtml=fs.readFileSync(chargerFile,'utf8');
if(!chargerHtml.includes('id="charger-fit-form"')){
 const section='<section class="summary-box" id="charger-fit"><h2>USB充電器の出力・端子チェック</h2><p>端末のメーカーが示す必要出力と接続端子を入力し、掲載済みの充電器から最大出力・端子の候補を探します。合計出力だけでは1ポート当たりの供給電力やUSB PD・PPS対応を保証できません。</p><form class="bt-form" id="charger-fit-form"><label>端末の必要出力（W）<input name="watts" type="number" min="1" max="300" step="any" required></label><label>充電器側の端子<select name="port"><option value="USB-C">USB-C</option><option value="USB-A">USB-A</option></select></label><button type="submit">候補を探す</button><output aria-live="polite"></output></form><div id="charger-fit-results"></div><p>複数台充電時の出力配分、電圧・電流、充電規格、ケーブルの定格を各メーカーの公式仕様で必ず確認してください。</p></section>';
 if(!chargerHtml.includes('</main>')||!chargerHtml.includes('</head>'))throw Error('Missing charger HTML anchor');
 chargerHtml=chargerHtml.replace('</main>',section+'</main>').replace('</head>','<link rel="stylesheet" href="/buying-tools.css"></head>').replace('</body>','<script src="/buying-tools.js" defer></script></body>');
 fs.writeFileSync(chargerFile,chargerHtml);
}
patch('/buying-calculators/',[['/chargers/#charger-fit','充電器の必要出力・端子チェック']]);

const generations='/dehumidifiers/cv-u71-vs-cv-t71/';
write(generations,'シャープ CV-U71とCV-T71の違い｜新旧モデルの除湿量・乾燥時間・電気代','CV-U71とCV-T71は、定格除湿能力、衣類2kgの乾燥時間、1回の電気代の公表値が同じです。買い替え前に確認したい条件を整理しました。',
'<h2>どちらを選ぶ？</h2><p>乾燥時間の短縮を目的にCV-T71からCV-U71へ買い替える場合、下記の試験値には差がありません。新規購入では送料込み価格と保証期間、旧型の在庫状態を確認しましょう。その他の仕様や付属品まで同一とは限りません。</p><div class="table-scroll"><table><thead><tr><th>比較項目</th><th>CV-U71</th><th>CV-T71</th></tr></thead><tbody><tr><th>定格除湿能力（50/60Hz）</th><td>6.3 / 7.1L/日</td><td>6.3 / 7.1L/日</td></tr><tr><th>衣類乾燥</th><td>約167分</td><td>約167分</td></tr><tr><th>1回の電気代</th><td>約17円</td><td>約17円</td></tr></tbody></table></div><p>定格値は27℃・湿度60%。乾燥は衣類2kg、60Hz、20℃・湿度70%での公表値です。週3回を4週間なら約204円。冬場や厚手の衣類では変わります。</p><h2>型番を確認する</h2><p>本体ラベルの「U」「T」を確認してから取扱説明書や消耗品を探してください。商品画像は楽天から取得できた場合に表示します。画像リンクには広告を含みます。</p>'+
['u','t'].map(k=>'<div class="related" data-model-photo="SHARP CV-'+k.toUpperCase()+'71">'+link('/dehumidifiers/products/cv-'+k+'71/','CV-'+k.toUpperCase()+'71の詳細')+link('https://jp.sharp/joshitsu/products/cv-'+k+'71/spec/','シャープ公式仕様')+'</div>').join('')+
group([['/dehumidifiers/','除湿機20製品の比較'],['/dehumidifiers/winter/','冬の部屋干し'],['/dehumidifiers/laundry/','機種別の電気代']]));
const generationFile=file(generations);
fs.writeFileSync(generationFile,fs.readFileSync(generationFile,'utf8').replace('</body>','<script src="/market-links.js" defer></script></body>'));
const sm=path.join(root,'sitemap-guides.xml');let xml=fs.readFileSync(sm,'utf8');if(!xml.includes('</urlset>'))throw Error('Guide sitemap invalid');
for(const u of urls){if(xml.includes('<loc>'+origin+u+'</loc>'))throw Error('Duplicate guide sitemap URL '+u);xml=xml.replace('</urlset>','  <url><loc>'+origin+u+'</loc></url>\n</urlset>')}
fs.writeFileSync(sm,xml);console.log('Added '+urls.length+' distinct editorial guides using existing catalogue facts.');
