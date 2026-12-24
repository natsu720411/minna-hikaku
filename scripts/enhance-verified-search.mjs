// Original, sourced buyer guidance on existing URLs. No new pages or model guesses.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv.find(x=>x.startsWith('--target='))?.slice(9)||'public');
const check=process.argv.includes('--check');
const checked='2026-12-23';
const origin='https://minna-hikaku.vercel.app';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const external=(url,label)=>'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(label)+'</a>';
const links=xs=>'<div class="related">'+xs.join('')+'</div>';
const p=s=>'<p>'+esc(s)+'</p>';
const list=xs=>'<ul>'+xs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const h=s=>'<h3>'+esc(s)+'</h3>';
const sources=(items)=>p('メーカー公表仕様を'+checked+'に確認。実機測定ではありません。')+links(items.map(x=>external(x.url,x.name+'公式仕様')));
const lead=/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>[\s\S]*?<\/p>/i;
const marker=/<section\b[^>]*data-verified-search="1"[^>]*>[\s\S]*?<\/section>/;
const htmlPath=u=>path.join(root,u.replace(/^\//,''),'index.html');
const written=[];
function page(u,title,description,heading,body){
 const f=htmlPath(u);assert.ok(fs.existsSync(f),'Missing existing page '+u);
 const original=fs.readFileSync(f,'utf8');
 const section='<section class="seo-source-guide" data-verified-search="1"><h2>'+esc(heading)+'</h2>'+body+'</section>';
 let html=original.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>');
 for(const [attr,key,value] of [['name','description',description],['property','og:title',title],['property','og:description',description],['name','twitter:title',title],['name','twitter:description',description]]){
  const re=new RegExp('<meta\\s+'+attr+'=["\\x27]'+key+'["\\x27][^>]*>','i');
  const tag='<meta '+attr+'="'+key+'" content="'+esc(value)+'">';
  html=re.test(html)?html.replace(re,()=>tag):html.replace('</head>',tag+'</head>');
 }
 if(marker.test(html))html=html.replace(marker,()=>section);
 else{assert.ok(lead.test(html),'Missing lead on '+u);html=html.replace(lead,m=>m+section);}
 assert.equal((html.match(/data-verified-search="1"/g)||[]).length,1,u);
 assert.ok(html.includes(origin+u),u+' canonical');
 for(const m of body.matchAll(/href="(\/[^"]+)"/g))assert.ok(fs.existsSync(htmlPath(m[1])),u+' broken internal link '+m[1]);
 if(check)assert.equal(html,original,u+' editorial content missing or modified after generation');
 else if(html!==original)fs.writeFileSync(f,html);
 written.push(u);
}
const air='/air-purifiers/',dry='/dehumidifiers/';
const purifier=[
 {id:'sharp-fp-u70',name:'SHARP FP-U70',url:'https://jp.sharp/kuusei/products/fpu70/spec/',size:'幅285×奥行285×高さ525mm',weight:'約7.2kg',fan:'7.0m³/分',sound:'強49dB、静音19dB',power:'強43W、静音4.6W（モニター点灯時）',filter:'静電HEPA、別体の脱臭フィルター。交換の目安はそれぞれ約10年。'},
 {id:'panasonic-f-px70c',name:'Panasonic F-PX70C',url:'https://panasonic.jp/airrich/products/F-PX70C/spec.html',size:'幅125×奥行380×高さ552mm',weight:'5.1kg',fan:'7.0m³/分',sound:'強55dB、静音20dB',power:'強57W、静音4.0W',filter:'静電HEPA（交換目安約3.5年）。独立した脱臭フィルターはなし。'}
];
const airPair=air+'compare/sharp-fp-u70-vs-panasonic-f-px70c/';
function airFacts(m){return list([m.size+'、'+m.weight,'強の風量 '+m.fan,'運転音 '+m.sound,'消費電力 '+m.power,m.filter]);}
const standards='適用床面積の新基準と旧基準は評価方法が異なります。FP-U70の31畳とF-PX70Cの新基準19畳を直接比較して、前者が大幅に広い部屋向きだと判断しないでください。F-PX70Cは旧基準でも31畳と公表されています。';
page(airPair,'FP-U70とF-PX70Cの違い｜空気清浄機のサイズ・静音・フィルター比較','シャープFP-U70とパナソニックF-PX70Cを比較。最大風量は双方7.0m³/分。幅・奥行、静音時の運転音、消費電力、交換フィルター、新旧の適用床面積基準を整理。','FP-U70とF-PX70Cはどちらを選ぶ？',
 p('横幅を抑えたいなら幅125mmのF-PX70C、別体の脱臭フィルターと交換目安の長さを重視するならFP-U70が候補です。奥行と必要な設置余白も確認してください。双方とも強運転のメーカー公表風量は7.0m³/分です。')+
 h(purifier[0].name)+airFacts(purifier[0])+h(purifier[1].name)+airFacts(purifier[1])+p(standards)+p('運転音と消費電力は公表モード値です。実際の使用環境・運転時間によって変わり、フィルター交換時期も使用状況に左右されます。')+sources(purifier));
for(const m of purifier){
 const other=purifier.find(x=>x!==m);
 const area=m.id==='sharp-fp-u70'?'空気清浄の適用床面積は31畳。イオンの適用床面積16畳とは別の指標です。':'適用床面積は新基準19畳・旧基準31畳です。';
 page(air+'products/'+m.id+'/',m.name+'の仕様・価格確認 2026｜サイズとフィルターを比較',m.name+'の公式仕様を整理。'+m.size+'、'+m.sound+'。適用床面積の基準、消費電力・フィルター交換の目安と販売先を確認。','購入前に確認したい公式仕様',p(area)+airFacts(m)+p('運転時間や使用場所により実際の運転音・電気代・フィルター寿命は変わります。')+links([local(airPair,other.name+'との違いを見る')])+sources([m]));
}
page(air,'空気清浄機比較20製品｜花粉・加湿・寝室・適用畳数で選ぶ','空気清浄機20製品を用途別に比較。適用床面積の新旧基準、加湿の有無、集じん・脱臭フィルター、静音性と設置寸法から候補を探せます。','空気清浄機は部屋の広さ・加湿・手入れで選ぶ',p('まず設置する部屋と必要な機能を決め、適用床面積は同じ測定基準の数値を比較しましょう。イオンの適用床面積は空気清浄能力の適用床面積と別です。')+p('寝室なら静音運転の仕様と吸排気の余白、加湿も使うなら給水・清掃、ニオイが気になるなら脱臭フィルターと交換費用も確認します。')+links([local(airPair,'FP-U70とF-PX70C：サイズ・フィルターの違い'),local(air+'no-humidifier/','加湿なしを比較'),local(air+'bedroom/','寝室向けを比較'),local(air+'compare/','空気清浄機の2製品比較一覧')])+sources(purifier));
page(air+'compare/','空気清浄機の機種比較12組｜シャープ・パナソニック・ダイキン','空気清浄機の直接比較12組。シャープ、パナソニック、ダイキンなどの適用床面積・加湿・フィルター・静音性の違いを確認。','迷ったら同じ目的の機種を比べる',p(standards)+links([local(airPair,'FP-U70とF-PX70Cの詳しい比較'),local(air+'humidifier/','加湿付き機種から選ぶ'),local(air,'20製品の条件別比較')]));
// Rated capacity uses 50/60 Hz and the manufacturer's specified test temperature.
// Drying time and cost values are published results under specified conditions, not guaranteed.
const dryers=[
 {id:'cv-th150',name:'SHARP CV-TH150',method:'ハイブリッド',rated:'12 / 13',temp:'27℃・60%',dry:57,winter:75,tank:'約3.6L',size:'365×235×645mm',cost:'約22円',url:'https://jp.sharp/joshitsu/products/cv-th150/spec/'},
 {id:'cv-t190',name:'SHARP CV-T190',method:'コンプレッサー',rated:'16.5 / 18.5',temp:'27℃・60%',dry:74,tank:'約4.5L',size:'359×248×665mm',cost:'約12円',url:'https://jp.sharp/joshitsu/products/cv-t190/spec/'},
 {id:'cv-t71',name:'SHARP CV-T71',method:'コンプレッサー',rated:'6.3 / 7.1',temp:'27℃・60%',dry:167,tank:'約2.5L',size:'303×203×524mm',cost:'約17円',url:'https://jp.sharp/joshitsu/products/cv-t71/spec/'},
 {id:'cv-t60',name:'SHARP CV-T60',method:'デシカント',rated:'5.4 / 5.6',temp:'20℃・60%（速乾）',dry:99,winter:109,tank:'約1.5L',size:'300×300×323mm',cost:'約28円',url:'https://jp.sharp/joshitsu/products/cv-t60/spec/'},
 {id:'cm-t100',name:'SHARP CM-T100',method:'コンプレッサー',rated:'9.0 / 10',temp:'27℃・60%',dry:120,tank:'約2.5L',size:'315×235×575mm',cost:'約17円',url:'https://jp.sharp/joshitsu/products/cm-t100/spec/'},
 {id:'f-yhx200b',name:'Panasonic F-YHX200B',method:'ハイブリッド',rated:'15.0 / 17.0',temp:'メーカー仕様の定格値',dry:58,winter:76,tank:'約5.0L',size:'378×296×662mm',cost:'24.4円（速乾）',url:'https://panasonic.jp/joshitsu/products/F-YHX200B/spec.html',ended:true}
];
const dryConditions='衣類乾燥時間は約2kg・60Hz・20℃・湿度70%でのメーカー公表条件（各社指定の運転モード）。電気代はその公表試験の目安（31円/kWh）。実際の時間・費用は室温、干し方、運転モード、契約単価で変わります。定格除湿能力と最大除湿能力は別の値です。CV-T60は定格値の試験温度も異なるため単純順位付けはできません。';
const panasonicOverview='https://panasonic.jp/joshitsu/products/F-YHX200B.html';
const officialMethods='https://panasonic.jp/joshitsu/select/hybrid.html';
function facts(d){return list([d.method+'方式','定格除湿能力 '+d.rated+' L/日（50/60Hz、'+d.temp+'）','衣類乾燥：約'+d.dry+'分（20℃、指定モード）'+(d.winter?'／冬季10℃ 約'+d.winter+'分':''),'衣類乾燥1回の電気代目安：'+d.cost,'排水タンク '+d.tank+'、幅×奥行×高さ '+d.size,...(d.ended?['メーカーで生産終了の表示あり。旧型として、販売状況・保証・消耗品を確認してください。']:[])]);}
const pairs=[
 ['cv-th150','cv-t190','冬の部屋干しも多いならハイブリッドのCV-TH150が候補。CV-T190は公表定格除湿能力が大きく、20℃の衣類乾燥1回の公表電気代目安が小さいため、使用季節と運転モードを基準に選びましょう。'],
 ['cv-t71','cv-t60','CV-T71は幅303mm・奥行203mmで連続排水に対応。CV-T60は高さ323mmで、低温10℃の衣類乾燥時間も公表されていますが、タンクが小さく連続排水非対応です。省スペースでも置き方が違います。'],
 ['cm-t100','f-yhx200b','CM-T100はスポット冷風機能もありますが、部屋全体を冷やすエアコンではありません。F-YHX200Bはハイブリッド方式でタンクも大きい一方、メーカー生産終了の旧型です。'],
 ['cv-th150','cv-t71','CV-TH150は季節をまたぐ部屋干しとタンク容量を重視する場合、CV-T71は奥行や本体サイズを重視する場合の候補です。除湿力や時間は下記の公表条件を確認してください。'],
 ['cv-t190','cm-t100','CV-T190は定格除湿能力とタンク容量が大きく、CM-T100はサイズが比較的小さくスポット冷風にも対応します。部屋を冷やす用途ではなく、除湿・乾燥用途で選びましょう。'],
 ['cv-t60','f-yhx200b','低い場所への設置を重視するならCV-T60、タンク容量や公表乾燥時間を重視するならF-YHX200Bも比較候補です。ただしF-YHX200Bは生産終了品。価格だけでなく保証を確認しましょう。']
];
const pairUrl=(a,b)=>dry+'compare/'+a+'-vs-'+b+'/';
for(const [a,b,note] of pairs){
 const x=dryers.find(d=>d.id===a),y=dryers.find(d=>d.id===b);
 page(pairUrl(a,b),x.id.toUpperCase()+'と'+y.id.toUpperCase()+'の違い｜除湿機の乾燥時間・電気代比較',x.name+'と'+y.name+'を比較。'+x.method+'・'+y.method+'方式、公表乾燥時間は約'+x.dry+'分と約'+y.dry+'分（条件付き）。定格除湿量、タンク、費用を整理。','使う季節・設置場所でどちらを選ぶ？',p(note)+h(x.name)+facts(x)+h(y.name)+facts(y)+p(dryConditions)+sources([x,y])+((x.ended||y.ended)?links([external(panasonicOverview,'メーカー製品概要・生産終了情報')]):'')+links([local(dry+'products/'+a+'/',x.name+'の商品詳細'),local(dry+'products/'+b+'/',y.name+'の商品詳細'),local(dry+'laundry/','部屋干しと電気代で選ぶ'),local(dry+'winter/','冬の除湿機の選び方')]));
}
for(const d of dryers){
 const relevant=pairs.filter(x=>x[0]===d.id||x[1]===d.id);
 page(dry+'products/'+d.id+'/',d.name+'の仕様・価格確認 2026｜衣類乾燥時間・電気代',d.name+'は'+d.method+'方式。メーカー公表の衣類乾燥時間は約'+d.dry+'分（条件付き）、定格除湿能力、タンク、サイズと販売状況を確認。','メーカー公表の除湿・乾燥仕様',facts(d)+p(dryConditions)+sources([d])+(d.ended?links([external(panasonicOverview,'メーカー製品概要・生産終了情報')]):'')+links(relevant.map(([a,b])=>local(pairUrl(a,b),a.toUpperCase()+'と'+b.toUpperCase()+'の違い'))));
}
const methodBody=list(['夏や梅雨を中心に使う：一般にコンプレッサー方式が候補。低温時の性能や運転可能温度は機種別に確認。','冬の低温環境：ヒーターを使うデシカントや従来型ハイブリッドが候補。電気代や室温上昇も確認。','1年を通して使う：ハイブリッドなど季節を問わず使用できる機種を比較。方式だけでは性能・費用は決まりません。'])+links([external(officialMethods,'パナソニック：除湿方式の解説')]);
const allPairLinks=()=>links(pairs.map(([a,b])=>local(pairUrl(a,b),a.toUpperCase()+'と'+b.toUpperCase()+'を比較')));
// Put the trade-offs ahead of the long list. Use only the existing sourced rows.
const dryChoices=links([
 local(pairUrl('cv-th150','cv-t190'),'乾燥時間と電気代を比較'),
 local(pairUrl('cv-t71','cv-t60'),'奥行きと高さを比較')]);
const dryAnswer=(()=>{
 const [a,b,c,d]=dryers;
 const minutes=b.dry-a.dry;
 const yen=Number(a.cost.match(/\d+/)[0])-Number(b.cost.match(/\d+/)[0]);
 const depth=c.size.split('×')[1],height=d.size.split('×')[2];
 return h('部屋干しの時間と電気代、月20回でどれだけ違う？')+
 p(a.name+'は約'+a.dry+'分、'+b.name+'は約'+b.dry+'分。1回あたり約'+minutes+'分の差です。月20回なら前者は合計で約'+Math.floor(minutes*20/60)+'時間'+minutes*20%60+'分短く、後者は電気代が約'+yen*20+'円安い計算です。')+
 p(dryConditions)+h('洗面所の通路や棚の下に置く場合')+
 p('通路の幅を確保したいなら奥行き'+depth+'mmの'+c.name+'、棚の高さが限られるなら高さ'+height+'の'+d.name+'が比較候補です。寸法に加え、吸排気に必要な空間とタンクを引き出す方向も取扱説明書で確認してください。')+dryChoices;
})();
page(dry,'衣類乾燥除湿機20製品比較｜除湿方式・部屋干し・冬・電気代','衣類乾燥除湿機20製品を比較。コンプレッサー・デシカント・ハイブリッドの違い、乾燥時間、タンク容量、50/60Hzと定格除湿能力を確認。','部屋干し用の除湿機を選ぶ3つの基準',dryAnswer+methodBody+p('50Hz・60Hz双方の定格除湿量、洗濯物2kgの乾燥時間、満水時の排水の手間を確認しましょう。掲載機種には旧型も含むため、現在の価格・在庫・保証は販売先で確認してください。')+links([local(dry+'laundry/','部屋干しの乾燥時間・電気代'),local(dry+'winter/','冬の衣類乾燥・方式'),local(dry+'compare/','機種の違い6組')]));
page(dry+'compare/','衣類乾燥除湿機の機種比較6組｜方式・乾燥時間・電気代','シャープCV-TH150、CV-T190、CV-T71、CV-T60など6組の直接比較。公表仕様で定格除湿量や乾燥時間、タンクを確認。','除湿方式やサイズが違う機種を横並びに比較',p('部屋干しの季節や置き場所に合う機種を選び、定格値は周波数・試験条件をそろえて確認します。')+p(dryConditions));
page(dry+'laundry/','部屋干し向け衣類乾燥除湿機の選び方｜乾燥時間と電気代','衣類乾燥除湿機を部屋干し用に選ぶとき、2kgのメーカー公表乾燥時間、1回当たりの電気代、タンク容量を機種別に確認。','乾燥時間と電気代はセットで確認',
 p('消費電力が小さい機種でも、長く運転すれば消費電力量は増えます。公表された乾燥1回当たりの消費電力量・費用を参考に、時間とあわせて比較しましょう。')+
 list(dryers.map(d=>d.name+'：約'+d.dry+'分、'+d.cost+'、タンク'+d.tank+(d.ended?'（生産終了）':'')))+p(dryConditions)+p('毎月の目安は、1回の電気代×使用回数。例：1回17円で月20回なら約340円。実際の電気代は使用環境と契約単価で異なります。')+sources(dryers)+allPairLinks());
page(dry+'winter/','冬の衣類乾燥除湿機の選び方｜デシカントとハイブリッドの違い','冬の部屋干しで除湿機を使う際の方式、低温時の公表乾燥時間、消費電力と設置・排水の確認ポイントを整理。','冬は低温時の公表値を確認',methodBody+
 list(dryers.filter(d=>d.winter).map(d=>d.name+'：10℃で約'+d.winter+'分（メーカー公表の衣類乾燥条件）'+(d.ended?'、生産終了':'')))+p('20℃の試験値だけで冬の乾燥時間を予測しないことが大切です。使用可能温度は各機種の取扱説明書を確認してください。')+p(dryConditions)+sources(dryers.filter(d=>d.winter))+links([external(panasonicOverview,'F-YHX200Bの冬季試験と生産終了情報')])+links([local(pairUrl('cv-th150','cv-t190'),'CV-TH150とCV-T190の違い'),local(pairUrl('cv-t71','cv-t60'),'CV-T71とCV-T60の違い'),local(dry+'laundry/','乾燥時間・電気代の選び方')]));
console.log('Verified search editorial: '+written.length+' existing pages; 8 manufacturer-verified models; 7 direct comparisons, category and purpose guides. '+(check?'Production HTML check passed.':'Updated.'));
