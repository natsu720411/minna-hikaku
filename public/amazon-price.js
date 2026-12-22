(() => {
  const models={"B0DRVB48LJ":"Soundcore Liberty 5","B0F7RVW2QG":"Soundcore Sleep A30","B0GZT5XM4R":"Soundcore P42i","B0CRVN23LP":"Soundcore Sport X20","B0FNRS5WB2":"Soundcore P31i","B0FMKFHBDY":"Soundcore Aerofit 2 Pro"};
  const asin=new URLSearchParams(location.search).get('asin');
  const byId=id=>document.getElementById(id);
  const refresh=byId('refresh'),status=byId('status'),offer=byId('offer'),buy=byId('buy');
  if(!Object.hasOwn(models,asin)||Date.now()>=Date.parse('2027-06-21T00:00:00+09:00')){
    status.textContent='この商品は現在、公式APIでの価格確認に対応していません。';return;
  }
  byId('model').textContent=models[asin];
  const fallback='https://www.amazon.co.jp/dp/'+asin+'?tag=minnahikaku-22';
  buy.href=fallback;buy.hidden=false;refresh.disabled=false;
  status.textContent='「最新価格を取得」を押すと、取得した時点の価格を表示します。';
  let expiry,timer=0;
  function clearOffer(){
    clearTimeout(timer);offer.hidden=true;byId('title').textContent='';byId('price').textContent='';byId('time').textContent='';buy.href=fallback;expiry=0;
  }
  function expire(){
    if(expiry&&Date.now()>=expiry){clearOffer();status.textContent='取得から時間が経過しました。最新価格を再取得してください。';}
  }
  window.addEventListener('pageshow',expire);document.addEventListener('visibilitychange',expire);
  refresh.addEventListener('click',async()=>{
    clearOffer();refresh.disabled=true;status.textContent='Amazonに確認しています…';
    try{
      const res=await fetch('/api/amazon-price?asin='+encodeURIComponent(asin),{cache:'no-store',signal:AbortSignal.timeout(15000)});
      const data=await res.json(),r=data?.result;
      if(!res.ok||!data.ok)throw Error('unavailable');
      const url=new URL(r.url);
      if(r.provider!=='amazon'||r.asin!==asin||r.currency!=='JPY'||r.kind!=='featured_new_offer'||
        !Number.isSafeInteger(r.price)||r.price<=0||typeof r.title!=='string'||
        !Number.isFinite(r.observedAt)||r.observedAt>Date.now()+60000||Date.now()-r.observedAt>=300000||
        url.origin!=='https://www.amazon.co.jp'||url.pathname!=='/dp/'+asin||url.searchParams.get('tag')!=='minnahikaku-22')throw Error('unavailable');
      byId('title').textContent=r.title;byId('price').textContent='¥'+r.price.toLocaleString('ja-JP');
      byId('time').textContent=new Date(r.observedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'（日本時間）取得・新品の代表価格';
      buy.href=url.href;offer.hidden=false;status.textContent='公式APIから取得しました。';
      expiry=r.observedAt+300000;timer=setTimeout(expire,Math.max(0,expiry-Date.now()));
    }catch{status.textContent='現在、価格を取得できません。Amazonの商品ページで最新価格をご確認ください。';}
    finally{refresh.disabled=false;}
  });
})();