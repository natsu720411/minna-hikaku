// Read-only public production health check. Never follow the affiliate gateway or call merchant APIs.
import assert from 'node:assert/strict';
const base='https://minna-hikaku.vercel.app';
const get=async path=>{
  const res=await fetch(base+path,{redirect:'follow',signal:AbortSignal.timeout(20000)});
  assert.ok(res.ok,path+' HTTP '+res.status);
  assert.equal(new URL(res.url).origin,base,'Unexpected cross-origin redirect');
  return res.text();
};
const catalog=JSON.parse(await get('/product-catalog.json'));
assert.ok(Array.isArray(catalog)&&catalog.length>=700);
assert.equal(new Set(catalog.map(p=>p.url)).size,catalog.length);
const categories=[...new Set(catalog.map(p=>p.category))];
assert.ok(categories.length>=29);
const home=await get('/');assert.ok(home.includes('みんなの比較表'));
const sitemap=await get('/sitemap-products.xml');
const comparisons=await get('/sitemap-comparisons.xml');
assert.ok(comparisons.includes('/earphones/compare/earfun-air-pro-4-vs-earfun-air-pro-4i/'));
for(const p of catalog)assert.ok(sitemap.includes('<loc>'+base+p.url+'</loc>'),'Missing product URL '+p.url);
for(const category of categories){
  assert.match(category,/^[a-z0-9-]+$/);
  const p=catalog.find(p=>p.category===category);
  const html=await get(p.url);
  assert.ok(html.includes('site-experience.js')&&html.includes('market-links.js'),'Missing scripts '+p.url);
  assert.ok(html.includes(base+p.url),'Missing canonical or product URL '+p.url);
}
const gateway=await get('/rakuten/');assert.match(gateway,/noindex/i);
console.log('Public production health: '+catalog.length+' product URLs in sitemap, '+categories.length+' detail samples and affiliate gateway checked.');
