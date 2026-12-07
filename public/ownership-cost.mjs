export function compareOwnership(years, aPrice, aAnnual, bPrice, bAnnual) {
  const costs=[aPrice,aAnnual,bPrice,bAnnual];
  if(!Number.isInteger(years)||years<1||years>20||costs.some(n=>!Number.isSafeInteger(n)||n<0||n>100000000))return null;
  const a=aPrice+years*aAnnual,b=bPrice+years*bAnnual;
  return {a,b,difference:Math.abs(a-b),cheaper:a===b?'same':a<b?'A':'B'};
}
if(typeof document!=='undefined'){
  const form=document.getElementById('ownership-cost-form'),out=document.getElementById('ownership-cost-result');
  if(form&&out){
    const yen=n=>n.toLocaleString('ja-JP')+'円';
    const empty='金額を入力すると総費用と差額を表示します。';
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const data=new FormData(form),keys=['years','aPrice','aAnnual','bPrice','bAnnual'];
      const raw=keys.map(k=>String(data.get(k)??'').trim());
      const result=raw.some(v=>v==='')?null:compareOwnership(...raw.map(Number));
      out.textContent=!result?'有効な年数と金額を入力してください。':'A：'+yen(result.a)+' ／ B：'+yen(result.b)+' ／ '+(result.cheaper==='same'?'同額':result.cheaper+'が'+yen(result.difference)+'安い');
    });
    form.addEventListener('input',()=>{out.textContent=empty});
    form.addEventListener('reset',()=>{out.textContent=empty});
  }
}
