import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseOffer} from '../api/amazon-price.js';
import handler from '../api/amazon-price.js';
let testNow=Date.parse('2026-12-23T10:00:00+09:00');
Date.now=()=>testNow;
const ASIN='B0DRVB48LJ', SECOND='B0F7RVW2QG';
const item={asin:ASIN,detailPageURL:'https://www.amazon.co.jp/dp/'+ASIN+'?tag=minnahikaku-22&linkCode=ogi',itemInfo:{title:{displayValue:'Anker Soundcore Liberty 5 (ブラック)'}},offersV2:{listings:[{availability:{type:'IN_STOCK'},condition:{value:'New'},isBuyBoxWinner:true,violatesMAP:false,price:{money:{amount:12345,currency:'JPY'}}}]}};
const fixture={itemResults:{items:[item]}};
assert.equal(parseOffer(fixture,ASIN)?.price,12345);
assert.equal(parseOffer(fixture,SECOND),null);
for(const mutate of [
  i=>i.itemInfo.title.displayValue='Wrong model',
  i=>i.detailPageURL='https://example.com/dp/'+ASIN+'?tag=minnahikaku-22',
  i=>i.detailPageURL='https://www.amazon.co.jp/dp/'+ASIN+'?tag=other-22',
  i=>i.offersV2.listings[0].violatesMAP=true,
  i=>i.offersV2.listings[0].condition.value='Used',
  i=>i.offersV2.listings[0].isBuyBoxWinner=false,
  i=>i.offersV2.listings[0].availability.type='OUT_OF_STOCK',
  i=>i.offersV2.listings[0].price.money.currency='USD',
  i=>i.offersV2.listings[0].price.money.amount=0,
  i=>i.offersV2.listings[0].dealDetails={accessType:'PRIME_EXCLUSIVE'},
  i=>i.offersV2.listings.push(structuredClone(i.offersV2.listings[0])),
]){
  const clone=structuredClone(fixture);mutate(clone.itemResults.items[0]);assert.equal(parseOffer(clone,ASIN),null);
}
const response=async(asin,method='GET')=>{let body;const headers={};const res={setHeader:(k,v)=>headers[k]=v,end:s=>body=JSON.parse(s)};await handler({method,query:{asin}},res);return {status:res.statusCode,body,headers};};
assert.equal((await response('B000000000')).status,400);
assert.equal((await response([ASIN])).status,400);
assert.equal((await response(ASIN,'POST')).status,405);
process.env.AMAZON_CREATORS_CREDENTIAL_ID='TEST_ID';
process.env.AMAZON_CREATORS_SECRET='TEST_SECRET';
process.env.AMAZON_CREATORS_VERSION='3.3';
let requests=0;
globalThis.fetch=async(url,options)=>{
  requests++;
  const payload=JSON.parse(options.body);
  if(requests===1){
    assert.equal(url,'https://api.amazon.co.jp/auth/o2/token');assert.equal(payload.scope,'creatorsapi::default');
    assert.equal(payload.client_id,'TEST_ID');assert.equal(payload.client_secret,'TEST_SECRET');
    return Response.json({access_token:'TEST_TOKEN',expires_in:3600});
  }
  assert.equal(url,'https://creatorsapi.amazon/catalog/v1/getItems');assert.equal(options.headers.Authorization,'Bearer TEST_TOKEN');
  assert.equal(options.headers['x-marketplace'],'www.amazon.co.jp');assert.equal(payload.partnerTag,'minnahikaku-22');
  assert.equal(payload.marketplace,'www.amazon.co.jp');assert.equal(payload.condition,'New');
  if(requests===2){assert.deepEqual(payload.itemIds,[ASIN]);return Response.json(fixture);}
  assert.deepEqual(payload.itemIds,[SECOND]);return Response.json({type:'AccessDeniedException',reason:'AssociateNotEligible',message:'PRIVATE_ERROR_FIXTURE'},{status:403});
};
const a=await response(ASIN);
assert.equal(a.status,200);assert.equal(a.body.result.price,12345);
assert.equal(a.headers['Cache-Control'],'no-store, max-age=0');
assert.ok(!JSON.stringify(a).includes('TEST_'));
assert.equal((await response(ASIN)).body.result.price,12345);
assert.equal(requests,2);
testNow+=1150;
const b=await response(SECOND);assert.equal(b.status,503);assert.equal(b.body.error,'amazon_associate_not_eligible');assert.ok(!JSON.stringify(b).includes('PRIVATE_ERROR_FIXTURE'));assert.equal(requests,3);
const page=fs.readFileSync(new URL('../public/amazon-price/index.html',import.meta.url),'utf8');
assert.match(page,/noindex,follow/);assert.match(page,/最安値ではありません/);assert.doesNotMatch(page,/楽天/);
console.log('Amazon price tests: exact ASIN, featured new JPY offer, safety filters, version-specific token, cache, access denial, dedicated noindex page.');
