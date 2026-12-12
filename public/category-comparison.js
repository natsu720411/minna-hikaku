(() => {
  const cfg = window.COMPARISON_CONFIG;
  if (!cfg) return;
  const $ = (s) => document.querySelector(s);
  const esc = (v='') => String(v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const yen = (v) => Number.isFinite(v) ? `¥${v.toLocaleString('ja-JP')}` : '公式で確認';
  const hasDetail = () => ['smartwatches','tablets','chargers','laptops','monitors','routers','electric-toothbrushes','hair-dryers','cordless-vacuums','robot-vacuums','air-purifiers','rice-cookers','mice','keyboards','external-ssds','microwaves','dehumidifiers'].includes(cfg.categoryKey);
  const imageIcons = {laptops:'💻',monitors:'🖥️',routers:'📶','electric-toothbrushes':'🪥','hair-dryers':'💨','cordless-vacuums':'🧹','robot-vacuums':'🤖','air-purifiers':'🌬️','rice-cookers':'🍚',mice:'🖱️',keyboards:'⌨️','external-ssds':'💾',microwaves:'🍳',dehumidifiers:'💧'};
  const imageIcon = imageIcons[cfg.categoryKey] || '📦';
  const detailUrl = (p) => `/${cfg.categoryKey}/products/${encodeURIComponent(p.id)}/`;
  const shareParams = new URLSearchParams(location.search);
  const shareBudget = Number(shareParams.get('budget'));
  const restoredBudget = shareParams.has('budget') && cfg.budgets.some(b => b.value === shareBudget) ? shareBudget : null;
  const sharePriority = shareParams.get('priority');
  const restoredPriority = cfg.priorities.some(p => p.key === sharePriority) ? sharePriority : (cfg.defaultPriority || cfg.priorities[0].key);
  const restoredSelected = [...new Set((shareParams.get('compare')||'').split(',').filter(id => cfg.products.some(p => p.id === id)))].slice(0,3);
  const state = { budget:restoredBudget, priority:restoredPriority, query:'', brand:cfg.products.some(p=>p.brand===shareParams.get('brand'))?shareParams.get('brand'):'all', sort:shareParams.get('sort')||'match', selected:restoredSelected, knownOnly:shareParams.get('known')==='1', row:'', view:'list' };
  try{const v=localStorage.getItem('minna-hikaku:list-view');if(['list','grid','compact'].includes(v))state.view=v}catch{}
  const mnNorm=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('ja').replace(/[\s\p{Pd}_]+/gu,'');
  const mnAliases={sony:'ソニー',apple:'アップル',anker:'アンカー',samsung:'サムスン',google:'グーグル',panasonic:'パナソニック',earfun:'イヤーファン',logicool:'ロジクール',elecom:'エレコム',bose:'ボーズ',sharp:'シャープ',toshiba:'東芝',xiaomi:'シャオミ',asus:'エイスース',lenovo:'レノボ',roborock:'ロボロック',ecovacs:'エコバックス',switchbot:'スイッチボット'};
  const mnSync=()=>{
    const u=new URL(location.href);
    for(const [k,v] of Object.entries({compare:state.selected.join(','),budget:state.budget,priority:state.priority,brand:state.brand==='all'?'':state.brand,sort:state.sort==='match'?'':state.sort,known:state.knownOnly?'1':''})){
      if(v===null||v==='')u.searchParams.delete(k);else u.searchParams.set(k,String(v));
    }
    if(u.href!==location.href)history.replaceState(history.state,'',u);
  };
  const budgetControls = $('#budgetControls');
  const priorityControls = $('#priorityControls');
  const searchInput = $('#searchInput');
  const brandFilter = $('#brandFilter');
  const sortSelect = $('#sortSelect');
  const list = $('#list');
  const conditionText = $('#conditionText');
  const toolsCount = $('#toolsCount');
  const compare = $('#compare');
  const compareHead = $('#compareHead');
  const compareBody = $('#compareBody');
  const compareCount = $('#compareCount');

  const mnBar=document.createElement('div');mnBar.className='mn-list-tools';
  mnBar.innerHTML='<label>一覧の表示<select aria-label="一覧の表示"><option value="list">標準</option><option value="compact">コンパクト</option><option value="grid">グリッド</option></select></label><label><input type="checkbox">参考価格がある商品だけ</label><p class="mn-active-filters" role="status"></p><p class="mn-compare-status" role="status"></p>';
  list.before(mnBar);const mnView=mnBar.querySelector('select'),mnKnown=mnBar.querySelector('input'),mnActive=mnBar.querySelector('.mn-active-filters'),mnStatus=mnBar.querySelector('.mn-compare-status');
  mnView.value=state.view;mnKnown.checked=state.knownOnly;
  mnView.addEventListener('change',()=>{state.view=mnView.value;try{localStorage.setItem('minna-hikaku:list-view',state.view)}catch{}renderList()});
  mnKnown.addEventListener('change',()=>{state.knownOnly=mnKnown.checked;renderList()});
  const mnPanel=document.createElement('div');mnPanel.className='mn-selected-controls';
  mnPanel.innerHTML='<div class="mn-selected-products"></div><label>商品を追加<select aria-label="比較商品を追加"><option value="">商品を選択</option></select></label><button type="button" class="mn-add-compare">追加</button><label>重視項目を先頭に<select aria-label="比較項目の並び順"><option value="">標準順</option></select></label><p class="mn-panel-status" role="status"></p>';
  compare.querySelector('.table-scroll').before(mnPanel);
  const mnPicker=mnPanel.querySelector('[aria-label="比較商品を追加"]'),mnRow=mnPanel.querySelector('[aria-label="比較項目の並び順"]');
  ['公式掲載価格',...(cfg.compareRows||[]).map(r=>r.label)].forEach(label=>mnRow.add(new Option(label,label)));
  mnPanel.querySelector('.mn-add-compare').addEventListener('click',()=>{if(mnPicker.value)toggle(mnPicker.value)});
  mnRow.addEventListener('change',()=>{state.row=mnRow.value;renderCompare()});
  const budgetLabel = () => cfg.budgets.find((b) => b.value === state.budget)?.label || '予算指定なし';
  const priorityLabel = () => cfg.priorities.find((p) => p.key === state.priority)?.label || '';
  const scoreProduct = (p) => {
    let total = 0, weight = 0;
    cfg.priorities.forEach(({key}) => {
      const w = key === state.priority ? 3 : 1;
      total += (p.scores[key] || 0) * w;
      weight += w;
    });
    return Math.round(total / Math.max(weight, 1));
  };
  const filtered = () => {
    const needle = state.query.trim().split(/\s+/).map(mnNorm).filter(Boolean);
    let items = cfg.products.filter((p) => {
      if (state.budget !== null && (!Number.isFinite(p.price) || p.price > state.budget)) return false;
      if (state.brand !== 'all' && p.brand !== state.brand) return false;
      if(state.knownOnly&&!Number.isFinite(p.price))return false;
      const hay=mnNorm([p.name,p.id,p.brand,mnAliases[mnNorm(p.brand)]||'',...(p.badges||[]),...Object.values(p.facts||{})].join(' '));
      return needle.every(t=>hay.includes(t));
    }).map((p) => ({...p, match:scoreProduct(p)}));
    if (state.sort === 'price-asc') items.sort((a,b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    else if (state.sort === 'price-desc') items.sort((a,b) => (b.price ?? -1) - (a.price ?? -1));
    else if (state.sort === 'name') items.sort((a,b) => a.name.localeCompare(b.name,'ja'));
    else if (state.sort !== 'match') {
      const spec = cfg.sorts?.find((s) => s.value === state.sort);
      if (spec?.key) items.sort((a,b) => (spec.direction === 'asc' ? 1 : -1) * ((Number(a.facts?.[spec.key]) || 0) - (Number(b.facts?.[spec.key]) || 0)));
    } else items.sort((a,b) => b.match - a.match);
    return items;
  };
  const tags = (p) => (p.badges || []).slice(0,4).map((x) => `<span>${esc(x)}</span>`).join('');
  const reason = (p) => {
    const confirmed = (cfg.compareRows||[]).map(r => {
      const value = p.facts?.[r.key];
      return value && !/仕様で確認|確認してください|未確認/.test(String(value)) ? r.label+'：'+String(value) : '';
    }).filter(Boolean).slice(0,2);
    const tags = (p.badges||[]).slice(0,2).join('・');
    return `重視条件：${priorityLabel()}。確認できる特徴：${confirmed.length ? confirmed.join('、') : (tags || 'メーカー公式情報で要確認')}。相性点は編集上の参考値であり、実機テストの評価ではありません。`;
  };
  const renderList = () => {
    const items = filtered();list.dataset.view=state.view;
    mnActive.textContent='適用中：'+[budgetLabel(),priorityLabel(),state.brand==='all'?'全メーカー':state.brand,state.knownOnly?'参考価格あり':'価格不明を含む',state.query?'検索：'+state.query:''].filter(Boolean).join(' ／ ');
    mnKnown.checked=state.knownOnly;mnSync();
    conditionText.textContent = `${budgetLabel()}・${priorityLabel()}重視`;
    toolsCount.textContent = `${items.length}/${cfg.products.length}${cfg.itemLabel}を表示`;
    if (!items.length) {
      list.innerHTML = '<div class="no-result"><b>条件に合う製品がありません</b><p>予算・メーカー・検索語を変更してください。</p><button type="button" data-reset-empty>すべての絞り込みを解除</button></div>';
      list.querySelector('[data-reset-empty]').addEventListener('click',()=>$('#clearTools')?.click());return;
    }
    list.innerHTML = items.map((p,i) => {
      const detail = hasDetail(p) ? `<a class="detail-link detail-mini" href="${esc(detailUrl(p))}">詳しく見る →</a>` : '';
      return `<article class="rank-card" data-id="${esc(p.id)}"><div class="rank-index"><span>${i+1}</span><small>位</small></div><div class="rank-main"><div class="big-product-icon catalog-product-visual" aria-label="商品画像。取得できないときはカテゴリのアイコンを表示"><span aria-hidden="true" class="catalog-fallback-icon">${imageIcon}</span><small>画像未取得</small></div><div class="rank-copy"><div class="brand-row"><span class="brand">${esc(p.brand)}</span><span class="verified-badge">✓ 公式情報を参照</span></div><h3>${hasDetail(p)?`<a class="product-title-link" href="${esc(detailUrl(p))}">${esc(p.name)}</a>`:esc(p.name)}</h3><div class="tag-row">${tags(p)}</div><p class="reason">${esc(reason(p))}</p><div class="rank-links">${detail}<a class="source-link" href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">メーカー公式で仕様を見る ↗</a></div></div></div><div class="match-box"><strong>${p.match}</strong><span>/100</span><small>条件との相性</small></div><div class="rank-actions"><button type="button" aria-pressed="${state.selected.includes(p.id)}" class="compare-btn${state.selected.includes(p.id)?' selected':''}" data-id="${esc(p.id)}">${state.selected.includes(p.id)?'✓ 比較中':'+ 比較する'}</button><div class="price">${yen(p.price)}<small>${Number.isFinite(p.price)?'公式掲載価格':'価格は公式で確認'}</small></div></div></article>`;
    }).join('');
    list.querySelectorAll('.compare-btn').forEach((btn) => btn.addEventListener('click', () => toggle(btn.dataset.id)));
  };
  const toggle = (id) => {
    if (state.selected.includes(id)) state.selected = state.selected.filter((x) => x !== id);
    else if (state.selected.length < 3&&cfg.products.some(p=>p.id===id)) state.selected.push(id);
    else {mnStatus.textContent='比較は最大3商品です。1商品外してから追加してください。';mnPanel.querySelector('.mn-panel-status').textContent=mnStatus.textContent;return}
    mnStatus.textContent='比較中 '+state.selected.length+'/3商品';renderList();renderCompare();
    const button=[...list.querySelectorAll('.compare-btn')].find(b=>b.dataset.id===id);if(document.activeElement===document.body)button?.focus({preventScroll:true});
  };
  const renderCompare = () => {
    const items = state.selected.map((id) => cfg.products.find((p) => p.id === id)).filter(Boolean);
    compare.hidden = !items.length;
    if (!items.length) return;
    compareCount.textContent = `${items.length}/3${cfg.itemLabel}`;
    mnPanel.querySelector('.mn-panel-status').textContent='比較中 '+items.length+'/3商品';
    const mnSelected=mnPanel.querySelector('.mn-selected-products');mnSelected.replaceChildren();
    for(const p of items){const b=document.createElement('button');b.type='button';b.textContent=p.name+' ×';b.setAttribute('aria-label',p.name+'を比較から外す');b.addEventListener('click',()=>toggle(p.id));mnSelected.append(b)}
    mnPicker.replaceChildren(new Option(items.length>=3?'1商品外すと追加できます':'商品を選択',''),...cfg.products.filter(p=>!state.selected.includes(p.id)).map(p=>new Option(p.name,p.id)));mnPicker.disabled=items.length>=3;mnPanel.querySelector('.mn-add-compare').disabled=items.length>=3;mnRow.value=state.row;
    compareHead.innerHTML = `<tr><th>比較項目</th>${items.map((p) => `<th>${hasDetail(p)?`<a href="${esc(detailUrl(p))}">${esc(p.name)}</a>`:esc(p.name)}</th>`).join('')}</tr>`;
    const rows = [{label:'公式掲載価格',render:(p)=>yen(p.price)}, ...(cfg.compareRows||[]).map((r) => ({label:r.label,render:(p)=>p.facts?.[r.key] ?? '—'}))];
    if(state.row)rows.sort((a,b)=>Number(b.label===state.row)-Number(a.label===state.row));
    compareBody.innerHTML = rows.map((r) => `<tr><td>${esc(r.label)}</td>${items.map((p) => `<td>${esc(r.render(p))}</td>`).join('')}</tr>`).join('');
  };
  const renderControls = () => {
    budgetControls.innerHTML = cfg.budgets.map((b) => `<button type="button" data-value="${b.value===null?'none':b.value}" aria-pressed="${state.budget===b.value}" class="${state.budget===b.value?'active':''}">${esc(b.label)}</button>`).join('');
    budgetControls.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.budget = b.dataset.value === 'none' ? null : Number(b.dataset.value); renderControls(); renderList(); }));
    priorityControls.innerHTML = cfg.priorities.map((p) => `<button type="button" data-key="${esc(p.key)}" aria-pressed="${state.priority===p.key}" class="${state.priority===p.key?'active':''}">${esc(p.label)}</button>`).join('');
    priorityControls.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.priority=b.dataset.key; renderControls(); renderList(); }));
  };
  const brands = [...new Set(cfg.products.map((p) => p.brand))].sort((a,b)=>a.localeCompare(b,'ja'));
  brandFilter.innerHTML = '<option value="all">すべてのメーカー</option>' + brands.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
  const priceOptions = cfg.products.some((p) => Number.isFinite(p.price)) ? '<option value="price-asc">価格が安い順</option><option value="price-desc">価格が高い順</option>' : '';
  sortSelect.innerHTML = '<option value="match">相性順</option>' + priceOptions + (cfg.sorts||[]).map((s) => `<option value="${esc(s.value)}">${esc(s.label)}</option>`).join('') + '<option value="name">商品名順</option>';
  brandFilter.value=state.brand;if(![...sortSelect.options].some(o=>o.value===state.sort))state.sort='match';sortSelect.value=state.sort;
  searchInput.addEventListener('input', () => { state.query=searchInput.value; renderList(); });
  brandFilter.addEventListener('change', () => { state.brand=brandFilter.value; renderList(); });
  sortSelect.addEventListener('change', () => { state.sort=sortSelect.value; renderList(); });
  $('#clearTools')?.addEventListener('click', () => { state.query='';state.brand='all';state.sort='match';state.budget=null;state.knownOnly=false;state.priority=cfg.defaultPriority || cfg.priorities[0].key;searchInput.value='';brandFilter.value='all';sortSelect.value='match';renderControls();renderList(); });
  $('#clearCompare')?.addEventListener('click', () => { state.selected=[];renderList();renderCompare(); });
  // Save/restore explicitly; URL-provided filters always remain authoritative at load.
  const savedKey='minna-hikaku:category-filters:v1:'+cfg.categoryKey;
  const controls=document.createElement('div');controls.className='generic-control-row saved-filter-controls';
  controls.innerHTML='<button type="button">条件を保存</button><button type="button">保存した条件を復元</button><button type="button">保存を削除</button><span role="status" aria-live="polite"></span>';
  const [save,restore,remove]=controls.querySelectorAll('button'),status=controls.querySelector('span');
  $('#sortSelect').parentElement.after(controls);
  save.addEventListener('click',()=>{try{localStorage.setItem(savedKey,JSON.stringify({budget:state.budget,priority:state.priority,query:state.query,brand:state.brand,sort:state.sort,knownOnly:state.knownOnly}));status.textContent='このブラウザに保存しました'}catch{status.textContent='保存できませんでした'}});
  restore.addEventListener('click',()=>{try{const s=JSON.parse(localStorage.getItem(savedKey)||'null');if(!s){status.textContent='保存した条件がありません';return}
    state.budget=cfg.budgets.some(b=>b.value===s.budget)?s.budget:null;
    state.priority=cfg.priorities.some(p=>p.key===s.priority)?s.priority:cfg.defaultPriority||cfg.priorities[0].key;
    state.query=typeof s.query==='string'?s.query.slice(0,120):'';state.knownOnly=s.knownOnly===true;
    state.brand=[...brandFilter.options].some(o=>o.value===s.brand)?s.brand:'all';
    state.sort=[...sortSelect.options].some(o=>o.value===s.sort)?s.sort:'match';
    searchInput.value=state.query;brandFilter.value=state.brand;sortSelect.value=state.sort;renderControls();renderList();status.textContent='保存した条件を復元しました';
  }catch{status.textContent='保存した条件を読み込めませんでした'}});
  remove.addEventListener('click',()=>{try{localStorage.removeItem(savedKey);status.textContent='保存した条件を削除しました'}catch{status.textContent='削除できませんでした'}});
  const mnOptional=document.createElement('details');mnOptional.className='mn-filter-more';mnOptional.open=true;
  const mnSummary=document.createElement('summary');mnSummary.textContent='予算・重視条件を設定';mnOptional.append(mnSummary);
  const mnFinder=budgetControls.closest('.generic-finder');if(mnFinder){mnFinder.append(mnOptional);mnOptional.append(budgetControls,priorityControls);if(matchMedia('(max-width:600px)').matches)mnOptional.open=false}
  renderControls(); renderList(); renderCompare();
})();