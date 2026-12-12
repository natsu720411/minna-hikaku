import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { earphones, criteria } from './data/earphones';
import { specOnlyEarphones } from './data/earphone-spec-additions.js';
const comparisonEarphones=[...earphones,...specOnlyEarphones];
import './style.css';
import './enhancements.css';
import './ux.css';

const LAST_UPDATED = '2026年10月3日';

const budgets = [
  { label: '5,000円以下', value: 5000 },
  { label: '10,000円以下', value: 10000 },
  { label: '20,000円以下', value: 20000 },
  { label: '30,000円以下', value: 30000 },
  { label: '50,000円以下', value: 50000 },
  { label: '予算は決めていない', value: Infinity },
];

const quickPresets = [
  { label: 'コスパ重視', icon: '💰', primary: 'value', budget: 20000 },
  { label: '通勤・通学', icon: '🚃', primary: 'noiseCancel', budget: 50000 },
  { label: '音質重視', icon: '🎵', primary: 'sound', budget: 50000 },
  { label: 'バッテリー重視', icon: '🔋', primary: 'battery', budget: 30000 },
  { label: '1万円以下', icon: '🏷️', primary: 'value', budget: 10000 },
  { label: '最新フラッグシップ', icon: '✨', primary: 'sound', budget: 50000 },
];

const initialWeights = criteria.reduce((acc, item) => ({ ...acc, [item.key]: 1 }), {});
const productPath = (id) => `/earphones/products/${id}/`;

function App() {
  const sharedParams = new URLSearchParams(window.location.search);
  const sharedIds = [...new Set((sharedParams.get('compare') || '').split(',').filter(id => comparisonEarphones.some(p=>p.id===id)))].slice(0,3);
  const [step, setStep] = useState(sharedIds.length || sharedParams.get('finder')==='1' ? 4 : 0);
  const [budget, setBudget] = useState(() => {
    const n = Number(sharedParams.get('budget'));
    return sharedParams.has('budget') && budgets.some(b=>b.value===n) ? n : Infinity;
  });
  const [primary, setPrimary] = useState(() => criteria.some(c=>c.key===sharedParams.get('priority')) ? sharedParams.get('priority') : 'value');
  const [weights, setWeights] = useState(initialWeights);
  const [selected, setSelected] = useState(sharedIds);
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('all');
  const [sort, setSort] = useState('match');
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [firstCompareRow,setFirstCompareRow]=useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const favoriteKey='minna-hikaku:favorites:v1';
  const readFavorites=()=>{
    try { const data=JSON.parse(localStorage.getItem(favoriteKey)||'[]');return Array.isArray(data)?data.filter(p=>p&&typeof p.url==='string'&&typeof p.name==='string'):[]; } catch {return [];}
  };
  const readFavoriteIds=()=>comparisonEarphones.filter(p=>readFavorites().some(f=>f.url===productPath(p.id))).map(p=>p.id);
  const [favorites, setFavorites] = useState(readFavoriteIds);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  useEffect(()=>{
    try {
      const old=JSON.parse(localStorage.getItem('minna-earphone-favorites')||'[]');
      if(Array.isArray(old)&&old.length){
        const current=readFavorites();
        for(const p of earphones.filter(p=>old.includes(p.id)))if(current.length<60&&!current.some(f=>f.url===productPath(p.id)))current.push({url:productPath(p.id),name:p.name,brand:p.brand,categoryName:'ワイヤレスイヤホン'});
        localStorage.setItem(favoriteKey,JSON.stringify(current));localStorage.removeItem('minna-earphone-favorites');
      }
    }catch{}
    const refresh=()=>setFavorites(readFavoriteIds());
    refresh();window.dispatchEvent(new Event('minna:favorites-changed'));
    window.addEventListener('minna:favorites-changed',refresh);
    window.addEventListener('storage',refresh);
    return()=>{window.removeEventListener('minna:favorites-changed',refresh);window.removeEventListener('storage',refresh)};
  },[]);
  const toggleFavorite = (id) => {
    const p=comparisonEarphones.find(p=>p.id===id);if(!p)return;
    let current=readFavorites(),url=productPath(id);
    if(current.some(f=>f.url===url))current=current.filter(f=>f.url!==url);
    else {if(current.length>=60){window.alert('お気に入りは60件まで保存できます');return;}current.unshift({url,name:p.name,brand:p.brand,categoryName:'ワイヤレスイヤホン'});}
    try {localStorage.setItem(favoriteKey,JSON.stringify(current));setFavorites(readFavoriteIds());window.dispatchEvent(new Event('minna:favorites-changed'));}catch{window.alert('お気に入りを保存できませんでした');}
  };
  const shareComparison = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('compare', selected.join(','));
    if(Number.isFinite(budget))url.searchParams.set('budget',String(budget));else url.searchParams.delete('budget');
    url.searchParams.set('priority', primary);
    try { await navigator.clipboard.writeText(url.toString()); setCopyStatus('比較リンクをコピーしました'); }
    catch { setCopyStatus('リンクをコピーできませんでした'); }
  };

  const brands = useMemo(() => [...new Set(earphones.map((item) => item.brand))].sort((a, b) => a.localeCompare(b, 'ja')), []);

  const baseRanking = useMemo(() => {
    const filtered = earphones.filter((item) => item.price <= budget);
    return filtered
      .map((item) => {
        let score = 0;
        let totalWeight = 0;
        criteria.forEach(({ key }) => {
          const base = weights[key] || 0;
          const weight = base + (key === primary ? 2 : 0);
          score += item.scores[key] * weight;
          totalWeight += weight;
        });
        return { ...item, match: Math.round(score / Math.max(totalWeight, 1)) };
      })
      .sort((a, b) => b.match - a.match);
  }, [budget, primary, weights]);

  const ranking = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('ja');
    const items = baseRanking.filter((item) => {
      const matchesText = !needle || `${item.name} ${item.brand} ${item.tags.join(' ')}`.toLocaleLowerCase('ja').includes(needle);
      const matchesBrand = brand === 'all' || item.brand === brand;
      return matchesText && matchesBrand && (!favoritesOnly || favorites.includes(item.id));
    });
    if (sort === 'price-asc') return [...items].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') return [...items].sort((a, b) => b.price - a.price);
    if (sort === 'name') return [...items].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
    return items;
  }, [baseRanking, query, brand, sort, favoritesOnly, favorites]);

  const primaryLabel = criteria.find((c) => c.key === primary)?.label;
  const budgetLabel = budgets.find((b) => b.value === budget)?.label || '予算は決めていない';

  const scrollTo = (selector) => {
    setTimeout(() => document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  const resetCatalogTools = () => {
    setQuery('');
    setBrand('all');
    setSort('match');
    setFavoritesOnly(false);
  };

  const showResults = () => {
    setStep(4);
    setSelected([]);
    resetCatalogTools();
    scrollTo('#results');
  };

  const startPreset = (preset) => {
    setPrimary(preset.primary);
    setBudget(preset.budget);
    setWeights(initialWeights);
    showResults();
  };

  const changeConditions = () => {
    setStep(1);
    setSelected([]);
    scrollTo('#quiz');
  };

  const toggleCompare = (id) => {
    if(!selected.includes(id)&&selected.length>=3){setCopyStatus('比較できるのは3商品までです。1商品外してから追加してください。');return}
    setCopyStatus('');
    setSelected((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  };

  const selectedItems = comparisonEarphones.filter((item) => selected.includes(item.id));
  const compareRows = [
    { label: '公式参考価格', value: (item) => `¥${item.price.toLocaleString()}` },
    { label: '音質スコア', value: (item) => item.scores ? `${item.scores.sound}点` : '未評価' },
    { label: 'ノイキャンスコア', value: (item) => item.scores ? `${item.scores.noiseCancel}点` : '未評価' },
    { label: 'バッテリー', value: (item) => item.batteryText || '未確認' },
    { label: '防水・防塵', value: (item) => item.waterRating || '未確認' },
    { label: 'コスパスコア', value: (item) => item.scores ? `${item.scores.value}点` : '未評価' },
  ];
  const unscored=specOnlyEarphones.filter(p=>p.price<=budget && (brand==='all'||brand===p.brand) && (!favoritesOnly||favorites.includes(p.id)) && (!query.trim()||[p.name,p.brand,...p.tags].join(' ').toLocaleLowerCase('ja').includes(query.trim().toLocaleLowerCase('ja'))));
  const filteredCompareRows = differencesOnly && selectedItems.length > 1
    ? compareRows.filter((row) => new Set(selectedItems.map(row.value)).size > 1)
    : compareRows;
  const visibleCompareRows=firstCompareRow?[...filteredCompareRows].sort((a,b)=>Number(b.label===firstCompareRow)-Number(a.label===firstCompareRow)):filteredCompareRows;
  const previewRanking = earphones
    .map((item) => ({ ...item, match: Math.round((item.scores.value * 3 + item.scores.sound + item.scores.noiseCancel) / 5) }))
    .sort((a, b) => b.match - a.match)
    .slice(0, 3);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#categories">カテゴリへスキップ</a>
      <header className="site-header">
        <a className="logo" href="#top" aria-label="みんなの比較表トップ"><span className="logo-mark">✓</span><span>みんなの比較表</span></a>
        <nav aria-label="メインナビゲーション"><a href="#categories">カテゴリ</a><a href="/compare/">比較一覧</a><a href="/buying-calculators/">計算ツール</a><a href="#method">比較基準</a></nav>
      </header>

      <main id="top">
        <section className="hero mn-home-hero" data-unified-home="1"><div className="hero-copy"><p className="mn-kicker">29カテゴリ・700商品</p><h1>あなたにぴったりの商品を見つけよう。</h1><p className="hero-text">家電・デジタル製品の価格、機能、サイズを、重視する条件から比較できます。</p><button type="button" className="mn-search-entry" data-minna-finder="search"><span aria-hidden="true">⌕</span> 商品名・メーカー・型番で検索 <span aria-hidden="true">→</span></button><div className="mn-home-actions"><button type="button" className="primary-btn" data-minna-finder="guide">条件から商品を探す</button><a href="/compare/">2製品の直接比較一覧 →</a></div><div className="trust-row"><span>✓ 登録不要</span><span>✓ メーカー公式情報を優先</span><span>✓ 最大3商品を比較</span></div></div></section>
        <section id="categories" className="home-guide-section mn-directory" aria-label="用途別カテゴリ" data-unified-home="1"><div className="home-guide-box"><h2>用途から比較カテゴリを探す</h2><h3>スマホ・音楽</h3><div className="home-guide-grid"><a href="/earphones/" data-track="category_click" data-category="earphones">イヤホン</a><a href="/over-ear-headphones/" data-track="category_click" data-category="over-ear-headphones">ヘッドホン</a><a href="/smartphones/" data-track="category_click" data-category="smartphones">スマートフォン</a><a href="/smartwatches/" data-track="category_click" data-category="smartwatches">スマートウォッチ</a><a href="/tablets/" data-track="category_click" data-category="tablets">タブレット</a><a href="/mobile-batteries/" data-track="category_click" data-category="mobile-batteries">モバイルバッテリー</a><a href="/chargers/" data-track="category_click" data-category="chargers">USB充電器</a></div><h3>パソコン・仕事</h3><div className="home-guide-grid"><a href="/laptops/" data-track="category_click" data-category="laptops">ノートPC</a><a href="/monitors/" data-track="category_click" data-category="monitors">PCモニター</a><a href="/routers/" data-track="category_click" data-category="routers">Wi-Fiルーター</a><a href="/mice/" data-track="category_click" data-category="mice">マウス</a><a href="/keyboards/" data-track="category_click" data-category="keyboards">キーボード</a><a href="/external-ssds/" data-track="category_click" data-category="external-ssds">外付けSSD</a><a href="/webcams/" data-track="category_click" data-category="webcams">Webカメラ</a></div><h3>料理・大型家電</h3><div className="home-guide-grid"><a href="/refrigerators/" data-track="category_click" data-category="refrigerators">冷蔵庫</a><a href="/washing-machines/" data-track="category_click" data-category="washing-machines">洗濯機</a><a href="/televisions/" data-track="category_click" data-category="televisions">テレビ</a><a href="/air-conditioners/" data-track="category_click" data-category="air-conditioners">エアコン</a><a href="/rice-cookers/" data-track="category_click" data-category="rice-cookers">炊飯器</a><a href="/microwaves/" data-track="category_click" data-category="microwaves">電子レンジ</a><a href="/toasters/" data-track="category_click" data-category="toasters">トースター</a><a href="/electric-kettles/" data-track="category_click" data-category="electric-kettles">電気ケトル</a></div><h3>掃除・美容・空気</h3><div className="home-guide-grid"><a href="/cordless-vacuums/" data-track="category_click" data-category="cordless-vacuums">コードレス掃除機</a><a href="/robot-vacuums/" data-track="category_click" data-category="robot-vacuums">ロボット掃除機</a><a href="/air-purifiers/" data-track="category_click" data-category="air-purifiers">空気清浄機</a><a href="/dehumidifiers/" data-track="category_click" data-category="dehumidifiers">除湿機</a><a href="/hair-dryers/" data-track="category_click" data-category="hair-dryers">ドライヤー</a><a href="/electric-toothbrushes/" data-track="category_click" data-category="electric-toothbrushes">電動歯ブラシ</a><a href="/electric-shavers/" data-track="category_click" data-category="electric-shavers">電動シェーバー</a></div><h3>購入前の確認ツール</h3><div className="home-guide-grid"><a href="/appliance-size-check/" data-track="category_click" data-category="appliance-size-check">家電の設置サイズ診断</a><a href="/buying-calculators/" data-track="category_click" data-category="buying-calculators">電気代・予算の計算</a></div></div></section>

        <section className="home-guide-section mn-purpose"><div className="home-guide-box"><h2>目的から探す</h2><div className="home-guide-grid"><a href="/appliance-size-check/">家電の設置サイズ診断 →</a><a href="/buying-calculators/">電気代・予算・充電回数を計算 →</a><button type="button" data-minna-finder="upgrade">買い替え候補を比較 →</button><button type="button" onClick={() => {setStep(1);scrollTo('#quiz');}}>イヤホンを3問で診断 →</button></div></div></section>
        <section id="popular" className="section"><div className="section-heading"><div><p className="eyebrow">POPULAR</p><h2>イヤホンを目的から選ぶ</h2></div><p>イヤホン専用の条件別診断です。</p></div><div className="preset-grid">{quickPresets.map((item) => <button type="button" className="preset-card" key={item.label} onClick={() => startPreset(item)}><span className="preset-icon">{item.icon}</span><span>{item.label}</span><b>→</b></button>)}</div></section>

        <section id="quiz" className="quiz-wrap">
          <div className="quiz-head"><div><p className="eyebrow">PERSONAL FINDER</p><h2>イヤホンを3問で診断</h2></div><div className="step-dots" aria-label="比較条件の進行状況">{[1,2,3].map((n) => <span key={n} className={step >= n ? 'active' : ''}>{n}</span>)}</div></div>
          {step === 0 && <div className="quiz-empty"><span>🎧</span><h3>比較を始める準備ができました</h3><p>たった3問で、あなた向けのランキングを作ります。</p><button type="button" className="primary-btn" onClick={() => setStep(1)}>スタート</button></div>}
          {step === 1 && <div className="question-card"><p className="question-number">QUESTION 1</p><h3>イヤホンの予算は？</h3><div className="choice-grid">{budgets.map((b) => <button type="button" key={b.label} aria-pressed={budget === b.value} className={budget === b.value ? 'choice active' : 'choice'} onClick={() => setBudget(b.value)}>{b.label}</button>)}</div><div className="quiz-actions"><button type="button" className="ghost-btn" onClick={() => setStep(0)}>戻る</button><button type="button" className="primary-btn" onClick={() => setStep(2)}>次へ →</button></div></div>}
          {step === 2 && <div className="question-card"><p className="question-number">QUESTION 2</p><h3>一番重視するポイントは？</h3><div className="criteria-grid">{criteria.map((c) => <button type="button" key={c.key} aria-pressed={primary === c.key} className={primary === c.key ? 'criterion active' : 'criterion'} onClick={() => setPrimary(c.key)}><span>{c.icon}</span><b>{c.label}</b></button>)}</div><div className="quiz-actions"><button type="button" className="ghost-btn" onClick={() => setStep(1)}>戻る</button><button type="button" className="primary-btn" onClick={() => setStep(3)}>次へ →</button></div></div>}
          {step === 3 && <div className="question-card"><p className="question-number">QUESTION 3</p><h3>ほかの条件も調整する</h3><p className="subcopy">重要度を0〜3で調整できます。迷ったらそのままでOK。</p><div className="weight-list">{criteria.map((c) => <div className="weight-row" key={c.key}><span>{c.icon} {c.label}</span><div className="weight-buttons">{[0,1,2,3].map((value) => <button type="button" key={value} aria-pressed={weights[c.key] === value} className={weights[c.key] === value ? 'active' : ''} onClick={() => setWeights((w) => ({ ...w, [c.key]: value }))}>{['不要','普通','重視','最重視'][value]}</button>)}</div></div>)}</div><div className="quiz-actions"><button type="button" className="ghost-btn" onClick={() => setStep(2)}>戻る</button><button type="button" className="primary-btn" onClick={showResults}>結果を見る →</button></div></div>}
        </section>

        {step === 4 && <section id="results" className="section results-section" data-ux-priority={primary} data-ux-budget={budget}>
          <div className="result-intro"><p className="eyebrow">YOUR RANKING</p><h2>あなたは「<span>{primaryLabel}重視</span>」タイプ</h2><p>公式公称スペックと編集スコアを、あなたが選んだ重要度で重み付けしています。相性点は絶対的な製品評価ではありません。</p><div className="result-summary"><span>{ranking.length}/{baseRanking.length}製品を表示</span><span>{budgetLabel}</span><button type="button" onClick={changeConditions}>条件を変更する</button></div></div>
          <div className="catalog-tools" aria-label="ランキングの絞り込みと並べ替え"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="商品名・メーカー・特徴で検索" aria-label="イヤホンを検索" /><select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="メーカーで絞り込み"><option value="all">すべてのメーカー</option>{brands.map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="並べ替え"><option value="match">相性順</option><option value="price-asc">価格が安い順</option><option value="price-desc">価格が高い順</option><option value="name">商品名順</option></select><label className="favorites-filter"><input type="checkbox" checked={favoritesOnly} onChange={(e) => setFavoritesOnly(e.target.checked)} /> ★ お気に入りのみ ({favorites.length})</label><button type="button" onClick={resetCatalogTools}>絞り込み解除</button><div className="tools-count">検索・メーカー・並べ替えを組み合わせて30機種から候補を絞れます。</div></div>
          <div className="ranking-list">
            {ranking.length ? ranking.map((item, index) => <article className="rank-card" key={item.id}><div className="rank-index"><span>{index + 1}</span><small>位</small></div><div className="big-product-icon">{item.accent}</div><div className="rank-main"><div className="brand-row"><span className="brand">{item.brand}</span><span className="verified-badge">✓ 公式仕様確認</span></div><h3><a className="product-title-link" href={productPath(item.id)}>{item.name}</a></h3><div className="tag-row">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><p className="reason">重視条件：{primaryLabel}。確認できる特徴：{item.tags.slice(0,2).join('・')}。{item.batteryText ? 'バッテリー：' + item.batteryText + '。' : ''}相性点は独自の編集指標です。</p><div className="rank-links"><a className="detail-link" href={productPath(item.id)}>詳しく見る →</a><a className="source-link" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceLabel}で仕様を見る ↗</a></div></div><div className="match-box"><strong>{item.match}</strong><span>/ 100</span><small>あなたとの相性</small></div><div className="rank-actions"><button type="button" aria-pressed={favorites.includes(item.id)} data-react-favorite="1" className="compare-btn" onClick={() => toggleFavorite(item.id)}>{favorites.includes(item.id) ? "★ 保存済み" : "☆ お気に入り"}</button><button type="button" aria-pressed={selected.includes(item.id)} className={selected.includes(item.id) ? 'compare-btn selected' : 'compare-btn'} onClick={() => toggleCompare(item.id)}>{selected.includes(item.id) ? '✓ 比較中' : '+ 比較する'}</button><div className="price">¥{item.price.toLocaleString()}<small>公式参考価格</small></div></div></article>) : <div className="no-result"><h3>条件に合う商品がありません</h3><p>検索語やメーカー、予算を変更してください。</p><button type="button" className="primary-btn" onClick={resetCatalogTools}>絞り込みを解除</button></div>}
          </div>
        </section>}

        {step === 4 && unscored.length>0 && <section className="section" aria-label="追加の仕様比較モデル"><h2>追加の仕様比較モデル</h2><p>公式仕様を確認した商品です。相性スコアは未評価のためランキングに含めず、比較表には追加できます。</p><div className="ranking-list">{unscored.map(item=><article key={item.id} className="rank-card"><div className="big-product-icon">{item.accent}</div><div className="rank-main"><h3><a href={productPath(item.id)}>{item.name}</a></h3><p>{item.batteryText}・{item.waterRating}</p><a href={productPath(item.id)}>公式仕様の詳細 →</a></div><div className="rank-actions"><button type="button" className="compare-btn" data-react-favorite="1" aria-pressed={favorites.includes(item.id)} onClick={()=>toggleFavorite(item.id)}>{favorites.includes(item.id)?'★ 保存済み':'☆ 保存'}</button><button type="button" className="compare-btn" aria-pressed={selected.includes(item.id)} onClick={()=>toggleCompare(item.id)}>{selected.includes(item.id)?'✓ 比較中':'+ 比較する'}</button><div className="price">¥{item.price.toLocaleString('ja-JP')}<small>掲載参考価格</small></div></div></article>)}</div></section>}
        {step === 4 && selectedItems.length > 0 && <section className="compare-panel" aria-label="選択した商品の比較表"><div className="compare-title"><div><p className="eyebrow">COMPARE</p><h2>選んだ商品を比較</h2></div><span>{selectedItems.length}/3商品</span></div><div className="mn-selected-products">{selectedItems.map(p=><button type="button" key={p.id} onClick={()=>toggleCompare(p.id)} aria-label={p.name+'を比較から外す'}>{p.name} ×</button>)}</div><div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',marginBottom:12}}><label style={{display:'flex',gap:7,alignItems:'center',cursor:'pointer'}}><input type="checkbox" checked={differencesOnly} disabled={selectedItems.length < 2} onChange={(e) => setDifferencesOnly(e.target.checked)} />違いがある項目だけ表示</label><label>重視項目を先頭に <select aria-label="比較項目の並び順" value={firstCompareRow} onChange={e=>setFirstCompareRow(e.target.value)}><option value="">標準順</option>{compareRows.map(r=><option key={r.label} value={r.label}>{r.label}</option>)}</select></label><button type="button" className="ghost-btn" onClick={shareComparison}>比較リンクをコピー</button><button type="button" className="ghost-btn" onClick={() => setSelected([])}>比較をクリア</button>{copyStatus && <span role="status">{copyStatus}</span>}</div><p style={{fontSize:12,color:'#53657e',marginBottom:10}}>表は左右にスクロールできます。スコアは独自の編集指標です。</p><div className="table-scroll" role="region" aria-label="商品比較表（横スクロール可能）" tabIndex={0}><table><thead><tr><th scope="col">比較項目</th>{selectedItems.map((item) => <th scope="col" key={item.id}><a className="compare-product-link" href={productPath(item.id)}>{item.name}</a></th>)}</tr></thead><tbody>{visibleCompareRows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th>{selectedItems.map((item) => <td key={item.id}>{row.value(item)}</td>)}</tr>)}</tbody></table></div>{visibleCompareRows.length === 0 && <p>選択した商品の比較項目に違いはありません。</p>}</section>}

        <details className="mn-more-guides" id="more-guides"><summary>目的別ガイド・直接比較をもっと見る</summary><div id="mn-guide-content">        <section className="home-guide-section"><div className="home-guide-box"><p className="eyebrow">EARPHONE GUIDES</p><h2>目的別イヤホンガイド</h2><p>予算や使い方が決まっている人は、目的別ページから候補を絞れます。</p><div className="home-guide-grid"><a href="/earphones/under-10000/">💰 1万円以下で選ぶ</a><a href="/earphones/under-20000/">🏷️ 2万円以下で選ぶ</a><a href="/earphones/noise-cancelling/">🔇 ノイキャン重視</a><a href="/earphones/open-ear/">👂 オープンイヤー</a><a href="/earphones/student/">🎓 大学生・通学向け</a><a href="/earphones/iphone/">🍎 iPhone向け</a><a href="/earphones/android/">🤖 Android向け</a><a href="/earphones/sports/">🏃 スポーツ・ジム向け</a><a href="/earphones/">📚 イヤホンガイド一覧</a></div></div></section>

        <section className="home-guide-section"><div className="home-guide-box"><p className="eyebrow">MOBILE BATTERY GUIDES</p><h2>目的別モバイルバッテリーガイド</h2><p>端末や充電方法、容量・重さから自分に合う候補へ移動できます。</p><div className="home-guide-grid"><a href="/mobile-batteries/iphone/">🍎 iPhone向け</a><a href="/mobile-batteries/qi2/">🧲 Qi2・マグネット</a><a href="/mobile-batteries/lightweight/">🪶 軽量モデル</a><a href="/mobile-batteries/10000mah/">🔋 10000mAh</a><a href="/mobile-batteries/laptop/">💻 ノートPC向け</a><a href="/mobile-batteries/under-10000/">💰 1万円以下</a><a href="/mobile-batteries/">📚 30製品を比較</a></div></div></section>

        <section className="home-guide-section"><div className="home-guide-box"><p className="eyebrow">SMARTPHONE GUIDES</p><h2>目的別スマートフォンガイド</h2><p>バッテリー、カメラ、ゲーム、価格など重視ポイントから候補を探せます。</p><div className="home-guide-grid"><a href="/smartphones/battery/">🔋 バッテリー重視</a><a href="/smartphones/camera/">📷 カメラ重視</a><a href="/smartphones/gaming/">🎮 ゲーム向け</a><a href="/smartphones/lightweight/">🪶 軽量モデル</a><a href="/smartphones/student/">🎓 大学生向け</a><a href="/smartphones/under-100000/">💰 10万円以下</a><a href="/smartphones/">📚 30機種を比較</a></div></div></section>

        <section className="home-guide-section"><div className="home-guide-box ux-home-quick"><h2>比較したい商品が決まっている？</h2><p>商品名検索、条件から探す、2製品の比較から選べます。</p><div className="ux-quick-actions"><button type="button" data-minna-finder="search">商品名・型番から検索</button><button type="button" data-minna-finder="guide">予算・重視条件から探す</button><a href="/compare/">全カテゴリの比較一覧 →</a></div></div></section>
</div></details>
        <section id="how" className="section how-section"><div className="section-heading"><div><p className="eyebrow">HOW IT WORKS</p><h2>比較の仕組み</h2></div></div><div className="how-grid"><div><span>01</span><h3>予算を決める</h3><p>候補を予算内の商品に絞り込みます。</p></div><div><span>02</span><h3>重視ポイントを選ぶ</h3><p>あなたが大事にする項目の比重を高くします。</p></div><div><span>03</span><h3>相性順に並べる</h3><p>条件ごとのスコアから、あなた向けの順番を作ります。</p></div></div></section>
        <section id="method" className="section method-section"><div className="section-heading"><div><p className="eyebrow">METHODOLOGY</p><h2>比較基準について</h2></div><p>最終更新：{LAST_UPDATED}</p></div><div className="method-grid"><div><span>公式データ</span><h3>価格・バッテリー・防水</h3><p>メーカー公式サイトに掲載されている公称値を優先して確認しています。価格はセール等で変動する場合があります。</p></div><div><span>編集スコア</span><h3>音質・ANC・装着感など</h3><p>比較しやすいよう100点満点の編集スコアに整理しています。メーカー公式の採点ではありません。</p></div><div><span>ランキング</span><h3>あなたの条件で重み付け</h3><p>選んだ重要度に応じて各スコアの比重を変えます。広告掲載の有無で相性点を変えない設計です。</p></div></div></section>
        <section className="section faq-section"><div className="section-heading"><div><p className="eyebrow">FAQ</p><h2>よくある質問</h2></div></div><div className="faq-list"><details><summary>相性点は商品の絶対評価ですか？</summary><p>いいえ。あなたが選んだ重視ポイントとの相性を表す点数です。同じ商品でも条件によって点数や順位が変わります。</p></details><details><summary>表示価格は実際の販売価格と同じですか？</summary><p>メーカー公式サイトの参考価格を基準にしていますが、セールや販売店によって実売価格は変動します。購入前に販売先で最新価格を確認してください。</p></details><details><summary>ランキングは広告で変わりますか？</summary><p>相性点の計算には広告掲載の有無を使いません。将来アフィリエイトリンクを設置する場合も、ランキング計算とは分離します。</p></details></div></section>
      </main>

      {step === 4 && selectedItems.length > 0 && <div className="compare-dock" role="region" aria-label="比較中の商品" aria-live="polite"><div className="compare-dock-count"><strong>{selectedItems.length}</strong><small>/ 3</small></div><div className="compare-dock-main"><b>比較する商品を選択中</b><div className="compare-dock-chips">{selectedItems.map((item) => <span key={item.id}>{item.name}</span>)}</div></div><div className="compare-dock-actions"><button type="button" className="compare-dock-view" onClick={() => scrollTo('.compare-panel')}>比較表を見る</button><button type="button" className="compare-dock-clear" onClick={() => setSelected([])}>クリア</button></div></div>}
      <footer><div className="logo"><span className="logo-mark">✓</span><span>みんなの比較表</span></div><p>あなたの「重視」で、比較をもっと自分向けに。</p><div className="footer-trust-links"><a href="/about/">サイトについて</a><a href="/methodology/">比較方法</a><a href="/affiliate-disclosure/">広告・アフィリエイト方針</a></div><small>最終更新：{LAST_UPDATED}。価格・仕様は変更される場合があります。購入前に各メーカー・販売店の最新情報をご確認ください。</small></footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);