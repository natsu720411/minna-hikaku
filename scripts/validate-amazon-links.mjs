// Offline check: validate the actual shared Amazon link factory on the generated catalog.
// Never visit merchant URLs, count test clicks, infer ASINs, or use external APIs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=path.resolve(process.argv.find(x=>x.startsWith('--target='))?.slice(9)||'dist');
const window={addEventListener(){}};
const document={
  documentElement:{dataset:{gaMeasurementId:'G-CZLLRFVS45'}},
  readyState:'loading',querySelector(){return {}},getElementById(){return null},
  createElement(){return {dataset:{},setAttribute(name,value){this[name]=value}}}
};
const context={window,document,location:{pathname:'/'}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'market-links.js'),'utf8'),context);
const catalog=JSON.parse(fs.readFileSync(path.join(dir,'product-catalog.json'),'utf8'));
assert.ok(catalog.length>=700);
assert.ok(new Set(catalog.map(p=>p.category)).size>=29);
assert.equal(window.minnaAmazonLink(''),null);
function verify(name,category){
  const a=window.minnaAmazonLink(name,category,'audit');
  const u=new URL(a.href);
  assert.equal(u.origin,'https://www.amazon.co.jp');
  if(a.dataset.linkKind==='detail'){
    assert.ok(['earphones','over-ear-headphones'].includes(category));assert.match(u.pathname,/^\/dp\/[A-Z0-9]{10}$/);
    assert.deepEqual([...u.searchParams.keys()],['tag']);assert.match(a.dataset.linkSource,/^https:\/\/www\.(?:ankerjapan|myearfun)\.com\//);
  }else{
    assert.equal(a.dataset.linkKind,'search');
    assert.equal(u.pathname,'/s');
    assert.deepEqual([...u.searchParams.keys()],['k','tag']);
    assert.equal(u.searchParams.get('k'),name.trim());
  }
  assert.equal(u.searchParams.get('tag'),'minnahikaku-22');
  assert.equal(a.dataset.track,'amazon_click');
  assert.equal(a.dataset.affiliate,'amazon');
  assert.equal(a.dataset.category,category);
  assert.equal(a.dataset.placement,'audit');
  assert.equal(a.target,'_blank');
  assert.ok(a.rel.split(' ').includes('sponsored'));
  assert.match(a.textContent,/PR/);
}
const expected=new Map([["Soundcore Liberty 5","B0DRVB48LJ"],["Soundcore Sleep A30","B0F7RVW2QG"],["Soundcore P42i","B0GZT5XM4R"],["Soundcore Sport X20","B0CRVN23LP"],["Soundcore P31i","B0FNRS5WB2"],["Soundcore AeroFit 2 Pro","B0FMKFHBDY"],["EarFun Air Pro 4","B0D4Z8KJXY"],["Soundcore Q20i","B0C3R4W7F7"],["Soundcore Q30i","B0DPX7W84T"]]);
let directCount=0;
for(const p of catalog){verify(p.name,p.category);const a=window.minnaAmazonLink(p.name,p.category,'audit');if(a.dataset.linkKind==='detail'){directCount++;assert.equal(new URL(a.href).pathname,'/dp/'+expected.get(p.name.replace(/^Anker\s+/i,'')));}}
if(Date.now()<Date.parse('2027-06-21T00:00:00+09:00')){
  for(const [name,asin] of expected){const a=window.minnaAmazonLink(name,/Soundcore Q[23]0i/.test(name)?'over-ear-headphones':'earphones','audit');assert.equal(new URL(a.href).pathname,'/dp/'+asin);}
  assert.ok(directCount>=9,'Expected all nine manufacturer-linked catalogue models');
}
for(const [name,category] of [['Soundcore Liberty 5 Pro','earphones'],['Soundcore Liberty 5 ブラック','earphones'],['Soundcore Liberty 5','smartphones'],['EarFun Air Pro 4+','earphones'],['Soundcore Q20i','earphones'],['Soundcore Q30i','earphones']])assert.equal(window.minnaAmazonLink(name,category,'audit').dataset.linkKind,'search');
verify('型番 A+B & C/2 #1?','test');
verify('日本語（限定色）','test');
for(const guide of ['purchase-price-check','popular-products','earphones/soundcore-previous-models']){
  const html=fs.readFileSync(path.join(dir,guide,'index.html'),'utf8');
  assert.ok(html.includes('data-merchant-guide="1"'));assert.ok(html.includes('https://minna-hikaku.vercel.app/'+guide+'/'));
  assert.ok(fs.readFileSync(path.join(dir,'sitemap-guides.xml'),'utf8').includes('<loc>https://minna-hikaku.vercel.app/'+guide+'/</loc>'));
}
// Every product has a static merchant link that remains usable without JS.
for(const p of catalog){
 const html=fs.readFileSync(path.join(dir,p.url.slice(1),'index.html'),'utf8');
 assert.equal((html.match(/data-merchant-fallback="product"/g)||[]).length,1,p.url);
 const block=html.match(/<section[^>]*data-merchant-fallback="product"[\s\S]*?<\/section>/)?.[0]||'';
 assert.ok(block.includes('https://www.amazon.co.jp/s?k='+encodeURIComponent(p.name).replace(/'/g,'&#39;')+'&amp;tag=minnahikaku-22'),p.url);
 assert.ok(block.includes('sponsored'),p.url);
}
for(const slug of ['earphones/compare/earfun-air-pro-4-vs-soundcore-p42i','over-ear-headphones/compare/soundcore-q20i-vs-soundcore-q30i']){
 const html=fs.readFileSync(path.join(dir,slug,'index.html'),'utf8');
 assert.equal((html.match(/data-merchant-fallback="pair"/g)||[]).length,1,slug);
 assert.ok(html.includes('data-purchase-decision="1"'),slug);
}
console.log('Amazon link audit: '+catalog.length+' catalogue products; '+directCount+' manufacturer-linked models; approved tag, destination, encoding, PR labels, buyer guides and sitemap verified offline.');
