(()=>{
'use strict';
const $=id=>document.getElementById(id);
const form=$('fit-form');
if(form){
 const data=JSON.parse($('fit-data').textContent),category=$('fit-category'),result=$('fit-results'),msg=$('fit-message'),compare=$('fit-compare');
 const dims=['width','depth','height'];let chosen=new Set(),validRows=[];
 const clear=()=>{chosen.clear();validRows=[];result.replaceChildren();msg.textContent='';compare.hidden=true;compare.disabled=true};
 form.addEventListener('reset',clear);
 form.addEventListener('input',clear);
 category.addEventListener('change',clear);
 form.addEventListener('submit',e=>{
  e.preventDefault();clear();if(!form.reportValidity())return;
  const space=dims.map(k=>Number($('fit-'+k).value)),margin=dims.map(k=>Number($('fit-margin-'+k).value)),limits=space.map((v,i)=>v-margin[i]);
  if(limits.some(v=>v<=0)){msg.textContent='余裕を差し引くと有効寸法が0以下です。入力を確認してください。';return}
  const rows=data[category.value]||[];
  validRows=rows.filter(p=>dims.every((k,i)=>Number.isFinite(p.facts[k])&&p.facts[k]<=limits[i]));
  msg.textContent=validRows.length+' / '+rows.length+'製品が入力寸法内（設置可否は未確認）';
  if(!validRows.length){result.textContent='寸法内の候補がありません。設置場所・余裕の入力を確認してください。';return}
  const list=document.createElement('div');list.className='bt-result-list';
  validRows.forEach(p=>{
   const card=document.createElement('article'),a=document.createElement('a'),detail=document.createElement('p'),label=document.createElement('label'),cb=document.createElement('input');
   a.href=p.url;a.textContent=p.name;
   detail.textContent=dims.map((k,i)=>['幅','奥行','高さ'][i]+' '+p.facts[k]+'mm（残り '+(limits[i]-p.facts[k])+'mm）').join(' ／ ');
   cb.type='checkbox';cb.addEventListener('change',()=>{if(cb.checked){if(chosen.size===3){cb.checked=false;return}chosen.add(p.id)}else chosen.delete(p.id);compare.disabled=chosen.size<2;list.querySelectorAll('input').forEach(el=>{el.disabled=chosen.size===3&&!el.checked})});
   label.append(cb,document.createTextNode(' 比較に追加'));card.append(a,detail,label);list.append(card);
  });result.append(list);compare.hidden=false;
 });
 compare.addEventListener('click',()=>{if(chosen.size>=2&&chosen.size<=3)location.assign('/'+category.value+'/?compare='+encodeURIComponent([...chosen].join(',')))});
}
const num=(form,k)=>Number(form.elements.namedItem(k).value);
const fmt=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:2});
for(const f of document.querySelectorAll('[data-calculator]')){
 const out=f.querySelector('output');f.addEventListener('input',()=>{out.textContent=''});
 f.addEventListener('submit',e=>{e.preventDefault();if(!f.reportValidity())return;const n=k=>num(f,k);let v;
 switch(f.dataset.calculator){
 case 'electric':{const energy=n('watts')/1000*n('hours')*n('days');v='電力量 '+fmt(energy)+' kWh ／ 電気代の目安 '+fmt(energy*n('rate'))+' 円';break}
 case 'battery':v='充電回数の目安 '+fmt(n('battery')*n('efficiency')/100/n('device'))+' 回';break;
 case 'budget':{const total=n('fridge')+n('washer')+n('other')+n('fees'),delta=n('budget')-total;v='合計 '+fmt(total)+' 円 ／ '+(delta>=0?'予算残り ':'予算超過 ')+fmt(Math.abs(delta))+' 円';break}
 case 'tv':{const diagonal=n('size')*2.54,wide=diagonal*16/Math.hypot(16,9),high=diagonal*9/Math.hypot(16,9);v='画面の横幅 約'+fmt(wide)+' cm ／ 高さ 約'+fmt(high)+' cm ／ 視聴距離は画面高さの約'+fmt(n('distance')/high)+'倍';break}
 default:return;
 }out.textContent=v});
}
})();