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
  assert.equal(u.pathname,'/s');
  assert.deepEqual([...u.searchParams.keys()],['k','tag']);
  assert.equal(u.searchParams.get('k'),name.trim());
  assert.equal(u.searchParams.get('tag'),'minnahikaku-22');
  assert.equal(a.dataset.track,'amazon_click');
  assert.equal(a.dataset.affiliate,'amazon');
  assert.equal(a.dataset.category,category);
  assert.equal(a.dataset.placement,'audit');
  assert.equal(a.target,'_blank');
  assert.ok(a.rel.split(' ').includes('sponsored'));
  assert.match(a.textContent,/PR/);
}
for(const p of catalog)verify(p.name,p.category);
verify('型番 A+B & C/2 #1?','test');
verify('日本語（限定色）','test');
console.log('Amazon link audit: '+catalog.length+' catalogue products, approved tag, destination, encoding and PR labels verified offline.');
