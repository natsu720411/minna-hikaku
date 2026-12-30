import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv.find(x=>x.startsWith('--target='))?.slice(9)||'public');
const file=u=>path.join(root,u.slice(1),'index.html');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const guide='/dehumidifiers/cv-u71-vs-cv-t71/';
const entries=[
['/rice-cookers/compare/','炊飯器12組の型番比較｜象印・タイガー・パナソニック','型番から比較表を探す','品番の末尾まで確認してからページ内検索を使うと、同じシリーズの容量違いを見分けやすくなります。たとえばNX-AB10はJRT-A100とSR-V10BBの両方と比べられます。'],
['/hair-dryers/','ドライヤー20製品比較｜速乾・軽量・2万円以下で選ぶ','毎日使う場所で候補を絞る','腕への負担が気になるならコードを含む重量かを確認。家族で共用するなら温度と風量を別々に調整できるか、収納場所に収まるかも比較しましょう。',[['/hair-dryers/under-20000/','2万円以下'],['/hair-dryers/lightweight/','軽量モデル']]],
['/earphones/compare/soundcore-liberty-5-vs-earfun-air-pro-4/','Liberty 5とEarFun Air Pro 4の違い｜ANC再生時間・防塵・価格','参考価格の差は5,000円。何が変わる？','掲載参考値でLiberty 5は14,990円、Air Pro 4は9,990円。ANC時の公称再生時間の差は30分です。防塵等級の表示を重視するならIP55のLiberty 5、aptX対応を重視するなら端末の対応も確認してAir Pro 4を検討できます。実売価格と再生条件は販売先・メーカーで確認してください。'],
['/tablets/student/','大学生向けタブレットの選び方｜授業用ノート・PDF・予算','予算5万円なら本体にいくら使える？','仮にペン8,000円、ケース3,000円を見込むと本体の上限は39,000円。さらにキーボード6,000円を加えると33,000円です。金額は計算例です。大学指定のソフトと試験環境への対応も購入前に確認しましょう。',[['/tablets/drawing/','ペン入力で選ぶ'],['/tablets/lightweight/','通学用の軽さで選ぶ']]],
['/smartwatches/battery/','スマートウォッチの電池持ち比較｜GPS・常時表示・充電頻度','旅行や運動の予定から必要な時間を決める','金曜夜に充電して日曜夜に帰るなら約48時間。途中でGPSを使う場合は通常モードの公称日数だけで判断せず、GPSの連続時間と充電できるタイミングを確認します。',[['/smartwatches/sports/','運動向けの選び方']]],
['/earphones/under-20000/','2万円以下のワイヤレスイヤホン比較｜1万円以下と1万円台の選び方','2万円前後で迷ったら、送料込みの上限から選ぶ','参考価格1万円以下から探す場合はAir Pro 4、1万円台まで広げる場合はLiberty 5も比較候補です。予算が2万円なら、例えば送料が600円の場合は本体19,400円までが目安です。ノイキャン使用時の再生時間も比べましょう。',[['/earphones/compare/soundcore-liberty-5-vs-earfun-air-pro-4/','2機種の違いを見る'],['/earphones/20000-to-30000/','2万円超〜3万円以下']]],
['/dehumidifiers/laundry/',null,'月20回の部屋干しにかかる電気代','公表の1回分を20倍すると、CV-T190は約240円、CV-T71は約340円、CV-T60は約560円。各機種の指定モード・20℃の試験値で、最大差は月約320円です。乾燥時間や室温も合わせて選んでください。',[['/buying-calculators/','自分の使用条件で電気代を計算'],[guide,'CV-U71とCV-T71の比較']]],
['/compare/',null,'部屋干しの費用と機種を比べる','室温や洗濯回数から除湿機の候補を選べます。',[['/dehumidifiers/','衣類乾燥除湿機20製品'],['/dehumidifiers/laundry/','月20回の電気代'],[guide,'新旧モデルの違い']]],
...['/dehumidifiers/','/dehumidifiers/products/cv-t71/','/dehumidifiers/products/cv-u71/'].map(u=>[u,null,'シャープの新旧型番を確認','CV-U71とCV-T71の定格除湿量と衣類乾燥時間を同じ条件で確認できます。',[[guide,'CV-U71とCV-T71の比較表']]])
];
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'product-catalog.json'),'utf8'));
for(const [url,title,label,copy,links=[]] of entries){
 let html=fs.readFileSync(file(url),'utf8');
 if(title){
 html=html.replace(/<title>.*?<\/title>/,'<title>'+esc(title)+'</title>');
 for(const [key,value] of [['description',copy],['og:title',title],['og:description',copy],['twitter:title',title],['twitter:description',copy]]){
 html=html.replace(new RegExp('<meta (name|property)="'+key+'"[^>]*>','g'),(_,attr)=>'<meta '+attr+'="'+key+'" content="'+esc(value)+'">');
 }}
 const block='<section class="summary-box" data-choice-note="1"><h2>'+label+'</h2><p>'+copy+'</p><div class="related">'+links.map(([u,l])=>{assert.ok(fs.existsSync(file(u)),u);return '<a href="'+u+'">'+l+'</a>';}).join('')+'</div></section>';
 html=html.replace(/<section class="summary-box" data-choice-note="1">[\s\S]*?<\/section>/g,'').replace(/<p class="lead">[\s\S]*?<\/p>/,m=>m+block);
 assert.equal(html.split('data-choice-note="1"').length,2,url);
 fs.writeFileSync(file(url),html);
}
let count=0;
for(const category of new Set(catalogue.map(x=>x.category))){
 const dest=file('/'+category+'/compare/');
 if(!fs.existsSync(dest))continue;
 let html=fs.readFileSync(dest,'utf8').replace(/<details data-model-index="1">[\s\S]*?<\/details>/g,'');
 const rows=catalogue.filter(x=>x.category===category&&!html.includes('href="'+x.url+'"')).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
 if(!rows.length)continue;
 const index='<details data-model-index="1"><summary>型番・商品名から詳細を探す（'+rows.length+'件）</summary><div class="related">'+rows.map(x=>{assert.ok(fs.existsSync(file(x.url)));return '<a href="'+x.url+'">'+esc(x.name)+'</a>';}).join('')+'</div></details>';
 if(!html.includes('</main>'))continue;
 fs.writeFileSync(dest,html.replace('</main>',index+'</main>'));count+=rows.length;
}
assert.ok(fs.readFileSync(file(guide),'utf8').includes('data-model-photo'));
assert.ok(fs.readFileSync(path.join(root,'sitemap-guides.xml'),'utf8').includes(guide));
console.log('Search guidance: '+entries.length+' pages, one generation guide, '+count+' additional catalogue links');
