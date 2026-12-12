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
  fs.writeFileSync(f,html.replace('</main>','<section class="discovery-block" data-editorial-guides="1"><h2>メーカー別・目的別の選び方</h2>'+group(links)+'</section></main>'));
}
for(const u of ['/earphones/','/earphones/noise-cancelling/','/earphones/soundcore/'])patch(u,earLinks);
patch('/earphones/under-20000/',[['/earphones/20000-to-30000/','2万円超〜3万円以下の候補']]);
patch('/rice-cookers/',[['/first-apartment/','一人暮らし・新生活の家電選び']]);
patch('/microwaves/',[['/first-apartment/','一人暮らし・新生活の家電選び']]);
const sm=path.join(root,'sitemap-guides.xml');let xml=fs.readFileSync(sm,'utf8');if(!xml.includes('</urlset>'))throw Error('Guide sitemap invalid');
for(const u of urls){if(xml.includes('<loc>'+origin+u+'</loc>'))throw Error('Duplicate guide sitemap URL '+u);xml=xml.replace('</urlset>','  <url><loc>'+origin+u+'</loc></url>\n</urlset>')}
fs.writeFileSync(sm,xml);console.log('Added '+urls.length+' distinct editorial guides using existing catalogue facts.');
