// Creators API: exact manufacturer-confirmed variants only. No scraping or arbitrary ASINs.
// https://affiliate.amazon.co.jp/creatorsapi/docs/en-us/get-started/using-curl
// OffersV2 has featured prices, NOT market-wide minima; use only the Amazon-only page.
const MODELS = Object.freeze({
  "B0DRVB48LJ": "soundcore liberty 5",
  "B0F7RVW2QG": "soundcore sleep a30",
  "B0GZT5XM4R": "soundcore p42i",
  "B0CRVN23LP": "soundcore sport x20",
  "B0FNRS5WB2": "soundcore p31i",
  "B0FMKFHBDY": "soundcore aerofit 2 pro"
});
const TOKEN_ENDPOINTS = Object.freeze({
  '3.1':'https://api.amazon.com/auth/o2/token',
  '3.2':'https://api.amazon.co.uk/auth/o2/token',
  '3.3':'https://api.amazon.co.jp/auth/o2/token',
});
const TAG='minnahikaku-22';
const MARKET='www.amazon.co.jp';
const EXPIRY=Date.parse('2027-06-21T00:00:00+09:00');
const cache=new Map(), inflight=new Map();
let token, tokenRequest, lastRequest=0, cooldown=0;
const fail=(status,error)=>({status,body:{ok:false,error}});
const safeAsin=asin=>typeof asin==='string'&&Object.hasOwn(MODELS,asin)&&Date.now()<EXPIRY;
const validDetail=(value,asin)=>{
  try {
    const u=new URL(value);
    return u.protocol==='https:'&&u.hostname===MARKET&&!u.username&&!u.password&&!u.port&&
      u.pathname==='/dp/'+asin&&u.searchParams.get('tag')===TAG ? u.href:null;
  } catch {return null;}
};
export function parseOffer(data,asin,now=Date.now()){
  if(!safeAsin(asin))return null;
  const items=data?.itemResults?.items??data?.itemsResult?.items;
  const item=Array.isArray(items)?items.find(i=>i?.asin===asin):null;
  const title=item?.itemInfo?.title?.displayValue;
  const url=validDetail(item?.detailPageURL,asin);
  const model=MODELS[asin];
  if(typeof title!=='string'||!title.toLowerCase().replace(/\s+/g,' ').includes(model)||!url)return null;
  const listings=item?.offersV2?.listings;
  const valid=Array.isArray(listings)?listings.filter(l=>{
    const stock=String(l?.availability?.type||'').replace(/_/g,'').toUpperCase();
    const money=l?.price?.money;
    return l?.isBuyBoxWinner===true&&l?.condition?.value==='New'&&l?.violatesMAP===false&&
      ['INSTOCK','INSTOCKSCARCE'].includes(stock)&&!l?.type&&!l?.dealDetails&&
      money?.currency==='JPY'&&Number.isSafeInteger(money.amount)&&money.amount>0;
  }):[];
  if(valid.length!==1)return null;
  return {provider:'amazon',asin,title,url,price:valid[0].price.money.amount,currency:'JPY',kind:'featured_new_offer',observedAt:now};
}
async function getToken(){
  if(token&&Date.now()<token.expiresAt-60000)return token.value;
  if(tokenRequest)return tokenRequest;
  const id=process.env.AMAZON_CREATORS_CREDENTIAL_ID?.trim();
  const secret=process.env.AMAZON_CREATORS_SECRET?.trim();
  const version=process.env.AMAZON_CREATORS_VERSION?.trim();
  if(!id||!secret||!version)throw fail(503,'amazon_not_configured');
  if(!Object.hasOwn(TOKEN_ENDPOINTS,version))throw fail(503,'amazon_version_unsupported');
  tokenRequest=(async()=>{
    const response=await fetch(TOKEN_ENDPOINTS[version],{
      method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(5000),
      body:JSON.stringify({grant_type:'client_credentials',client_id:id,client_secret:secret,scope:'creatorsapi::default'}),
    });
    if(!response.ok)throw fail(response.status===429?429:502,response.status===429?'amazon_rate_limited':'amazon_authentication_failed');
    const data=await response.json();
    if(typeof data.access_token!=='string'||!data.access_token||!Number.isFinite(Number(data.expires_in))||Number(data.expires_in)<=0)throw fail(502,'amazon_authentication_failed');
    token={value:data.access_token,expiresAt:Date.now()+1000*Math.min(Number(data.expires_in),3600)};
    return token.value;
  })();
  try{return await tokenRequest;}finally{tokenRequest=null;}
}
async function lookup(asin){
  if(Date.now()<cooldown||Date.now()-lastRequest<1100)return fail(429,'amazon_rate_limited');
  lastRequest=Date.now();
  try{
    const accessToken=await getToken();
    const response=await fetch('https://creatorsapi.amazon/catalog/v1/getItems',{
      method:'POST',headers:{'Authorization':'Bearer '+accessToken,'Content-Type':'application/json','x-marketplace':MARKET},
      redirect:'error',signal:AbortSignal.timeout(6000),
      body:JSON.stringify({marketplace:MARKET,partnerTag:TAG,itemIds:[asin],itemIdType:'ASIN',condition:'New',
        resources:['itemInfo.title','offersV2.listings.availability','offersV2.listings.condition','offersV2.listings.isBuyBoxWinner','offersV2.listings.price','offersV2.listings.dealDetails','offersV2.listings.type']}),
    });
    if(response.status===401){token=null;return fail(502,'amazon_authentication_failed');}
    if(response.status===403){
      // Expose only documented, allowlisted reason codes; never Amazon's raw payload.
      let reason;
      try {
        const data=await response.json();
        reason=[data?.reason,...(Array.isArray(data?.errors)?data.errors.map(e=>e?.code):[])].find(code=>['AssociateNotEligible','AuthorizationFailed'].includes(code));
      } catch {}
      return fail(503,reason==='AssociateNotEligible'?'amazon_associate_not_eligible':reason==='AuthorizationFailed'?'amazon_authorization_failed':'amazon_access_denied');
    }
    if(response.status===429){cooldown=Date.now()+60000;return fail(429,'amazon_rate_limited');}
    if(!response.ok)return fail(502,'amazon_lookup_failed');
    const data=await response.json();
    const errors=Array.isArray(data?.errors)?data.errors:[];
    if(errors.some(e=>['AssociateNotEligible','AccessDenied','AccessDeniedException','AssociateNotEligibleException'].includes(e?.code)))return fail(503,'amazon_access_denied');
    const result=parseOffer(data,asin);
    return result?{status:200,body:{ok:true,result}}:fail(404,'amazon_no_safe_offer');
  }catch(e){
    if(e?.body?.error==='amazon_rate_limited')cooldown=Date.now()+60000;
    return e?.status&&e?.body?e:fail(502,'amazon_lookup_failed');
  }
}
export default async function handler(req,res){
  const send=({status,body})=>{
    res.statusCode=status;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store, max-age=0');
    if(status===429)res.setHeader('Retry-After','60');
    res.end(JSON.stringify(body));
  };
  if(req.method!=='GET')return send(fail(405,'method_not_allowed'));
  const asin=req.query?.asin;
  if(!safeAsin(asin))return send(fail(400,'amazon_unsupported_product'));
  const recent=cache.get(asin);
  if(recent&&recent.until>Date.now())return send(recent.value);
  if(inflight.has(asin))return send(await inflight.get(asin));
  const job=lookup(asin);inflight.set(asin,job);
  try{
    const value=await job;
    cache.set(asin,{value,until:Date.now()+(value.status===200?60000:30000)});
    return send(value);
  }finally{inflight.delete(asin);}
}
