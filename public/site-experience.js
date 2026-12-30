(() => {
  'use strict';
  if (window.__minnaExperience) return;
  window.__minnaExperience = true;
  const FAV_KEY = 'minna-hikaku:favorites:v1';
  const $ = (s,root=document) => root.querySelector(s);
  const $$ = (s,root=document) => [...root.querySelectorAll(s)];
  const escapeHtml = (s='') => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = s => String(s||'').normalize('NFKC').toLocaleLowerCase('ja').replace(/\s+/g,' ').trim();
  const isProductUrl = url => /^\/[^/?#]+\/products\/[^/?#]+\/?$/.test(url||'');
  let cataloguePromise=null, catalogueFailed=false, cataloguePending=false;
  const PAGE_SIZE=40;
  let resultLimit=PAGE_SIZE;
  let missTimer, lastMiss='';

  const compact = value => clean(value).replace(/[\s\p{Pd}_・.／/]+/gu,'').replace(/([a-z0-9])ー(?=[a-z0-9])/g,'$1');
  const brandAliases={belkin:'ベルキン',soundcore:'サウンドコア',philips:'フィリップス',tiger:'タイガー',zojirushi:'象印',daikin:'ダイキン',irobot:'アイロボット',elecom:'エレコム',sony:'ソニー',apple:'アップル',anker:'アンカー',samsung:'サムスン',google:'グーグル',panasonic:'パナソニック',earfun:'イヤーファン',logicool:'ロジクール',bose:'ボーズ',sharp:'シャープ',toshiba:'東芝',xiaomi:'シャオミ',asus:'エイスース',lenovo:'レノボ',roborock:'ロボロック',ecovacs:'エコバックス',switchbot:'スイッチボット'};
  const aliases=Object.entries(brandAliases);
  const brandSearch=p=>{const brand=compact(p.brand),name=compact(p.name);return aliases.filter(([en,ja])=>brand===en||brand===ja||name.includes(en)||name.includes(ja)).flat().join(' ')};
  const catalogue = () => cataloguePromise ||= (cataloguePending=true, fetch('/product-catalog.json').then(r=>{
    if(!r.ok) throw new Error('Catalogue unavailable');
    return r.json();
  }).then(rows => {
    if(!Array.isArray(rows)) throw new Error('Invalid catalogue');
    const valid=rows.filter(p => isProductUrl(p.url) && p.name);
    if(!valid.length) throw new Error('Empty catalogue');
    catalogueFailed=false;
    return valid;
  }).catch(()=>{catalogueFailed=true;return []}).finally(()=>{cataloguePending=false}));
  const trackUX=(event,params={})=>{try{window.minnaTrack?.(event,{path:location.pathname,...params})}catch{}};
  const RECENT_KEY='minna-hikaku:recent:v1';
  const recentRead=()=>{try{const a=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]');return Array.isArray(a)?a.filter(p=>p&&isProductUrl(p.url)&&typeof p.name==='string').slice(0,20):[]}catch{return []}};
  const recentSave=p=>{try{localStorage.setItem(RECENT_KEY,JSON.stringify([p,...recentRead().filter(x=>x.url!==p.url)].slice(0,20)))}catch{}};
  const groups=[
    ['スマホ・オーディオ',['earphones','smartphones','smartwatches','tablets','mobile-batteries','chargers']],
    ['PC・周辺機器',['laptops','monitors','routers','mice','keyboards','external-ssds','webcams']],
    ['生活・調理家電',['cordless-vacuums','robot-vacuums','air-purifiers','rice-cookers','microwaves','dehumidifiers','toasters','kettles','electric-kettles']],
    ['美容・健康',['electric-toothbrushes','hair-dryers','electric-shavers','shavers']]
  ];
  const groupedOptions=rows=>{
    const cats=[...new Map(rows.map(p=>[p.category,p.categoryName])).entries()];
    const used=new Set(), option=([id,name])=>'<option value="'+escapeHtml(id)+'">'+escapeHtml(name)+'</option>';
    const html=groups.map(([label,ids])=>{const items=cats.filter(([id])=>ids.includes(id));items.forEach(([id])=>used.add(id));return items.length?'<optgroup label="'+escapeHtml(label)+'">'+items.map(option).join('')+'</optgroup>':''}).join('');
    const rest=cats.filter(([id])=>!used.has(id));return html+(rest.length?'<optgroup label="その他">'+rest.map(option).join('')+'</optgroup>':'');
  };
  let compareTray=[];
  const categoryOf=url=>url.split('/')[1];
  const updateTray=()=>{
    const tray=modal?.querySelector('.ux-selection');if(!tray)return;
    tray.hidden=!compareTray.length||!['search','favorites','recent'].includes(tab);
    tray.querySelector('.ux-selection-count').textContent=compareTray.length+'/3件：'+compareTray.map(p=>p.name).join(' ・ ');
    tray.querySelector('[data-ux-start-compare]').disabled=compareTray.length<2;
    modal.querySelectorAll('[data-ux-select]').forEach(b=>{const active=compareTray.some(p=>p.url===b.dataset.uxSelect);b.setAttribute('aria-pressed',String(active));b.textContent=active?'選択済み':'比較'});
  };
  const NOTE_KEY='minna-hikaku:favorite-notes:v1';
  const readNotes=()=>{try{const n=JSON.parse(localStorage.getItem(NOTE_KEY)||'{}');return n&&typeof n==='object'&&!Array.isArray(n)?n:{}}catch{return {}}};
  const saveNote=(url,value)=>{
    const valid=new Set(favRead().map(p=>p.url));if(!valid.has(url))return false;
    const next=Object.fromEntries(Object.entries(readNotes()).filter(([u,v])=>valid.has(u)&&typeof v==='string'));
    const note=String(value||'').trim().slice(0,300);if(note)next[url]=note;else delete next[url];
    try{localStorage.setItem(NOTE_KEY,JSON.stringify(next));return true}catch{return false}
  };
  const favRead=()=>{
    try {
      const rows=JSON.parse(localStorage.getItem(FAV_KEY)||'[]');
      return Array.isArray(rows) ? rows.filter(p => isProductUrl(p.url) && typeof p.name==='string').slice(0,60) : [];
    }catch{return []}
  };
  const favWrite=items=>{
    try{localStorage.setItem(FAV_KEY,JSON.stringify(items.slice(0,60)))}catch{announce('お気に入りを保存できませんでした');return false}
    window.dispatchEvent(new Event('minna:favorites-changed'));return true;
  };
  const toggleFav=(product)=>{
    const favs=favRead();
    const existing=favs.findIndex(p=>p.url===product.url);
    if(existing>=0)favs.splice(existing,1);
    else {
      if(favs.length>=60){announce('お気に入りは60件まで保存できます');return}
      favs.unshift({url:product.url,name:product.name,categoryName:product.categoryName||'',brand:product.brand||''});
    }
    if(!favWrite(favs))return;
    announce(existing>=0?'お気に入りから削除しました':'お気に入りに保存しました');
  };
  let modal=null,searchBox=null,resultBox=null,categorySelect=null,tab='search',launcher=null,updateCount=null,toastTimer=0;
  const announce = message=>{
    let toast=$('#ux-toast');
    if(!toast){toast=document.createElement('div');toast.id='ux-toast';toast.className='ux-toast';toast.setAttribute('role','status');document.body.append(toast)}
    toast.textContent=message;toast.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3000);
  };
  const updateCounter=()=>{if(updateCount)updateCount.textContent=String(favRead().length)};
  const updateFavButtons=()=>{
    const favs=new Set(favRead().map(p=>p.url));
    $$('.ux-fav-btn[data-url]').forEach(b=>{
      const saved=favs.has(b.dataset.url);
      b.textContent=saved?'★ 保存済み':'☆ 保存';
      b.setAttribute('aria-pressed',String(saved));
      b.title=saved?'お気に入りから削除':'お気に入りに保存';
    });
  };
  const buttonFor=(url,name,container,categoryName='')=>{
    if(!isProductUrl(url)||container.querySelector('.ux-fav-btn'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.className='ux-fav-btn';btn.dataset.url=url;btn.dataset.name=name;
    btn.dataset.categoryName=categoryName;
    container.append(btn);
    const saved=favRead().some(p=>p.url===url);
    btn.textContent=saved?'★ 保存済み':'☆ 保存';
    btn.setAttribute('aria-pressed',String(saved));
    btn.setAttribute('aria-label',name+'をお気に入りに'+(saved?'保存済み':'保存'));
  };
  const enhanceCards=()=>{
    $$('.rank-card,#list > article.card').forEach(card=>{
      if(card.querySelector('.ux-fav-btn,[data-react-favorite]'))return;
      const link=card.querySelector('a[href*="/products/"]');
      const url=link?.getAttribute('href')?.split(/[?#]/)[0]||'';
      const name=card.querySelector('h3')?.textContent?.trim()||'';
      const actions=card.querySelector('.rank-actions,.actions,.rank-links');
      if(url && name && actions) buttonFor(url,name,actions);
      // Show a concrete specification instead of presenting editorial points as test results.
      if(card.matches('#list > article.card') && !card.querySelector('.ux-evidence')) {
        const facts=$$('.specs span',card).map(n=>n.textContent.trim()).filter(Boolean);
        const brand=card.querySelector('.brand');
        if(facts.length && brand){
          const note=document.createElement('small');
          note.className='ux-evidence';note.textContent='仕様の確認ポイント：'+facts.slice(0,3).join('・')+'（相性点は編集上の目安）';
          card.querySelector('.legacy-product-content')?.append(note);
        }
      }
    });
  };
  const HISTORY_KEY='minna-hikaku:comparisons:v1';
  const historyRead=()=>{try{const a=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]');return Array.isArray(a)?a.filter(p=>p && typeof p.url==='string' && /^\/(?:[a-z0-9-]+\/)?\?compare=[a-z0-9,%_-]+(?:&[a-z0-9_%=-]+)*$/i.test(p.url) && Array.isArray(p.names) && p.names.every(n=>typeof n==='string')).slice(0,20):[]}catch{return []}};
  const historyWrite=items=>{try{localStorage.setItem(HISTORY_KEY,JSON.stringify(items.slice(0,20)))}catch{}};
  const remember=(url,names)=>{if(names.length<2)return;const key=url.split('?')[0]+'?'+new URLSearchParams(url.split('?')[1]).get('compare')?.split(',').sort().join(',');const rows=historyRead();if(rows[0]?.key===key)return;historyWrite([{key,url,names},...rows.filter(r=>r.key!==key)])};
  const compareHref=(category,ids)=> (category==='earphones'?'/':'/'+category+'/')+'?compare='+encodeURIComponent(ids.join(','));
  const enhanceDetailContents=(main,h1)=>{
    if(main.querySelector('.ux-detail-contents'))return;
    const headings=$$('h2',main).filter(h=>!h.closest('.ux-related,.ux-detail-compare,.site-category-nav,.site-trust-box')).slice(0,10);
    if(headings.length<3)return;
    const nav=document.createElement('nav');nav.className='ux-detail-contents';nav.setAttribute('aria-label','商品詳細の目次');
    const title=document.createElement('strong');title.textContent='このページの目次';nav.append(title);
    const list=document.createElement('ul');
    headings.forEach((heading,i)=>{
      if(!heading.id){let id='product-section-'+(i+1);while(document.getElementById(id))id+='-a';heading.id=id}
      const li=document.createElement('li'),a=document.createElement('a');a.href='#'+encodeURIComponent(heading.id);a.textContent=heading.textContent.trim();li.append(a);list.append(li);
    });nav.append(list);
    const lead=main.querySelector('.lead');(lead||h1).after(nav);
  };
  const enhanceSpecificationNotes=(main)=>{
    if(main.querySelector('.ux-specification-notes'))return;
    const rows=$$('table tr',main);
    const facts=[];
    for(const row of rows){
      const cells=[...row.cells];if(cells.length!==2)continue;
      const key=cells[0].textContent.trim(),value=cells[1].textContent.trim();
      if(!value||/^(未確認|未評価|不明|—|-)$/.test(value)||value.length>180)continue;
      if(/^(防水・防塵|防塵・防水|防水|防水性能|防水規格)$/.test(key)&&/IP(?:X|\d)\d/i.test(value)){
        facts.push({label:'水やほこりへの保護を確認',value,note:'使用条件とケース側の規格は取扱説明書で確認してください。水没や入浴への適合は断定できません。'});
      }else if(/^(公称再生時間|バッテリー|連続再生時間|再生時間)$/.test(key)&&/\d/.test(value)){
        facts.push({label:'利用時間の目安',value,note:'ANCや音量などの測定条件に注意し、必要な時間に足りるか判断してください。'});
      }else if(/^(対応コーデック|主な対応コーデック|Bluetoothコーデック)$/.test(key)){
        facts.push({label:'再生端末との組み合わせ',value,note:'イヤホンと端末の両方が対応しているか、併用条件も確認してください。'});
      }else if(/^(重量|本体重量|重さ|質量)$/.test(key)&&/\d/.test(value)){
        facts.push({label:'持ち運びや装着の確認',value,note:'本体のみか付属品込みかを確認してください。実際の使いやすさは個人差があります。'});
      }
      if(/^(容量|定格内容積|タンク容量|本体サイズ|外形寸法|設置寸法|幅|サイズ)$/.test(key)&&/\d/.test(value)){
        facts.push({label:'設置・収納時の注意',value,note:'扉やふたを開く範囲、配線や放熱用の空間も必要です。設置場所と搬入経路の両方を確認してください。'});
      }else if(/^(メモリ|RAM|ストレージ)$/.test(key)){
        facts.push({label:'購入する構成の確認',value,note:'同じシリーズでも容量で型番や価格が変わります。増設できない場合に備え、必要なソフトや保存データを含めて見積もってください。'});
      }else if(/^(充電出力|最大出力|出力ポート|USB出力)$/.test(key)){
        facts.push({label:'複数台を充電するときの注意',value,note:'単独接続時の最大値と複数ポート利用時の配分を区別し、ケーブル側の対応出力も確認してください。'});
      }
      if(facts.length>=4)break;
    }
    if(!facts.length)return;
    const section=document.createElement('section');section.className='ux-specification-notes';
    const heading=document.createElement('h2');heading.textContent='掲載仕様から分かる選び方・注意点';section.append(heading);
    const intro=document.createElement('p');intro.textContent='掲載値をもとに購入前の確認点を整理しています。実測による長所・短所や性能順位ではありません。';section.append(intro);
    const list=document.createElement('dl');for(const f of facts){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=f.label+'：'+f.value;dd.textContent=f.note;list.append(dt,dd)}section.append(list);
    const anchor=rows[0]?.closest('.table-scroll')||rows[0]?.closest('table');if(anchor)anchor.after(section);
  };
  const enhanceDetail=()=>{
    const url=location.pathname.replace(/\/?$/,'/');
    if(!isProductUrl(url))return;
    const main=$('.guide-main');
    const h1=$('h1',main||document);
    if(!main||!h1)return;
    enhanceDetailContents(main,h1);
    enhanceSpecificationNotes(main);
    if(!main.querySelector('.mn-detail-quick')){
      const quick=document.createElement('section');quick.className='mn-detail-quick';const title=document.createElement('h2');title.textContent='主な仕様';quick.append(title);
      const dl=document.createElement('dl');
      for(const row of [...main.querySelectorAll('table tbody tr')].filter(r=>r.cells.length===2).slice(0,4)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=row.cells[0].textContent.trim();dd.textContent=row.cells[1].textContent.trim();dl.append(dt,dd)}
      if(dl.children.length){quick.append(dl);const lead=main.querySelector('.lead');(lead||h1).after(quick)}
      const category=currentCategory();if(['refrigerators','washing-machines'].includes(category)){const a=document.createElement('a');a.href='/appliance-size-check/?category='+category;a.textContent='設置場所の寸法と比較する →';quick.append(a);if(!quick.isConnected)h1.after(quick)}
    }
    if(!main.querySelector('.ux-correction-link')){
      const report=document.createElement('details');report.className='ux-correction-link';
      const summary=document.createElement('summary');summary.textContent='掲載内容の訂正を提案する';
      const note=document.createElement('p');note.textContent='GitHubの公開Issueに移動します。ログインが必要です。氏名・連絡先など個人情報は記載しないでください。送信前に内容を確認できます。';
      const a=document.createElement('a');a.textContent='訂正内容を入力する（GitHub）';a.target='_blank';a.rel='noopener noreferrer';
      const url=new URL('https://github.com/natsu720411/minna-hikaku/issues/new');
      url.searchParams.set('title','掲載内容の訂正提案：'+h1.textContent.trim().slice(0,120));
      url.searchParams.set('body','対象ページ：'+location.origin+location.pathname+'\n\n訂正したい項目：\n\n現在の記載：\n\n正しい情報とメーカー公式URL：\n');
      a.href=url.href;report.append(summary,note,a);main.append(report);
    }
    let favSlot=main.querySelector('.ux-detail-fav');
    if(!favSlot){favSlot=document.createElement('div');favSlot.className='ux-detail-fav';h1.insertAdjacentElement('afterend',favSlot)}
    buttonFor(url,h1.textContent.trim(),favSlot);
    if(main.querySelector('.ux-related'))return;
    catalogue().then(rows=>{
      if(!main.isConnected||main.querySelector('.ux-related'))return;
      const current=rows.find(p=>p.url===url);
      if(!current)return;
      recentSave({url:current.url,name:current.name,categoryName:current.categoryName,brand:current.brand});
      const candidates=rows.filter(p=>p.category===current.category && p.url!==url);
      const terms=p=>new Set(clean(p.description).split(/[\s、。・／,.:：()（）]+/).filter(t=>t.length>=3));
      const base=terms(current);
      const features=p=>new Set(clean(p.description).match(/\d+(?:\.\d+)?\s*(?:mah|kg|gb|tb|wh|インチ|畳|時間|型|枚|合|w|l|g)(?![a-z])/g)?.map(compact)||[]);
      const needed=features(current);
      const score=p=>[...features(p)].filter(v=>needed.has(v)).length*5+Number(!!current.brand && p.brand===current.brand)*2+[...terms(p)].filter(t=>base.has(t)).length;
      const siblings=[...candidates].sort((a,b)=>score(b)-score(a)||a.name.localeCompare(b.name,'ja')).slice(0,4);
      if(!siblings.length)return;
      const section=document.createElement('section');
      section.className='ux-related';
      section.innerHTML='<h2>同じカテゴリの類似候補も比較</h2><p>同じカテゴリの商品から、容量・サイズなど掲載値の一致と、メーカーや説明の共通点から選んでいます。性能が近いことを保証するものではありません。</p><div class="ux-related-grid">'+siblings.map(p=>'<a href="'+escapeHtml(p.url)+'"><b>'+escapeHtml(p.name)+'</b><small>'+escapeHtml(p.brand||p.categoryName)+'　詳細を見る →</small></a>').join('')+'</div>';
      const chooser=document.createElement('div');chooser.className='ux-detail-compare';
      chooser.innerHTML='<h2>この商品と直接比較する</h2><label>比較相手を選択<select><option value="">商品を選ぶ</option>'+candidates.sort((a,b)=>a.name.localeCompare(b.name,'ja')).map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.name)+'</option>').join('')+'</select></label><button type="button" class="ux-fav-btn" disabled>2商品を比較 →</button>';
      const select=$('select',chooser), button=$('button',chooser);
      select.addEventListener('change',()=>{button.disabled=!select.value});
      button.addEventListener('click',()=>{const other=candidates.find(p=>p.id===select.value);if(!other)return;const href=compareHref(current.category,[current.id,other.id]);remember(href,[current.name,other.name]);location.assign(href)});
      const slot=main.querySelector('.ux-detail-fav');if(slot)slot.after(chooser);else main.append(chooser);main.append(section);
    });
  };
  const getCompare=()=>$('#compare:not([hidden])')||$('.compare-panel');
  // Summarize only the table values actually present; do not infer performance from specs.
  const summarizeComparison=(panel,table)=>{
    const head=table.tHead?.rows[0],count=head?.cells.length||0;
    let section=panel.querySelector('.ux-compare-summary');
    if(count<3){section?.remove();return}
    const unknown=v=>!v||/^(?:—|-|未確認|不明|公式で確認|販売店・公式で確認|価格未確認)$/.test(v);
    const differences=[],incomplete=[];
    for(const row of table.tBodies[0]?.rows||[]){
      if(row.cells.length!==count)continue;
      const key=row.cells[0].textContent.replace(/違いあり/g,'').trim();
      const values=[...row.cells].slice(1).map(c=>c.textContent.trim());
      if(values.some(unknown))incomplete.push(key);
      else if(new Set(values).size>1)differences.push([key,...values]);
    }
    const priceRow=differences.find(([key])=>/^(公式参考価格|公式掲載価格|掲載参考価格|掲載価格|参考価格|価格)$/.test(key));
    const prices=priceRow?.slice(1).map(parseReferenceYen)||[];
    const gap=prices.length===2&&prices.every(v=>v>0)?Math.abs(prices[0]-prices[1]):0;
    const decisive=differences.filter(([k])=>!/(?:価格|商品名|メーカー|画像|購入先|リンク|型番|公式サイト)/.test(k));
    const verdict=gap&&decisive.length?'掲載価格差は'+gap.toLocaleString('ja-JP')+'円。'+decisive.slice(0,2).map(([key])=>key).join('・')+'の違いが使い方に影響するかを確認しましょう。':'';
    const weight=decisive.find(([key,...v])=>/^(重量|本体重量|重さ|質量)$/.test(key)&&v.every(x=>/^約?\d+(?:\.\d+)?\s*(?:kg|g)$/.test(x)));
    const grams=weight?.slice(1).map(v=>parseFloat(v.replace(/^約/,''))*(v.endsWith('kg')?1000:1))||[];
    const light=grams.indexOf(Math.min(...grams));
    const labels=[...head.cells].slice(1).map(c=>c.textContent.trim());
    const choice=light>=0&&grams.lastIndexOf(grams[light])===light?'軽さ重視なら、掲載重量が最も軽い'+labels[light]+'（'+weight[light+1]+'）が候補です。':'';
    const signature=JSON.stringify([labels,differences,incomplete]);
    if(section?.dataset.signature===signature)return;
    if(!section){section=document.createElement('section');section.className='ux-compare-summary';const anchor=table.closest('.table-scroll')||table;anchor.before(section)}
    section.dataset.signature=signature;
    const rows=differences.slice(0,3).map(([key,...values])=>'<li><b>'+escapeHtml(key)+'</b>：'+values.map(escapeHtml).join(' ／ ')+'</li>').join('');
    section.innerHTML='<h3>比較結果の要点</h3>'+(choice?'<p>'+escapeHtml(choice)+'</p>':'')+(verdict?'<p><b>'+escapeHtml(verdict)+'</b></p>':'')+'<p>掲載表で異なる項目：'+differences.length+'件（未確認の項目は除く）</p>'+(rows?'<ul>'+rows+'</ul>':'<p>表示中の仕様では違いを判断できません。</p>')+(incomplete.length?'<p>要確認：'+incomplete.map(escapeHtml).join('、')+'</p>':'')+'<small>掲載値の比較であり、実機性能の優劣や購入の推奨を示すものではありません。</small>';
  };
  // Only catalogue-matched names can create purchase or replacement links.
  const enhanceCompareActions=(panel,table)=>{
    const names=[...(table.tHead?.rows[0]?.cells||[])].slice(1).map(c=>c.textContent.trim());
    let box=panel.querySelector('.ux-compare-actions');
    if(names.length<2){box?.remove();return}
    const category=currentCategory(),signature=JSON.stringify([category,names]);
    if(box?.dataset.signature===signature)return;
    if(!box){box=document.createElement('section');box.className='ux-compare-actions';(table.closest('.table-scroll')||table).after(box)}
    box.dataset.signature=signature;box.textContent='比較商品の購入先を確認中…';
    const slot=box;
    catalogue().then(rows=>{
      if(!slot.isConnected||slot.dataset.signature!==signature)return;
      const products=names.map(name=>rows.find(p=>p.category===category&&clean(p.name)===clean(name)));
      if(products.some(p=>!p)){slot.textContent='商品名を照合できないため購入先の案内を表示していません。';return}
      const ids=products.map(p=>p.id),candidates=rows.filter(p=>p.category===category&&!ids.includes(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
      slot.replaceChildren();
      const heading=document.createElement('h3');heading.textContent='比較した商品の販売先・入れ替え';slot.append(heading);
      const grid=document.createElement('div');grid.className='ux-compare-action-grid';
      products.forEach((p,i)=>{
        const card=document.createElement('div');card.className='ux-compare-action-card';
        const name=document.createElement('b');name.textContent=p.name;card.append(name);
        const links=document.createElement('div');links.className='ux-compare-action-links';
        const detail=document.createElement('a');detail.href=p.url;detail.textContent='商品詳細';
        const buy=document.createElement('a');buy.href='/rakuten/?q='+encodeURIComponent(p.name);buy.target='_blank';buy.rel='nofollow noopener noreferrer sponsored';buy.dataset.track='rakuten_click';buy.dataset.product=p.name;buy.dataset.category=category;buy.textContent='楽天のPRリンクを確認';
        const amazon=window.minnaAmazonLink?.(p.name,category,'comparison_table');
        links.append(detail);if(amazon)links.append(amazon);links.append(buy);buy.dataset.placement='comparison_table';card.append(links);
        if(candidates.length){
          const label=document.createElement('label');label.textContent='別の商品と入れ替える';
          const select=document.createElement('select');select.setAttribute('aria-label',p.name+'の入れ替え先');
          select.append(new Option('入れ替え先を選ぶ',''),...candidates.map(q=>new Option(q.name,q.id)));
          const button=document.createElement('button');button.type='button';button.dataset.uxReplace='1';button.disabled=true;button.textContent='入れ替えて比較';select.addEventListener('change',()=>{button.disabled=!select.value});
          button.addEventListener('click',()=>{
            if(!candidates.some(q=>q.id===select.value))return;
            const next=ids.map((id,k)=>k===i?select.value:id);
            const href=new URL(compareHref(category,next),location.origin);
            const previous=new URLSearchParams(location.search);
            for(const key of ['priority','budget'])if(previous.has(key))href.searchParams.set(key,previous.get(key));
            location.assign(href.pathname+href.search);
          });
          label.append(select);card.append(label,button);
        }
        const prices=window.minnaPriceCheck?.(p.name);if(prices)card.append(prices);
        grid.append(card);
      });slot.append(grid);
      const note=document.createElement('small');note.textContent='Amazon・楽天の検索結果では型番、色、仕様と最新価格を確認してください。入れ替えは新しい比較画面を開きます。';slot.append(note);
    });
  };
  const parseReferenceYen=v=>{const text=String(v||'').normalize('NFKC').trim();if(!/^(?:¥\s*[\d,]+|[\d,]+\s*円)$/.test(text))return null;const n=Number(text.replace(/[¥円,\s]/g,''));return Number.isSafeInteger(n)&&n>=0?n:null};
  const enhanceBudgetCompare=(panel,table)=>{
    let section=panel.querySelector('.ux-budget-compare');
    const names=[...(table.tHead?.rows[0]?.cells||[])].slice(1).map(c=>c.textContent.trim());
    if(names.length<2){section?.remove();return}
    const row=[...(table.tBodies[0]?.rows||[])].find(r=>/^(公式参考価格|公式掲載価格|掲載参考価格|参考価格|価格)$/.test(r.cells[0]?.textContent.replace(/違いあり/g,'').trim()));
    const prices=names.map((_,i)=>parseReferenceYen(row?.cells[i+1]?.textContent)),signature=JSON.stringify([names,prices]);
    if(section?.dataset.signature===signature)return;
    const prior=section?.querySelector('input[type="number"]')?.value||'';
    if(!section){section=document.createElement('section');section.className='ux-budget-compare';(table.closest('.table-scroll')||table).after(section)}
    section.dataset.signature=signature;
    section.innerHTML='<h3>予算との差額・購入予定額</h3><p>掲載参考価格から計算します。実売価格・送料は販売先で確認してください。</p><label>予算（円）<input type="number" min="0" max="100000000" step="1" inputmode="numeric" placeholder="例：30000"></label><div class="ux-budget-options"></div><p class="ux-budget-total" aria-live="polite"></p><small>複数購入する場合だけ商品をチェックしてください。</small>';
    const input=section.querySelector('input[type="number"]'),list=section.querySelector('.ux-budget-options'),total=section.querySelector('.ux-budget-total');input.value=prior;
    const entries=names.map((name,i)=>{const label=document.createElement('label'),check=document.createElement('input'),desc=document.createElement('span');check.type='checkbox';label.append(check,desc);list.append(label);return {check,desc,name,price:prices[i]}});
    const yen=n=>n.toLocaleString('ja-JP')+'円';
    const render=()=>{
      const b=input.value===''?null:Number(input.value),budget=Number.isSafeInteger(b)&&b>=0&&b<=100000000?b:null;
      entries.forEach(({desc,name,price})=>{desc.textContent=name+'：'+(price===null?'参考価格未確認':yen(price)+(budget===null?'':budget>=price?'（予算残り '+yen(budget-price)+'）':'（予算超過 '+yen(price-budget)+'）'))});
      const chosen=entries.filter(e=>e.check.checked),sum=chosen.reduce((n,e)=>n+(e.price??0),0);
      total.textContent=!chosen.length?'購入予定額：未選択':chosen.some(e=>e.price===null)?'購入予定額：価格未確認の商品を含みます':'購入予定額（参考）：'+yen(sum)+(budget===null?'':sum<=budget?' ／ 予算内':' ／ 予算超過');
    };
    input.addEventListener('input',render);entries.forEach(e=>e.check.addEventListener('change',render));render();
  };
  // Highlight only directly comparable single numbers, never infer which is better.
  const numericComparison=function numericComparison(values){
  const parsed=values.map(value=>{
    const match=String(value).normalize('NFKC').trim().match(/^(¥|￥)?\s*(-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(円|g|kg|mm|cm|m|mL|ml|L|W|kW|Wh|kWh|mAh|Ah|Hz|kHz|dB|%|時間|分|秒|GB|TB|インチ|畳|回|個)?$/);
    if(!match|| (match[1]&&match[3]&&match[3]!=='円'))return null;
    const valueNumber=Number(match[2].replace(/,/g,''));
    return Number.isFinite(valueNumber)?{n:valueNumber,unit:match[1]?'円':(match[3]||'')}:null;
  });
  if(parsed.length<2||parsed.some(p=>!p)||new Set(parsed.map(p=>p.unit)).size!==1)return null;
  const min=Math.min(...parsed.map(p=>p.n)),max=Math.max(...parsed.map(p=>p.n));
  return min===max?null:parsed.map(p=>p.n===min?'最小値':p.n===max?'最大値':'');
};
  const updateDifferences=()=>{
    const panel=getCompare();
    const table=panel?.querySelector('table');
    if(!table)return;
    const scroll=table.closest('.table-scroll');
    if(scroll&&!scroll.previousElementSibling?.classList.contains("ux-column-controls")&&!scroll.dataset.columnControls){
      scroll.dataset.columnControls='1';
      const controls=document.createElement('div');controls.className='ux-column-controls';
      for(const [label,direction] of [['← 前の商品',-1],['次の商品 →',1]]){
        const b=document.createElement('button');b.type='button';b.textContent=label;
        b.style.cssText='min-height:44px;margin:4px;padding:6px 12px;border:1px solid #ccd9e7;border-radius:10px;background:white;color:#185598';
        b.onclick=()=>scroll.scrollBy({left:direction*(table.tHead?.rows[0]?.cells[1]?.offsetWidth||180),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        controls.append(b);
      }
      scroll.before(controls);
      const refresh=()=>{controls.hidden=scroll.scrollWidth<=scroll.clientWidth+1;controls.firstChild.disabled=scroll.scrollLeft<1;controls.lastChild.disabled=scroll.scrollLeft+scroll.clientWidth>=scroll.scrollWidth-1};
      scroll.addEventListener('scroll',refresh,{passive:true});
      if(window.ResizeObserver){const ro=new ResizeObserver(refresh);ro.observe(scroll);ro.observe(table)}
      refresh();
    }
    if(scroll){scroll.setAttribute('tabindex','0');scroll.setAttribute('role','region');scroll.setAttribute('aria-label','商品比較表（横・縦にスクロールできます）')}
    $$('thead th',table).forEach(cell=>cell.setAttribute('scope','col'));
    summarizeComparison(panel,table);
    enhanceCompareActions(panel,table);
    enhanceBudgetCompare(panel,table);
    $$('tbody tr',table).forEach(row=>{
      const cells=[...row.cells].slice(1);
      if(cells.length<2)return;
      if(row.cells[0]?.tagName==='TH')row.cells[0].setAttribute('scope','row');
      else row.cells[0]?.setAttribute('role','rowheader');
      const numeric=numericComparison(cells.map(c=>c.textContent));
      cells.forEach((cell,i)=>{
        const existing=cell.querySelector(':scope > strong[data-ux-number]'), label=numeric?.[i]||'';
        if(existing && (!label||existing.dataset.uxNumber!==label)){existing.replaceWith(document.createTextNode(existing.textContent))}
        if(label&&!cell.firstElementChild){const strong=document.createElement('strong');strong.dataset.uxNumber=label;strong.title='掲載値の'+label+'（優劣を示すものではありません）';strong.textContent=cell.textContent;cell.replaceChildren(strong)}
      });
      const texts=cells.map(c=>clean(c.textContent));
      const varied=new Set(texts).size>1;
      row.classList.toggle('ux-different',varied);
      cells.forEach(c=>c.classList.toggle('ux-diff-cell',varied));
      if(varied && !row.cells[0].querySelector('.ux-diff-label')){
        const tag=document.createElement('span');tag.className='ux-diff-label';tag.textContent='違いあり';row.cells[0].append(tag);
      }else if(!varied){row.cells[0].querySelector('.ux-diff-label')?.remove()}
    });
    if(panel.id==='compare' && !panel.querySelector('[data-ux-differences]')){
      const label=document.createElement('label');label.className='ux-differences-control';label.innerHTML='<input type="checkbox" data-ux-differences> 違いがある項目だけ表示';
      table.closest('.table-scroll')?.before(label);
      label.addEventListener('change',()=>updateDifferences());
    }
    const diff=panel.querySelector('[data-ux-differences]');
    if(diff){const multi=(table.tHead?.rows[0]?.cells.length||0)>2;diff.disabled=!multi;$$('tbody tr',table).forEach(row=>{row.hidden=multi&&diff.checked&&!row.classList.contains('ux-different')})}
    const header=panel.querySelector('.compare-title,.summary,h2');
    if(header && !panel.querySelector('.ux-image-save')){
      const save=document.createElement('button');save.type='button';save.className='ux-share ux-image-save';save.textContent='比較表を画像保存';
      save.addEventListener('click',event=>{event.stopPropagation();saveTableImage(panel.querySelector('table'))});header.append(save);
    }
    if(header && !panel.querySelector('.ux-share:not(.ux-image-save)')){
      const btn=document.createElement('button');
      btn.className='ux-share';btn.type='button';btn.textContent='↗ この比較を共有';
      header.append(btn);
    }
  };
  const saveTableImage=async table=>{
    if(!table)return;
    const rows=[...table.rows].filter(r=>!r.hidden&&getComputedStyle(r).display!=='none').map(r=>[...r.cells].map(c=>{const clone=c.cloneNode(true);clone.querySelectorAll('.ux-diff-label').forEach(n=>n.remove());return clone.textContent.trim().replace(/\s+/g,' ')}));
    if(!rows.length)return;
    const cols=Math.max(...rows.map(r=>r.length));if(cols<2||cols>8||rows.length>80){announce('この表は画像保存の対象外です');return}
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
    if(document.fonts?.ready)await document.fonts.ready;
    const w=260,p=14,font=17,lh=25;ctx.font='bold '+font+'px sans-serif';
    const wrap=text=>{const lines=[];let line='';for(const c of Array.from(text.slice(0,600))){if(line&&ctx.measureText(line+c).width>w-p*2){lines.push(line);line=''}line+=c}if(line||!lines.length)lines.push(line);return lines};
    const cells=rows.map(r=>Array.from({length:cols},(_,i)=>wrap(r[i]||''))), heights=cells.map(r=>Math.max(...r.map(l=>l.length))*lh+p*2);
    const height=133+heights.reduce((a,b)=>a+b,0);if(height>12000){announce('表が長すぎます。違いだけ表示してお試しください');return}
    canvas.width=cols*w+40;canvas.height=height;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.font='bold 25px sans-serif';ctx.fillStyle='#173b6a';ctx.fillText('みんなの比較表',20,37);ctx.font='15px sans-serif';ctx.fillText('掲載情報・参考価格の比較（実測評価ではありません）',20,65);
    let y=85;cells.forEach((r,ri)=>{r.forEach((lines,ci)=>{const x=20+ci*w;ctx.fillStyle=ri===0?'#e1edfc':ri%2?'#f6f9fd':'#fff';ctx.fillRect(x,y,w,heights[ri]);ctx.strokeStyle='#d5e1ef';ctx.strokeRect(x,y,w,heights[ri]);ctx.fillStyle='#203650';ctx.font=(ri===0?'bold ':'')+font+'px sans-serif';lines.forEach((line,k)=>ctx.fillText(line,x+p,y+p+font+k*lh))});y+=heights[ri]});
    ctx.font='14px sans-serif';ctx.fillStyle='#53657a';ctx.fillText('minna-hikaku.vercel.app ｜ 購入前にメーカー・販売店で確認',20,y+30);
    canvas.toBlob(blob=>{if(!blob){announce('画像を作成できませんでした');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='minna-comparison.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);trackUX('comparison_image_save',{products:cols-1})},'image/png');
  };
  const selectedNames=()=>{
    const panel=getCompare(),row=panel?.querySelector('table thead tr');
    return row?[...row.cells].slice(1).map(c=>c.textContent.trim()).filter(Boolean):[];
  };
  const currentCategory=()=>location.pathname.split('/').filter(Boolean)[0]||'earphones';
  const compareShare=async()=>{
    const names=selectedNames();
    if(!names.length){announce('比較する商品を選択してください');return}
    const rows=await catalogue(),category=currentCategory();
    const ids=names.map(name=>rows.find(p=>p.category===category && clean(p.name)===clean(name))?.id);
    if(ids.some(x=>!x)){announce('この組み合わせは共有できません。商品詳細からご確認ください');return}
    const url=new URL(location.href);
    url.searchParams.set('compare',ids.join(','));
    const categoryCfg=window.COMPARISON_CONFIG;
    if(categoryCfg){
      const active=$('#priorityControls button.active');
      if(active?.dataset.key)url.searchParams.set('priority',active.dataset.key);
      const b=$('#budgetControls button.active');
      if(b?.dataset.value && b.dataset.value!=='none')url.searchParams.set('budget',b.dataset.value);else url.searchParams.delete('budget');
    }else if($('#results')?.dataset.uxPriority){
      url.searchParams.set('priority',$('#results').dataset.uxPriority);
      const budget=$('#results').dataset.uxBudget;
      if(budget && budget!=='Infinity')url.searchParams.set('budget',budget);
    }else if(getCompare()?.dataset.uxPriority){
      url.searchParams.set('priority',getCompare().dataset.uxPriority);
      const budget=getCompare().dataset.uxBudget;
      if(budget && budget!=='Infinity')url.searchParams.set('budget',budget);
    }
    try{
      if(navigator.share){await navigator.share({title:'みんなの比較表｜商品比較',url:url.toString()});return}
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.toString());announce('比較結果のURLをコピーしました');return}
    }catch(e){if(e.name==='AbortError')return}
    const input=document.createElement('textarea');input.value=url.toString();input.style.position='fixed';input.style.left='-9999px';
    document.body.append(input);input.select();const copied=document.execCommand('copy');input.remove();
    announce(copied?'比較結果のURLをコピーしました':'URLのコピーに失敗しました');
  };
  let lastCompared='';
  const saveCurrentComparison=()=>{
    const names=selectedNames();if(names.length<2){lastCompared='';return}
    const category=currentCategory(), signature=category+'|'+names.join('|');
    if(signature===lastCompared)return;lastCompared=signature;
    catalogue().then(rows=>{if(lastCompared!==signature)return;const ids=names.map(n=>rows.find(p=>p.category===category && clean(p.name)===clean(n))?.id);if(ids.every(Boolean))remember(compareHref(category,ids),names)});
  };
  const syncDock=()=>{
    if(!window.COMPARISON_CONFIG)return;
    const panel=$('#compare'),names=selectedNames();
    let dock=$('#ux-compare-dock');
    if(!dock){
      dock=document.createElement('div');dock.id='ux-compare-dock';dock.className='ux-compare-dock';
      dock.innerHTML='<strong class="ux-dock-count"></strong><div class="ux-dock-names"></div><button type="button" class="ux-dock-view">比較表を見る →</button><button type="button" class="ux-dock-clear">クリア</button>';
      document.body.append(dock);
      $('.ux-dock-view',dock).addEventListener('click',()=>panel?.scrollIntoView({behavior:'smooth',block:'start'}));
      $('.ux-dock-clear',dock).addEventListener('click',()=>$('#clearCompare')?.click());
    }
    dock.hidden=names.length===0;
    document.body.classList.toggle('ux-dock-present',names.length>0);
    if(!names.length)return;
    $('.ux-dock-count',dock).textContent='比較中 '+names.length+'/3';
    $('.ux-dock-names',dock).textContent=names.map(n=>n.length>22?n.slice(0,22)+'…':n).join(' ・ ');
  };
  const ensureLegacyShare=()=>{
    const dock=$('.compare-dock:not([hidden]),.compare-dock-generic:not([hidden])');
    if(dock && !dock.querySelector('.ux-share')){
      const box=dock.querySelector('.compare-dock-actions,.dock-actions')||dock;
      const btn=document.createElement('button');btn.type='button';btn.className='ux-share';btn.textContent='共有';box.append(btn);
    }
  };
  const THEME_KEY='minna-hikaku:theme:v1';
  const readTheme=()=>{try{return localStorage.getItem(THEME_KEY)==='dark'?'dark':'light'}catch{return 'light'}};
  const applyTheme=theme=>{
    document.documentElement.dataset.minnaTheme=theme;
    const button=$('#ux-theme-toggle');
    if(button){button.textContent=theme==='dark'?'☀':'☾';button.setAttribute('aria-pressed',String(theme==='dark'));button.title=theme==='dark'?'ライトモードに切替':'ダークモードに切替'}
  };
  const ensureLauncher=()=>{
    if(launcher)return;
    const holder=document.createElement('div');holder.className='ux-launcher';holder.setAttribute('aria-label','商品検索とお気に入り');
    holder.innerHTML='<a class="ux-mobile-home" href="/" aria-label="ホーム">⌂ ホーム</a><button type="button" id="ux-search-launch">⌕ 全商品を検索</button><button type="button" id="ux-history-launch">比較</button><button type="button" id="ux-fav-launch">☆ 保存 <span class="ux-fav-count">0</span></button><button type="button" id="ux-theme-toggle" aria-label="ダークモードを切り替える" aria-pressed="false">☾</button>';
    document.body.append(holder);launcher=holder;updateCount=$('.ux-fav-count',holder);updateCounter();
    $('#ux-search-launch').addEventListener('click',()=>openModal('search'));
    $('#ux-fav-launch').addEventListener('click',()=>openModal('favorites'));
    $('#ux-history-launch').addEventListener('click',()=>{const panel=getCompare();if(panel){panel.scrollIntoView({block:'start'});return}openModal('search')});
    applyTheme(readTheme());
    $('#ux-theme-toggle').addEventListener('click',()=>{
      const theme=document.documentElement.dataset.minnaTheme==='dark'?'light':'dark';
      try{localStorage.setItem(THEME_KEY,theme)}catch{}
      applyTheme(theme);
    });
    window.addEventListener('storage',e=>{if(e.key===THEME_KEY||e.key===null)applyTheme(readTheme())});
    window.minnaOpenFinder=()=>openModal('guide');
  };
  const ensureModal=()=>{
    if(modal)return;
    modal=document.createElement('div');modal.className='ux-modal';modal.hidden=true;
    modal.innerHTML='<div class="ux-modal-panel" role="dialog" aria-modal="true" aria-label="商品検索とお気に入り"><div class="ux-modal-head"><strong>全商品から探す</strong><button type="button" class="ux-modal-close" aria-label="閉じる">×</button></div><div class="ux-tabs"><button type="button" data-ux-tab="search">商品を検索</button><button type="button" data-ux-tab="favorites">お気に入り</button><button type="button" data-ux-tab="history">比較履歴</button><button type="button" data-ux-tab="recent">最近見た商品</button><button type="button" data-ux-tab="guide">商品選び</button><button type="button" data-ux-tab="upgrade">買い替え比較</button></div><div class="ux-search-filters"><input type="search" id="ux-search-input" placeholder="商品名・型番・メーカーで検索" aria-label="全商品を検索"><select id="ux-category-filter" aria-label="カテゴリを絞り込む"><option value="">すべてのカテゴリ</option></select><select id="ux-brand-filter" aria-label="メーカーを絞り込む"><option value="">すべてのメーカー</option></select></div><div class="ux-suggestions" aria-label="商品名・型番の検索候補" hidden></div><p class="ux-search-count" aria-live="polite"></p><div class="ux-selection" hidden><span class="ux-selection-count"></span><div><button type="button" data-ux-start-compare disabled>比較する →</button><button type="button" data-ux-clear-selection>解除</button></div></div><div class="ux-results"></div><p class="ux-modal-note">商品は公開済みの詳細ページから検索します。お気に入りはこのブラウザに保存されます。</p></div>';
    document.body.append(modal);searchBox=$('#ux-search-input',modal);resultBox=$('.ux-results',modal);categorySelect=$('#ux-category-filter',modal);
    $('.ux-modal-close',modal).addEventListener('click',closeModal);
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
    $$('.ux-tabs button',modal).forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.uxTab;renderModal();if(tab==='search')searchBox.focus()}));
    let searchTimer=0,trackTimer=0;
    const resetResults=()=>{resultLimit=PAGE_SIZE;resultBox.scrollTop=0;clearTimeout(searchTimer);searchTimer=setTimeout(renderModal,140);clearTimeout(trackTimer);trackTimer=setTimeout(()=>{if(!modal.hidden&&tab==='search')trackUX('finder_filter',{category:categorySelect.value||'all',has_query:!!searchBox.value.trim()})},800)};
    searchBox.addEventListener('input',resetResults);categorySelect.addEventListener('change',resetResults);$('#ux-brand-filter',modal).addEventListener('change',resetResults);
    modal.addEventListener('click',e=>{
      const memo=e.target.closest('[data-ux-note-save]');
      if(memo){announce(saveNote(memo.dataset.uxNoteSave,memo.parentElement.querySelector('textarea')?.value)?'メモを保存しました':'メモを保存できませんでした');return}
      const add=e.target.closest('[data-ux-select]');
      if(add){const url=add.dataset.uxSelect;if(!isProductUrl(url))return;const i=compareTray.findIndex(p=>p.url===url);
        if(i>=0)compareTray.splice(i,1);else{if(compareTray.length>=3){announce('最大3商品まで比較できます');return}if(compareTray.length&&categoryOf(compareTray[0].url)!==categoryOf(url)){announce('同じカテゴリの商品を選んでください');return}compareTray.push({url,name:add.dataset.uxSelectName})}updateTray();return}
      if(e.target.closest('[data-ux-clear-selection]')){compareTray=[];updateTray();return}
      if(e.target.closest('[data-ux-start-compare]')){
        if(compareTray.length<2)return;const ids=compareTray.map(p=>p.url.split('/')[3]),category=categoryOf(compareTray[0].url),href=compareHref(category,ids);
        remember(href,compareTray.map(p=>p.name));trackUX('finder_compare_start',{category,products:ids.length});location.assign(href);return}
      if(e.target.closest('[data-ux-recent-clear]')){try{localStorage.removeItem(RECENT_KEY)}catch{}renderModal();return}
      if(e.target.closest('[data-ux-history-clear]')){historyWrite([]);renderModal();return}
      if(e.target.closest('[data-ux-more]')){resultLimit+=PAGE_SIZE;renderModal();return}
      if(e.target.closest('[data-ux-retry]')){cataloguePromise=null;catalogueFailed=false;catalogue();renderModal();return}
      const b=e.target.closest('[data-ux-fav-url]');if(!b)return;
      const url=b.dataset.uxFavUrl;
      const product={url,name:b.dataset.uxName,categoryName:b.dataset.uxCategory,brand:b.dataset.uxBrand};
      toggleFav(product);
    });
  };
  let focusBefore=null;
  const openModal=which=>{
    ensureModal();tab=which;resultLimit=PAGE_SIZE;if(modal.hidden)focusBefore=document.activeElement;modal.hidden=false;
    document.body.classList.add('ux-modal-open');
    if(catalogueFailed){cataloguePromise=null;catalogueFailed=false}
    catalogue();
    trackUX('finder_open',{tab:which});renderModal();
    (which==='search'?searchBox:$('.ux-modal-close',modal)).focus();
    catalogue().then(rows=>{
      if(!modal.hidden){
        
        if(categorySelect.options.length<2)categorySelect.insertAdjacentHTML('beforeend',groupedOptions(rows));
        renderModal();
      }
    });
  };
  const closeModal=()=>{modal.hidden=true;document.body.classList.remove('ux-modal-open');thumbObserver?.disconnect();const restore=focusBefore?.isConnected?focusBefore:$('#ux-search-launch');focusBefore=null;restore?.focus?.()};
  const renderModal=()=>{
    if(!modal || modal.hidden)return;
    resultBox.removeAttribute('aria-busy');
    $$('.ux-tabs button',modal).forEach(b=>b.setAttribute('aria-selected',String(b.dataset.uxTab===tab)));
    $('.ux-search-filters',modal).hidden=tab!=='search';
    $('.ux-suggestions',modal).hidden=true;
    const box=$('.ux-search-count',modal);updateTray();
    if(tab==='upgrade'){
      box.textContent='今の製品と購入候補を比較する';
      if(resultBox.querySelector('.ux-upgrade-form'))return;
      resultBox.innerHTML='<p class="ux-empty">同じカテゴリから2商品を選択します。掲載仕様の比較であり、買い替えを推奨するものではありません。</p>';
      catalogue().then(rows=>{
        if(modal.hidden||tab!=='upgrade'||resultBox.querySelector('.ux-upgrade-form'))return;
        const form=document.createElement('div');form.className='ux-guide-select ux-upgrade-form';
        form.innerHTML='<label>カテゴリ<select aria-label="買い替えカテゴリ"><option value="">選択</option>'+groupedOptions(rows)+'</select></label><label>現在の商品<select aria-label="現在の商品" disabled><option value="">選択</option></select></label><label>購入候補<select aria-label="購入候補" disabled><option value="">選択</option></select></label><button type="button" disabled>買い替え候補を比較する →</button>';
        const [cat,old,next]=form.querySelectorAll('select'),go=form.querySelector('button');
        const set=(el,items)=>{el.replaceChildren(new Option('選択',''),...items.map(p=>new Option(p.name,p.id)));el.disabled=!items.length};
        const available=()=>rows.filter(p=>p.category===cat.value).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
        cat.addEventListener('change',()=>{set(old,available());set(next,[]);go.disabled=true});
        old.addEventListener('change',()=>{set(next,old.value?available().filter(p=>p.id!==old.value):[]);go.disabled=true});
        next.addEventListener('change',()=>{go.disabled=!old.value||!next.value||old.value===next.value});
        go.addEventListener('click',()=>{const items=available(),ids=[old.value,next.value];if(ids.some(id=>!items.some(p=>p.id===id))||ids[0]===ids[1])return;const href=compareHref(cat.value,ids);remember(href,ids.map(id=>items.find(p=>p.id===id).name));trackUX('finder_upgrade_start',{category:cat.value});location.assign(href)});
        resultBox.append(form);
      });return;
    }
    if(tab==='guide'){
      box.textContent='カテゴリを選び、予算と重視条件を決める';
      resultBox.innerHTML='<p class="ux-empty">既存の診断・条件比較へ案内します。価格未確認の商品は予算内と断定しません。</p>';
      catalogue().then(rows=>{if(modal.hidden||tab!=='guide'||resultBox.querySelector('.ux-guide-select'))return;
        const form=document.createElement('div');form.className='ux-guide-select';
        form.innerHTML='<label>1. 探したい商品<select aria-label="商品カテゴリ"><option value="">選択してください</option>'+groupedOptions(rows)+'</select></label><label>2. 予算<select aria-label="予算" disabled><option value="">カテゴリを選択</option></select></label><label>3. 重視条件<select aria-label="重視条件" disabled><option value="">カテゴリを選択</option></select></label><p class="ux-guide-status"></p><button type="button" disabled>条件比較へ進む →</button>';
        const [category,budget,priority]=form.querySelectorAll('select'),button=form.querySelector('button'),status=form.querySelector('.ux-guide-status');
        let generation=0,config=null;
        const setOptions=(el,options)=>{el.replaceChildren(...options.map(([value,label])=>new Option(label,value)))};
        category.addEventListener('change',async()=>{
          const request=++generation,key=category.value;config=null;button.disabled=true;budget.disabled=priority.disabled=true;
          if(!key){status.textContent='カテゴリを選んでください';return}
          status.textContent='条件を確認中…';
          if(key==='earphones'){
            config={budgets:[{value:null,label:'指定なし'},...[5000,10000,20000,30000,50000].map(n=>({value:n,label:n.toLocaleString('ja-JP')+'円以下'}))],priorities:[['sound','音質'],['noiseCancel','ノイズキャンセリング'],['battery','電池持ち'],['fit','装着感'],['mic','通話'],['water','防水'],['value','コスパ']].map(([key,label])=>({key,label}))};
          }else{
            try{const res=await fetch('/'+key+'/finder-options.json');if(!res.ok)throw Error();const data=await res.json();if(request!==generation)return;config=data;}catch{}
          }
          if(request!==generation)return;
          if(config&&Array.isArray(config.budgets)&&Array.isArray(config.priorities)){
            setOptions(budget,config.budgets.map(b=>[b.value??'',b.label]));setOptions(priority,config.priorities.map(p=>[p.key,p.label]));budget.disabled=priority.disabled=false;
            status.textContent='選んだ条件で候補を表示します。価格不明の商品は予算内と断定しません。';
          }else{status.textContent='このカテゴリの予算と重視条件は移動先で設定してください。'}
          button.disabled=false;
        });
        button.addEventListener('click',()=>{const key=category.value;if(!rows.some(p=>p.category===key))return;
          const params=new URLSearchParams();if(config){if(budget.value)params.set('budget',budget.value);if(priority.value)params.set('priority',priority.value);if(key==='earphones')params.set('finder','1')}
          trackUX('finder_guide_start',{category:key,conditions:!!config});
          location.assign((key==='earphones'?'/':'/'+key+'/')+(params.size?'?'+params.toString():'')+(key==='earphones'?'#quiz':''));
        });resultBox.append(form)});
      return;
    }
    if(tab==='recent'){
      const rows=recentRead();box.textContent='最近見た商品：'+rows.length+'件';
      resultBox.innerHTML=rows.length?rows.map(resultMarkup).join('')+'<button type="button" class="ux-fav-btn" data-ux-recent-clear>閲覧履歴を消去</button>':'<p class="ux-empty">商品詳細を見ると、ここに履歴が残ります。</p>';updateTray();hydrateSearchImages();return;
    }
    if(tab==='history'){
      const rows=historyRead();box.textContent='最近の比較：'+rows.length+'件';
      resultBox.innerHTML=rows.length?rows.map(p=>'<div class="ux-result"><div><small>保存した商品比較</small><a href="'+escapeHtml(p.url)+'">'+escapeHtml(p.names.join(' vs '))+'</a></div></div>').join('')+'<button type="button" class="ux-fav-btn" data-ux-history-clear>履歴を消去</button>':'<p class="ux-empty">2商品以上を比較すると履歴が保存されます。</p>';return;
    }
    if(tab==='favorites'){
      const favs=favRead();box.textContent='保存済み：'+favs.length+'件';
      resultBox.innerHTML=favs.length?favs.map(p=>resultMarkup(p,true)).join(''):'<p class="ux-empty">保存した商品はありません。商品カードの「☆ 保存」で登録できます。</p>';
      updateTray();hydrateSearchImages();
      return;
    }
    if(!cataloguePromise)catalogue();
    if(cataloguePending){box.textContent='検索データを読み込み中…';resultBox.innerHTML='';resultBox.setAttribute('aria-busy','true')}
    catalogue().then(rows=>{
      if(modal.hidden||tab!=='search')return;
      resultBox.removeAttribute('aria-busy');
      if(catalogueFailed){box.textContent='商品データを取得できませんでした';resultBox.innerHTML='<p class="ux-empty">通信状況を確認して、もう一度お試しください。</p><button type="button" class="ux-fav-btn" data-ux-retry>再読み込み</button>';return}
      
      if(categorySelect.options.length<2)categorySelect.insertAdjacentHTML('beforeend',groupedOptions(rows));
      const needle=clean(searchBox.value), category=categorySelect.value;
      const bf=$('#ux-brand-filter',modal),oldBrand=bf.value,brands=[...new Set(rows.filter(p=>!category||p.category===category).map(p=>p.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja')),sig=JSON.stringify(brands);
      if(bf.dataset.signature!==sig){bf.replaceChildren(new Option('すべてのメーカー',''),...brands.map(b=>new Option(b,b)));bf.value=brands.includes(oldBrand)?oldBrand:'';bf.dataset.signature=sig}
      const tokens=needle.split(' ').filter(Boolean).map(compact).filter(Boolean);
      const match=rows.filter(p=>{
        if(category && p.category!==category)return false;
        if(bf.value&&p.brand!==bf.value)return false;
        const haystack=compact([p.name,p.id,p.brand,brandSearch(p),p.description,p.categoryName].join(' '));
        return tokens.every(t=>haystack.includes(t));
      });
      if(tokens.length){
        const rank=p=>{const name=compact(p.name),id=compact(p.id),q=compact(needle);return name===q||id===q?0:name.startsWith(q)||id.startsWith(q)?1:tokens.every(t=>name.includes(t)||id.includes(t))?2:3};
        match.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'ja'));
      }
      const suggestions=$('.ux-suggestions',modal);
      suggestions.replaceChildren();
      if(compact(needle).length>=2&&match.length){
        const title=document.createElement('small');title.textContent='商品名・型番の候補';suggestions.append(title);
        for(const p of match.filter(p=>tokens.every(t=>compact(p.name+' '+p.id).includes(t))).slice(0,5)){
          const button=document.createElement('button');button.type='button';button.textContent=p.name;
          button.addEventListener('click',()=>{searchBox.value=p.name;resultLimit=PAGE_SIZE;resultBox.scrollTop=0;renderModal();searchBox.focus()});
          suggestions.append(button);
        }
        suggestions.hidden=suggestions.children.length<2;
      }
      clearTimeout(missTimer);
      if(match.length || !tokens.length)lastMiss='';
      else {
        // Only send catalogue categories and coarse input properties. Never send the search string.
        const signature=JSON.stringify([needle,category,bf.value]);
        const recognized=rows.find(p=>p.brand&&compact(p.brand).length>=3&&compact(needle).includes(compact(p.brand)))?.brand;
        missTimer=setTimeout(()=>{
          if(modal.hidden||tab!=='search'||clean(searchBox.value)!==needle||lastMiss===signature)return;
          lastMiss=signature;
          trackUX('finder_no_results',{category:category||'all',brand:bf.value||recognized||'unknown',has_model_number:/[a-z]/i.test(needle)&&/\d/.test(needle),filtered:!!(category||bf.value)});
        },1000);
      }
      const shown=Math.min(resultLimit,match.length);
      const previousScroll=resultBox.scrollTop;
      box.textContent=match.length+'件の製品'+(shown<match.length?'（'+shown+'件表示）':'');
      resultBox.innerHTML=match.slice(0,shown).map(p=>resultMarkup(p)).join('')||'<p class="ux-empty">該当する商品がありません。型番やメーカー名で試してください。</p>';
      if(!match.length&&(category||bf.value||tokens.length>1)){
        const clear=!!(category||bf.value);
        const button=document.createElement('button');
        button.type='button';button.className='ux-fav-btn';button.dataset.retrySearch='1';
        button.textContent=clear?'絞り込みを解除して再検索':'型番・キーワードを一つに絞る';
        button.onclick=()=>{
          if(clear){categorySelect.value='';bf.value=''}
          else searchBox.value=tokens.find(t=>/\d/.test(t))||tokens[0];
          resultLimit=PAGE_SIZE;renderModal();searchBox.focus();
        };
        resultBox.append(button);
      }
      if(shown<match.length)resultBox.insertAdjacentHTML('beforeend','<button type="button" class="ux-fav-btn" data-ux-more>さらに'+Math.min(PAGE_SIZE,match.length-shown)+'件表示する（残り'+(match.length-shown)+'件）</button>');
      resultBox.scrollTop=previousScroll;
      updateTray();hydrateSearchImages();
    });
  };
  const resultMarkup=(p,withMemo=false)=>{
    const saved=favRead().some(f=>f.url===p.url);
    const amazon=window.minnaAmazonLink?.(p.name,p.category||categoryOf(p.url),'finder_'+tab);
    if(amazon)amazon.classList.add('ux-amazon-link');
    const memo=withMemo?'<details class="ux-note-edit"><summary>購入メモ</summary><label>自分用メモ（300文字まで）<textarea rows="2" maxlength="300">'+escapeHtml(readNotes()[p.url]||'')+'</textarea></label><button type="button" data-ux-note-save="'+escapeHtml(p.url)+'">メモを保存</button><small>このブラウザだけに保存します。</small></details>':'';
    return '<div class="ux-result"><div class="ux-result-photo" data-rakuten-name="'+escapeHtml(p.name)+'"><span aria-hidden="true">📦</span></div><div><small>'+escapeHtml(p.categoryName||'商品')+(p.brand?' ・ '+escapeHtml(p.brand):'')+'</small><a href="'+escapeHtml(p.url)+'">'+escapeHtml(p.name)+'</a><small>Amazon価格：販売ページで確認</small><small class="ux-result-price">楽天参考価格：未取得</small>'+(amazon?.outerHTML||'')+'<a class="ux-rakuten-link" href="/rakuten/?q='+encodeURIComponent(p.name)+'" target="_blank" rel="nofollow noopener noreferrer" data-track="rakuten_click" data-category="'+escapeHtml(p.category||categoryOf(p.url))+'" data-placement="finder_'+escapeHtml(tab)+'" data-product="'+escapeHtml(p.name)+'">楽天の販売先を確認（PR）</a>'+memo+'</div><button type="button" class="ux-select-btn" data-ux-select="'+escapeHtml(p.url)+'" data-ux-select-name="'+escapeHtml(p.name)+'" aria-pressed="false">比較</button><button type="button" data-ux-fav-url="'+escapeHtml(p.url)+'" data-ux-name="'+escapeHtml(p.name)+'" data-ux-category="'+escapeHtml(p.categoryName||'')+'" data-ux-brand="'+escapeHtml(p.brand||'')+'" aria-label="'+escapeHtml(p.name)+'のお気に入りを切り替える">'+(saved?'★':'☆')+'</button></div>';
  };
  // Lazily load Rakuten's original API images for visible search results only.
  let thumbObserver=null;
  const hydrateSearchImages=()=>{
    thumbObserver?.disconnect();
    thumbObserver=null;
    if(!modal || modal.hidden) return;
    if(typeof window.minnaRakutenMediaLookup !== 'function'){
      let script=document.querySelector('script[src="/product-media.js"]');
      if(!script){
        script=document.createElement('script');
        script.src='/product-media.js';
        script.defer=true;
        document.head.append(script);
      }
      script.addEventListener('load',()=>{if(modal && !modal.hidden)hydrateSearchImages()},{once:true});
      return;
    }
    if(typeof IntersectionObserver==='undefined')return;
    thumbObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        thumbObserver?.unobserve(entry.target);
        const visual=entry.target,name=visual.dataset.rakutenName;
        window.minnaRakutenMediaLookup(name).then(result=>{
          if(!visual.isConnected || !result || result.provider!=='rakuten')return;
          const price=Number(result.price),priceLabel=visual.closest('.ux-result')?.querySelector('.ux-result-price');
          if(priceLabel&&Number.isFinite(price)&&price>0){const date=Number(result.observedAt);priceLabel.textContent='楽天参考 ¥'+Math.round(price).toLocaleString('ja-JP')+(Number.isFinite(date)&&date>0?'（'+new Date(date).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'取得）':'（取得日時不明）')}
          if(!result.imageUrl)return;
          let url = null;
          try { const u = new URL(result.affiliateUrl || ''); if(result.isAffiliate === true && u.protocol === 'https:' && u.hostname === 'hb.afl.rakuten.co.jp') url = u.toString(); } catch (_) {}
          if (!url) url = '/rakuten/?q=' + encodeURIComponent(name);
          const merchant=visual.closest('.ux-result')?.querySelector('.ux-rakuten-link');
          if(merchant&&url.startsWith('https://hb.afl.rakuten.co.jp/')){merchant.href=url;merchant.rel='nofollow noopener noreferrer sponsored';merchant.dataset.affiliate='rakuten';merchant.textContent='楽天で見る（PR）'}
          const a=document.createElement('a');
          a.href=url;
          a.target='_blank';
          a.rel=url.startsWith('https://hb.afl.rakuten.co.jp/')?'nofollow noopener noreferrer sponsored':'noopener noreferrer';
          a.title='楽天で'+name+'の商品情報を見る';
          const img=document.createElement('img');
          img.alt=name+'の商品画像';
          img.loading='lazy';
          img.decoding='async';
          img.width=64;img.height=64;
          img.src=result.imageUrl;
          img.addEventListener('error',()=>{a.remove();visual.textContent='📦'},{once:true});
          a.append(img);
          visual.replaceChildren(a);
        }).catch(()=>{});
      }
    },{root:resultBox,rootMargin:'100px 0px'});
    $$('.ux-result-photo',resultBox).forEach(el=>thumbObserver.observe(el));
  };
  const applySharedLegacy=()=>{
    if(!['/smartphones/','/mobile-batteries/'].includes(location.pathname))return;
    if(document.documentElement.dataset.uxSharedRestore)return;
    document.documentElement.dataset.uxSharedRestore='1';
    const raw=new URLSearchParams(location.search).get('compare')||'';
    const ids=[...new Set(raw.split(',').filter(Boolean))].slice(0,3);
    if(ids.length && typeof window.toggle==='function') ids.forEach(id=>{
      const details=$$('.discovery-card[href*="/products/"],.product-title-link,[href*="/products/"]');
      if(details.some(n=>n.getAttribute('href')?.endsWith('/'+id+'/')))window.toggle(id);
    });
  };
  const run=()=>{
    enhanceCards();enhanceDetail();updateDifferences();syncDock();ensureLegacyShare();applySharedLegacy();saveCurrentComparison();
  };
  const init=()=>{
    ensureLauncher();
    const refreshFavorites=()=>{updateFavButtons();updateCounter();if(modal&&!modal.hidden){if(tab==='favorites')renderModal();else if(tab==='search'||tab==='recent'){const saved=new Set(favRead().map(p=>p.url));$$('[data-ux-fav-url]',modal).forEach(btn=>{btn.textContent=saved.has(btn.dataset.uxFavUrl)?'★':'☆';btn.setAttribute('aria-pressed',String(saved.has(btn.dataset.uxFavUrl)))})}}};
    window.addEventListener('minna:favorites-changed',refreshFavorites);
    window.addEventListener('storage',e=>{if(e.key===FAV_KEY||e.key===null)refreshFavorites()});
    document.addEventListener('click',event=>{
      const quick=event.target.closest('[data-minna-finder]');if(quick){openModal(['guide','upgrade'].includes(quick.dataset.minnaFinder)?quick.dataset.minnaFinder:'search');return}
      const fav=event.target.closest('.ux-fav-btn[data-url]');
      if(fav){toggleFav({url:fav.dataset.url,name:fav.dataset.name,categoryName:fav.dataset.categoryName});return}
      if(event.target.closest('.ux-share:not(.ux-image-save)')){compareShare();return}
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape' && modal && !modal.hidden)closeModal();
      if(event.key==='Tab' && modal && !modal.hidden){
        const focusable=$$('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled])',modal).filter(el=>el.getClientRects().length>0);
        if(focusable.length){const first=focusable[0],last=focusable[focusable.length-1];if(!modal.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus()}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
      }
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!event.altKey){
        event.preventDefault();openModal('search');
      }
    });
    let scheduled=false;
    const schedule=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;run()})};
    const observer=new MutationObserver(records=>{
      if(records.every(r=>r.target.nodeType===1 && r.target.closest?.('.ux-modal,.ux-related,.ux-launcher,.ux-toast,.ux-compare-dock,.ux-budget-compare,.ux-specification-notes,.ux-compare-actions')))return;
      schedule();
    });
    observer.observe(document.body,{subtree:true,childList:true});
    run();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
