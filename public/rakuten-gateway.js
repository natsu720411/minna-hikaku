(() => {
  'use strict';
  const name = (new URLSearchParams(location.search).get('q')||'').trim().slice(0,120);
  const status = document.getElementById('rakuten-status');
  const desc = document.getElementById('rakuten-help');
  const product = document.getElementById('rakuten-product');
  const retry = document.getElementById('rakuten-retry');
  if (!status || !desc || !product || !retry) return;
  product.textContent=name||'商品名が指定されていません';
  // Only recover to a known internal category. Never redirect to an unverified listing.
  const recovery=document.createElement('p');
  recovery.hidden=true;
  retry.after(recovery);
  let catalogue, reported=false;
  const report=(outcome)=>{
    if(reported)return;
    const send=()=>window.minnaTrack?.('rakuten_lookup_result',{outcome});
    if(typeof window.minnaTrack==='function')send();
    else window.addEventListener('load',send,{once:true});
    reported=true;
  };
  const offerAlternatives=async()=>{
    recovery.hidden=false;
    const link=document.createElement('a');
    link.textContent='ほかの商品を比較する';
    link.href='/compare/';
    recovery.replaceChildren(link);
    try{
      catalogue ||= fetch('/product-catalog.json').then(r=>r.json());
      const row=(await catalogue).find(x=>x.name===name);
      if(row && /^[a-z0-9-]+$/.test(row.category)){
        link.href='/'+row.category+'/';
        link.textContent=row.categoryName+'のほかの候補を見る';
        if(row.url==='/'+row.category+'/products/'+row.id+'/'&&/^[a-z0-9-]+$/.test(row.id)){
          const detail=document.createElement('a');
          detail.href=row.url;
          detail.textContent='元の商品の仕様とほかの販売先を確認';
          recovery.prepend(detail,document.createElement('br'));
          if(navigator.clipboard?.writeText){
            const copy=document.createElement('button');
            copy.type='button';copy.textContent='商品名をコピー';
            copy.onclick=async()=>{
              try{await navigator.clipboard.writeText(row.name);copy.textContent='コピーしました'}
              catch{copy.textContent='上の商品名を選択してコピーしてください'}
            };
            recovery.append(document.createElement('br'),copy);
          }
        }
      }
    }catch{}
  };
  let working = false;
  const check = async () => {
    if (working || !name) return;
    const lookup=window.minnaRakutenMediaLookup;
    if (typeof lookup!=='function') {
      status.textContent='楽天の照合機能を読み込めませんでした';
      desc.textContent='通信状況を確認してから再読み込みしてください。';
      retry.hidden=false;
      return;
    }
    working=true;
    recovery.hidden=true;
    retry.hidden=true;
    status.textContent='楽天の正規アフィリエイトURLを確認しています…';
    desc.textContent='商品名と型番が一致する販売ページだけを開きます。';
    try {
      const result=await lookup(name);
      let affiliate=null;
      try {
        const url=new URL(result?.affiliateUrl||'');
        if(result?.provider==='rakuten' && result?.isAffiliate===true &&
           url.protocol==='https:' && url.hostname==='hb.afl.rakuten.co.jp') affiliate=url.toString();
      } catch {}
      if (affiliate) {
        report('verified');
        status.textContent='正規のアフィリエイトリンクを確認しました';
        desc.textContent='楽天市場に移動します。';
        location.replace(affiliate);
        return;
      }
      report('unconfirmed');
      status.textContent='該当する楽天の販売ページを確認できませんでした';
      void offerAlternatives();
      desc.textContent='型番違いや付属品を避けるため、自動で移動しません。再試行するか、ほかの候補を確認できます。';
    } catch {
      void offerAlternatives();
      status.textContent='楽天の照合中に通信エラーが発生しました';
      desc.textContent='しばらくしてから再試行してください。';
    } finally { working=false;retry.hidden=false; }
  };
  retry.addEventListener('click',check);
  if(name)check();
  else {status.textContent='商品を指定してください';desc.textContent='比較サイトの商品ページから楽天リンクを選択してください。'}
})();
