import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'public');
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'product-catalog.json'),'utf8'));
const categories=[...new Set(catalogue.map(p=>p.category))];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const special={
  earphones:['接続端末と対応コーデック','装着感・耐汗条件','ANCの使用条件と公称再生時間'],
  smartphones:['通信方式と利用する回線','保存容量・本体サイズ','保証・OSサポート'],
  'mobile-batteries':['出力規格と利用端末','容量と重量','持ち運び時の注意事項'],
  'robot-vacuums':['家具下の高さと段差','対応床材と水拭き方式','ドックの設置場所・消耗品'],
};
let changed=0;
for(const key of categories){
  const file=path.join(root,key,'index.html'),hub=path.join(root,key,'compare','index.html');
  if(!fs.existsSync(file)||!fs.existsSync(hub))throw Error('Missing category navigation: '+key);
  let html=fs.readFileSync(file,'utf8');
  // Source configuration is maintained in this repository; parse legacy object literals
  // at build time, never evaluate HTML downloaded by the browser.
  const match=html.match(/window\.COMPARISON_CONFIG\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  let cfg=null;
  if(match){
    try{cfg=JSON.parse(match[1])}catch{cfg=vm.runInNewContext('('+match[1]+')',Object.create(null),{timeout:1000})}
    if(cfg.categoryKey!==key||!Array.isArray(cfg.budgets)||!Array.isArray(cfg.priorities))throw Error('Invalid category finder config: '+key);
    const options={budgets:cfg.budgets.map(b=>({value:b.value,label:b.label})),priorities:cfg.priorities.map(p=>({key:p.key,label:p.label}))};
    fs.writeFileSync(path.join(root,key,'finder-options.json'),JSON.stringify(options));
  }
  if(html.includes('data-buying-navigation="1"'))continue;
  let labels=special[key];
  if(!labels)labels=cfg?.compareRows?.map(r=>r.label).filter(Boolean).slice(0,4);
  labels=labels?.length?labels:['利用環境との適合','サイズ・規格','お手入れ・保証'];
  const budgetLinks=key==='earphones'?[['under-10000','1万円以下'],['under-20000','2万円以下']]:key==='mobile-batteries'?[['under-10000','1万円以下']]:key==='smartphones'?[['under-100000','10万円以下']]:[];
  const links=budgetLinks.filter(([slug])=>fs.existsSync(path.join(root,key,slug,'index.html'))).map(([slug,label])=>'<a href="/'+key+'/'+slug+'/">'+label+'の比較</a>').join('');
  const block='<section class="ux-buying-quick" data-buying-navigation="1"><h2>商品選びを始める</h2><p>使い方・予算を決めて候補を絞り、気になる製品を横並びで比較できます。</p><div class="ux-quick-actions"><button type="button" data-minna-finder="guide">条件から探す</button><a href="/'+key+'/compare/">2製品比較一覧</a>'+links+'</div><details><summary>購入前チェックリスト</summary><ul>'+labels.map(l=>'<li>'+esc(l)+'をメーカー公式情報で確認</li>').join('')+'<li>現在の販売価格・付属品・保証・送料を確認</li></ul><p>掲載仕様だけで利用環境への適合や性能を保証するものではありません。</p></details></section>';
  if(/<p class="lead">[\s\S]*?<\/p>/i.test(html))html=html.replace(/<p class="lead">[\s\S]*?<\/p>/i,m=>m+block);
  else if(/<h1[^>]*>[\s\S]*?<\/h1>/i.test(html))html=html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i,m=>m+block);
  else throw Error('Category heading missing: '+key);
  fs.writeFileSync(file,html);changed++;
}
console.log('Buying navigation: '+changed+' category pages');
