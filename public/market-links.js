(() => {
  const AMAZON_ASSOCIATE_TAG = 'minnahikaku-22';
  const pageCategory = () => location.pathname.split('/').filter(Boolean)[0] || 'earphones';
  const GA_MEASUREMENT_ID = 'G-CZLLRFVS45';
  const amazonUrl = (name) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(name)}&tag=${encodeURIComponent(AMAZON_ASSOCIATE_TAG)}`;
  // User-provided, Rakuten-generated link for A3957N11 (Midnight Black) only.
  // Never apply this listing to other Liberty variants or other products.
  const soundcoreLiberty5AffiliateUrl = 'https://hb.afl.rakuten.co.jp/ichiba/58c41089.9dd88c19.58c4108a.3dd87233/?pc=https%3A%2F%2Fitem.rakuten.co.jp%2Ftry3%2F4571411228452%2F&link_type=hybrid_url&ut=eyJwYWdlIjoiaXRlbSIsInR5cGUiOiJoeWJyaWRfdXJsIiwic2l6ZSI6IjI0MHgyNDAiLCJuYW0iOjEsIm5hbXAiOiJyaWdodCIsImNvbSI6MSwiYm9yIjoxLCJjb2wiOjEsImJidG4iOjEsImFtcCI6ZmFsc2V9';
  const verifiedRakutenUrl = (name) => /^(?:anker\s+)?soundcore\s+liberty\s+5$/i.test(String(name||'').trim().replace(/\s+/g,' ')) ? soundcoreLiberty5AffiliateUrl : null;
  const rakutenUrl = (name) => verifiedRakutenUrl(name) || `/rakuten/?q=${encodeURIComponent(name)}`;
  const isOfficialAffiliate = (link) => { try { const u = new URL(link); return u.protocol === 'https:' && u.hostname === 'hb.afl.rakuten.co.jp'; } catch (_) { return false; } };

  const loadAnalytics = () => {
    if (document.documentElement.dataset.gaMeasurementId === GA_MEASUREMENT_ID) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      document.head.appendChild(script);
    }
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: true });
    document.documentElement.dataset.gaMeasurementId = GA_MEASUREMENT_ID;
  };

  const loadUi = () => {
    if (document.querySelector('link[href="/site-ui.css"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/site-ui.css';
    document.head.appendChild(link);
  };

  const loadProductMedia = () => {
    if (document.querySelector('script[src="/product-media.js"]')) return;
    const script = document.createElement('script');
    script.src = '/product-media.js';
    script.defer = true;
    document.head.appendChild(script);
  };

  const track = (event, params = {}) => {
    try {
      loadAnalytics();
      window.gtag('event', event, params);
    } catch (_) {}
  };
  window.minnaTrack = track;

  const makeLink = (label, href, cls, name, placement='', category='') => {
    const a = document.createElement('a');
    a.className = `market-btn ${cls}`;
    const verified = cls === 'rakuten' ? verifiedRakutenUrl(name) : null;
    a.href = verified || href;
    a.target = '_blank';
    a.rel = cls === 'amazon' || verified ? 'nofollow noopener noreferrer sponsored' : 'nofollow noopener noreferrer';
    a.textContent = verified ? (label === '楽天' ? '楽天（ブラック・PR）' : '楽天で見る（ブラック・PR）') : (cls === 'rakuten' ? '楽天で販売先を探す' : label);
    if (verified) { a.dataset.verifiedAffiliate = '1'; a.dataset.affiliate = 'rakuten'; a.dataset.affiliateVerified = '1'; }
    a.dataset.track = cls === 'amazon' ? 'amazon_click' : 'rakuten_click';
    a.dataset.product = name || '';
    a.dataset.placement=placement||'other';a.dataset.category=category||pageCategory();
    if (cls === 'amazon') a.dataset.affiliate = 'amazon';
    if (cls === 'rakuten' && !verified) a.dataset.affiliateStatus = 'pending';
    if (name) a.setAttribute('aria-label', cls === 'amazon' ? `${name}をAmazonで見る（アフィリエイトリンク）` : `${name}を${label}`);
    return a;
  };

  // Manufacturer Japan website explicitly links each exact model to this ASIN.
  // Variant (colour), present stock and current Amazon price were not verified.
  // Verified manufacturer link destinations 2026-12-23; expire after 180 days.
  const directAmazon = new Map([["soundcore liberty 5",{"asin":"B0DRVB48LJ","source":"https://www.ankerjapan.com/pages/2026-primeday"}],["soundcore sleep a30",{"asin":"B0F7RVW2QG","source":"https://www.ankerjapan.com/pages/2026-primeday"}],["soundcore p42i",{"asin":"B0GZT5XM4R","source":"https://www.ankerjapan.com/products/d1205?variant=46622331207841"}],["soundcore sport x20",{"asin":"B0CRVN23LP","source":"https://www.ankerjapan.com/products/A3968"}],["soundcore p31i",{"asin":"B0FNRS5WB2","source":"https://www.ankerjapan.com/products/d1202"}],["soundcore aerofit 2 pro",{"asin":"B0FMKFHBDY","source":"https://www.ankerjapan.com/products/a3875"}]]);
  // Direct purchase links are independent of Creators API eligibility.
  const additionalDirect = new Map([
    ['earphones|earfun air pro 4',{asin:'B0D4Z8KJXY',source:'https://www.myearfun.com/jp/press-release/release-of-the-earfun-air-pro-4-a-truly-wireless-earphone-with-powerful-anc-and-high-resolution-audio-support-with-50db-reduction'}],
    ['over-ear-headphones|soundcore q20i',{asin:'B0C3R4W7F7',source:'https://www.ankerjapan.com/products/a3004?variant=45005340934305'}],
    ['over-ear-headphones|soundcore q30i',{asin:'B0DPX7W84T',source:'https://www.ankerjapan.com/products/a3028n14'}]
  ]);
  const priceApiAsins=new Set([...directAmazon.values()].map(x=>x.asin));
  const directFor = (name,category) => {
    if(Date.now()>=Date.parse('2027-06-21T00:00:00+09:00'))return null;
    const key=String(name||'').trim().replace(/^Anker\s+/i,'').toLowerCase();
    return additionalDirect.get(category+'|'+key)||(category==='earphones'?directAmazon.get(key):null);
  };
  // One factory for every surface. Never invent ASINs, price or availability.
  window.minnaAmazonLink = (name, category = '', placement = '') => {
    const product = typeof name === 'string' ? name.trim() : '';
    if (!product) return null;
    const exact = directFor(product,category || pageCategory());
    const link = makeLink(exact ? 'Amazon商品ページ（PR）' : 'Amazonで探す（PR）', exact ? 'https://www.amazon.co.jp/dp/'+exact.asin+'?tag='+encodeURIComponent(AMAZON_ASSOCIATE_TAG) : amazonUrl(product), 'amazon', product);
    link.dataset.category = category || pageCategory();
    link.dataset.placement = placement || 'unknown';
    link.dataset.linkKind = exact ? 'detail' : 'search';
    if(exact){link.dataset.linkSource=exact.source;link.title='メーカー公式サイトに掲載された商品リンクです。色・型番・販売状況をご確認ください。';}
    link.setAttribute('aria-label', product + (exact ? 'のAmazon商品ページを確認（色・型番要確認、PR）' : 'をAmazonで検索（PR・アフィリエイトリンク）'));
    return link;
  };
  // Keep Amazon featured offers separate from cross-merchant price comparisons.
  // The dedicated Amazon-only page fetches on demand; no extra request during rendering.
  window.minnaPriceCheck = (name) => {
    const wrap=document.createElement('div');
    wrap.className='merchant-price-check';
    const amazon=document.createElement('small');amazon.textContent='Amazon：価格は販売ページで確認';
    const rakuten=document.createElement('small');rakuten.textContent='楽天：最新参考価格は未取得';rakuten.setAttribute('role','status');
    const refresh=document.createElement('button');refresh.type='button';refresh.textContent='楽天の参考価格を取得';
    refresh.addEventListener('click',async()=>{
      if(typeof window.minnaRakutenMediaLookup!=='function'){rakuten.textContent='楽天：取得機能の準備中。少し待って再試行してください。';return;}
      refresh.disabled=true;rakuten.textContent='楽天：確認中…';
      try{
        const result=await window.minnaRakutenMediaLookup(name);
        const price=Number(result?.price),time=result?.observedAt;
        if(result?.provider!=='rakuten'||!Number.isFinite(price)||price<=0||!Number.isFinite(time)||time>Date.now()+60000||Date.now()-time>=30*60*1000) throw Error('unavailable');
        rakuten.textContent='楽天参考：¥'+Math.round(price).toLocaleString('ja-JP')+'（'+new Date(time).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'取得・送料等別途確認）';
      }catch{rakuten.textContent='楽天：現在取得できません。販売ページで最新価格をご確認ください。';}
      finally{refresh.disabled=false;}
    });
    wrap.append(amazon);
    const verified=directFor(String(name||''),pageCategory());
    if(verified&&priceApiAsins.has(verified.asin)){
      const check=document.createElement('a');check.className='merchant-link-source';
      check.href='/amazon-price/?asin='+encodeURIComponent(verified.asin);
      check.textContent='Amazon公式APIで価格を確認（利用条件により取得できない場合あり）';
      wrap.append(check);
    }
    wrap.append(rakuten,refresh);return wrap;
  };
  const syncRakutenAffiliateLinks = () => {
    document.querySelectorAll('.api-product-thumb[data-provider="rakuten"][data-product]').forEach((media) => {
      const name = media.dataset.product || '';
      const href = media.getAttribute('href') || '';
      if (!name || !href || href === '#') return;
      document.querySelectorAll('.market-btn.rakuten[data-product]').forEach((link) => {
        if (link.dataset.product !== name || link.dataset.verifiedAffiliate === '1') return;
        if (!isOfficialAffiliate(href) || media.dataset.affiliate !== 'rakuten') return;
        const isAffiliate = true;
        // MutationObserver watches childList. Writing textContent again when the
        // label is unchanged would fire the observer forever and freeze the page.
        const label = '楽天で見る（PR）';
        if (link.getAttribute('href') !== href) link.setAttribute('href', href);
        if (isAffiliate) {
          if (link.dataset.affiliate !== 'rakuten') link.dataset.affiliate = 'rakuten';
          if (link.dataset.affiliateVerified !== '1') link.dataset.affiliateVerified = '1';
          if (link.dataset.affiliateStatus !== 'verified') link.dataset.affiliateStatus = 'verified';
        } else {
          if (link.hasAttribute('data-affiliate')) delete link.dataset.affiliate;
          if (link.hasAttribute('data-affiliate-verified')) delete link.dataset.affiliateVerified;
        }
        const rel = isAffiliate ? 'nofollow noopener noreferrer sponsored' : 'nofollow noopener noreferrer';
        if (link.getAttribute('rel') !== rel) link.setAttribute('rel', rel);
        const aria = `${name}を楽天で見る${isAffiliate ? '（アフィリエイトリンク）' : ''}`;
        if (link.getAttribute('aria-label') !== aria) link.setAttribute('aria-label', aria);
        if (link.textContent !== label) link.textContent = label;
      });
    });
  };

  const observeAffiliateMedia = () => {
    if (!document.body || document.documentElement.dataset.rakutenAffiliateObserver) return;
    document.documentElement.dataset.rakutenAffiliateObserver = '1';
    new MutationObserver(syncRakutenAffiliateLinks).observe(document.body, { childList: true, subtree: true });
  };

  const enhanceRankingCards = () => {
    document.querySelectorAll('.rank-card,#list > article.card').forEach((card) => {
      if (card.querySelector('.market-links')) return;
      const name = card.querySelector('h3')?.textContent?.trim();
      const actions = card.querySelector('.rank-actions,.actions');
      if (!name || !actions) return;
      const wrap = document.createElement('div');
      wrap.className = 'market-links';
      wrap.append(
        window.minnaAmazonLink(name, pageCategory(), 'category_list'),
        makeLink('楽天で探す', rakutenUrl(name), 'rakuten', name,'category_list'),
      );
      actions.appendChild(wrap);
    });
  };

  const enhanceProductPage = () => {
    if (!location.pathname.includes('/products/')) return;
    const main = document.querySelector('.guide-main');
    const heading = main?.querySelector('h1');
    if (!main || !heading || main.querySelector('.product-shop-box')) return;
    const fallback=main.querySelector('[data-merchant-fallback="product"]');
    let name = fallback?.querySelector('[data-merchant-product]')?.dataset.merchantProduct||'';
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent);
        const product = (data['@graph'] || [data]).find(item => item['@type'] === 'Product' && typeof item.name === 'string');
        if (!name&&product?.name?.trim()) { name = product.name.trim(); break; }
      } catch (_) {}
    }
    name ||= heading.textContent.replace(/を比較.*$/,'').replace(/詳細.*$/,'').trim();
    if (!name) return;
    const summary = main.querySelector('.summary-box,.spec-table');
    const box = document.createElement('div');
    box.className = 'product-shop-box';
    const title = document.createElement('strong'); title.textContent = name + 'の最新価格・販売先を確認';
    const note = document.createElement('p'); note.textContent = '購入先のリンクには広告が含まれます。型番・色・送料・保証・最新価格は販売ページでご確認ください。';
    box.append(title,note);
    const links = document.createElement('div');
    links.className = 'market-links market-links-wide';
    links.append(window.minnaAmazonLink(name, pageCategory(), 'product_detail'), makeLink('楽天で探す', rakutenUrl(name), 'rakuten', name,'product_detail'));
    box.append(links,window.minnaPriceCheck(name));
    const direct=directFor(name,pageCategory());if(direct){const evidence=document.createElement('a');evidence.className='merchant-link-source';evidence.href=direct.source;evidence.target='_blank';evidence.rel='noopener noreferrer';evidence.textContent='Amazonリンクの出典（メーカー公式）';box.append(evidence);}
    if(fallback)fallback.replaceWith(box);else (summary || heading).insertAdjacentElement('afterend', box);
  };

  const enhanceComparePage = () => {
    if (!location.pathname.includes('/compare/')) return;
    const main = document.querySelector('.guide-main');
    const heading = main?.querySelector('h1');
    if (!main || !heading || main.querySelector('.compare-shop-box')) return;
    const raw = (heading.innerText || heading.textContent).replace(/を比較.*$/,'').replace(/\s+/g,' ').trim();
    const fallback=main.querySelector('[data-merchant-fallback="pair"]');
    let names=fallback?[...fallback.querySelectorAll('[data-merchant-product]')].map(el=>el.dataset.merchantProduct):raw.split(/\s+vs\s+/i).map((v) => v.trim()).filter(Boolean);
    if (names.length < 2 && raw.includes('と')) names = raw.split('と').map((v) => v.trim()).filter(Boolean);
    if (names.length < 2) return;
    const box = document.createElement('div');
    box.className = 'product-shop-box compare-shop-box';
    box.innerHTML = '<strong>2製品の最新価格・販売先を確認</strong><p>広告リンクを含みます。色・型番・送料・保証・価格は販売ページで確認してください。</p>';
    names.slice(0,2).forEach((name) => {
      const row = document.createElement('div');
      row.className = 'compare-market-row';
      const label = document.createElement('b');
      label.textContent = name;
      const links = document.createElement('div');
      links.className = 'market-links';
      links.append(window.minnaAmazonLink(name, pageCategory(), 'comparison_article'), makeLink('楽天', rakutenUrl(name), 'rakuten', name,'comparison_article'));
      row.append(label, links, window.minnaPriceCheck(name));
      box.appendChild(row);
    });
    if(fallback)fallback.replaceWith(box);else (main.querySelector('.lead') || heading).insertAdjacentElement('afterend', box);
  };

  const enhanceFooter = () => {
    document.querySelectorAll('footer').forEach((footer) => {
      if (!footer.querySelector('.trust-footer-links') && !footer.querySelector('.footer-trust-links')) {
        const wrap = document.createElement('div');
        wrap.className = 'trust-footer-links';
        wrap.innerHTML = '<a href="/about/">サイトについて</a><a href="/methodology/">比較方法</a><a href="/affiliate-disclosure/">広告・アフィリエイト方針</a>';
        footer.appendChild(wrap);
      }
      if (!footer.querySelector('[data-amazon-associate-disclosure]')) {
        const note = document.createElement('p');
        note.dataset.amazonAssociateDisclosure = '1';
        note.className = 'api-affiliate-note';
        note.textContent = 'Amazonのアソシエイトとして、みんなの比較表は適格販売により収入を得ています。';
        footer.appendChild(note);
      }
    });
  };

  const syncEarphoneCount = () => {
    if (!location.pathname.startsWith('/earphones/')) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.nodeValue) return;
      node.nodeValue = node.nodeValue.replaceAll('11機種','30機種').replaceAll('20機種','30機種');
    });
  };

  const categoryCards = [
    { href:'/earphones/', icon:'🎧', title:'ワイヤレスイヤホン', count:'34機種', desc:'音質・ノイキャン・価格・電池持ち', category:'earphones', badge:'診断あり' },
    { href:'/mobile-batteries/', icon:'🔋', title:'モバイルバッテリー', count:'30製品', desc:'容量・出力・軽さ・Qi2・ケーブル', category:'mobile_batteries' },
    { href:'/smartphones/', icon:'📱', title:'スマートフォン', count:'30機種', desc:'カメラ・性能・バッテリー・価格', category:'smartphones' },
    { href:'/smartwatches/', icon:'⌚', title:'スマートウォッチ', count:'20モデル', desc:'健康管理・スポーツ・電池・軽さ', category:'smartwatches' },
    { href:'/tablets/', icon:'📚', title:'タブレット', count:'20モデル', desc:'性能・画面・ペン・持ち運び', category:'tablets' },
    { href:'/chargers/', icon:'🔌', title:'USB充電器', count:'20製品', desc:'最大出力・ポート数・小型・PC対応', category:'chargers' },
    { href:'/laptops/', icon:'💻', title:'ノートPC', count:'20モデル', desc:'性能・軽さ・電池・画面・端子', category:'laptops' },
    { href:'/monitors/', icon:'🖥️', title:'PCモニター', count:'20製品', desc:'4K・ゲーム・色・USB-C', category:'monitors' },
    { href:'/routers/', icon:'📶', title:'Wi-Fiルーター', count:'20製品', desc:'Wi-Fi 7・速度・範囲・メッシュ', category:'routers' },
    { href:'/electric-toothbrushes/', icon:'🪥', title:'電動歯ブラシ', count:'20製品', desc:'駆動方式・圧センサー・アプリ・電池', category:'electric_toothbrushes' },
    { href:'/hair-dryers/', icon:'💨', title:'ヘアドライヤー', count:'20製品', desc:'速乾・髪ケア・軽さ・温度制御', category:'hair_dryers' },
    { href:'/cordless-vacuums/', icon:'🧹', title:'コードレス掃除機', count:'20製品', desc:'吸引・軽さ・運転時間・ゴミ捨て', category:'cordless_vacuums' },
    { href:'/robot-vacuums/', icon:'🤖', title:'ロボット掃除機', count:'20製品', desc:'吸引・水拭き・自動化・障害物回避', category:'robot_vacuums', badge:'NEW' },
    { href:'/air-purifiers/', icon:'🌬️', title:'空気清浄機', count:'20製品', desc:'清浄力・花粉・加湿・静音', category:'air_purifiers', badge:'NEW' },
    { href:'/rice-cookers/', icon:'🍚', title:'炊飯器', count:'20製品', desc:'炊き上がり・食感・保温・お手入れ', category:'rice_cookers', badge:'NEW' },
  ];

  const categoryStyle = () => {
    if (document.getElementById('category-showcase-style')) return;
    const style = document.createElement('style');
    style.id = 'category-showcase-style';
    style.textContent = `
      #categories{scroll-margin-top:96px}
      #categories .home-guide-box{max-width:1180px;margin:0 auto;padding:34px 24px 18px}
      .category-showcase-head{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:20px}
      .category-showcase-head h2{margin:0;font-size:32px;letter-spacing:-.035em}
      .category-showcase-head>p{margin:0;color:#7a889c;font-size:13px;max-width:430px;line-height:1.7}
      .category-showcase-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
      .category-showcase-card{position:relative;display:grid;grid-template-columns:58px 1fr auto;gap:13px;align-items:center;min-height:118px;padding:18px;border:1px solid #dfe7f1;border-radius:20px;background:linear-gradient(145deg,#fff 0%,#fbfdff 100%);color:#22364f;text-decoration:none;box-shadow:0 7px 22px rgba(30,61,102,.045);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
      .category-showcase-card:hover{transform:translateY(-3px);border-color:#a8c9fb;box-shadow:0 16px 34px rgba(28,72,130,.1)}
      .category-showcase-icon{width:58px;height:58px;display:grid;place-items:center;border-radius:17px;background:#eef5ff;border:1px solid #deebff;font-size:27px}
      .category-showcase-main{min-width:0}.category-showcase-title{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.category-showcase-title b{font-size:15px;line-height:1.35}.category-showcase-count{display:inline-flex;align-items:center;border-radius:999px;background:#eff4fa;color:#61748d;padding:4px 7px;font-size:9px;font-weight:900}.category-showcase-desc{display:block;margin-top:7px;color:#8190a4;font-size:10px;line-height:1.55;font-weight:700}.category-showcase-arrow{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:#f0f5fc;color:#0f6cf9;font-size:16px;font-weight:950}.category-showcase-card:hover .category-showcase-arrow{background:#0f6cf9;color:#fff}.category-showcase-badge{position:absolute;right:12px;top:10px;border-radius:999px;padding:4px 7px;background:#eaf3ff;color:#0b5fd7;font-size:8px;font-weight:950;letter-spacing:.04em}
      @media(max-width:900px){#categories .home-guide-box{padding-left:18px;padding-right:18px}.category-showcase-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.category-showcase-head{align-items:flex-start;flex-direction:column;gap:8px}}
      @media(max-width:620px){#categories{scroll-margin-top:76px}.category-showcase-grid{grid-template-columns:1fr;gap:10px}.category-showcase-card{min-height:98px;padding:14px;grid-template-columns:50px 1fr 30px;border-radius:17px}.category-showcase-icon{width:50px;height:50px;border-radius:14px;font-size:23px}.category-showcase-title b{font-size:14px}.category-showcase-desc{font-size:9px}.category-showcase-head h2{font-size:26px}.category-showcase-badge{right:10px;top:8px}}
    `;
    document.head.appendChild(style);
  };

  const enhanceCategories = () => {
    if (location.pathname !== '/') return;
    categoryStyle();
    let section = document.querySelector('#categories');
    if (!section) {
      const hero = document.querySelector('.hero');
      if (!hero) return;
      section = document.createElement('section');
      section.id = 'categories';
      section.className = 'home-guide-section';
      hero.insertAdjacentElement('afterend', section);
    }
    if (section.dataset.unifiedHome === '1' || section.dataset.categoryShowcase === '1') return;
    section.dataset.categoryShowcase = '1';
    const cards = categoryCards.map((item) => `<a class="category-showcase-card" href="${item.href}" data-track="category_click" data-category="${item.category}">${item.badge ? `<span class="category-showcase-badge">${item.badge}</span>` : ''}<span class="category-showcase-icon">${item.icon}</span><span class="category-showcase-main"><span class="category-showcase-title"><b>${item.title}</b><span class="category-showcase-count">${item.count}</span></span><span class="category-showcase-desc">${item.desc}</span></span><span class="category-showcase-arrow">→</span></a>`).join('');
    section.innerHTML = `<div class="home-guide-box"><p class="eyebrow">CATEGORIES</p><div class="category-showcase-head"><div><h2>20カテゴリから比較する</h2></div><p>価格だけでなく、使い方や重視ポイントを変えながら自分に合う候補を探せます。</p></div><div class="category-showcase-grid">${cards}</div></div>`;
    const nav = document.querySelector('.site-header nav');
    if (nav && !nav.querySelector('[href="#categories"]')) {
      const link = document.createElement('a');
      link.href = '#categories';
      link.textContent = 'カテゴリ';
      nav.prepend(link);
    }
  };

  // Measure one view and one first click per merchant/product/placement on this page.
  // These are deduplicated link interactions, never sales or unique users.
  const ctaSelector='a.market-btn[data-track="amazon_click"],a.market-btn[data-track="rakuten_click"],a.ux-rakuten-link[data-track="rakuten_click"],a[data-placement="comparison_table"][data-track="rakuten_click"]';
  const viewedCtas=new Set(),clickedCtas=new Set(),observedCtas=new WeakSet();
  const ctaKey=a=>{const product=a.dataset.product?.trim();if(!product||product.length>150)return null;const merchant=a.dataset.track==='amazon_click'?'amazon':'rakuten';return {merchant,product,placement:a.dataset.placement||'other',category:a.dataset.category||pageCategory(),key:JSON.stringify([merchant,product,a.dataset.placement||'other'])};};
  const countCta=(a,click=false)=>{
    const c=ctaKey(a);if(!c||(!click&&document.visibilityState==='hidden'))return;
    const params={product:c.product,category:c.category,placement:c.placement,link_kind:a.dataset.linkKind||'other'};
    if(!viewedCtas.has(c.key)){viewedCtas.add(c.key);track(c.merchant+'_cta_view',params);}
    if(click&&!clickedCtas.has(c.key)){clickedCtas.add(c.key);track(c.merchant+'_cta_click',params);}
  };
  const observeCtas=()=>{
    if(typeof IntersectionObserver==='undefined'||!document.body)return;
    const observer=new IntersectionObserver(entries=>{for(const e of entries)if(document.visibilityState!=='hidden'&&e.isIntersecting&&e.intersectionRatio>=0.5){countCta(e.target);observer.unobserve(e.target);}},{threshold:0.5});
    const scan=(root)=>{if(root.nodeType!==1)return;const links=[...(root.matches?.(ctaSelector)?[root]:[]),...root.querySelectorAll(ctaSelector)];for(const a of links)if(!observedCtas.has(a)){observedCtas.add(a);observer.observe(a);}};
    scan(document.body);
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState!=='visible')return;
      for(const a of document.querySelectorAll(ctaSelector)){
        const key=ctaKey(a)?.key;
        if(key&&!viewedCtas.has(key)){observer.unobserve(a);observer.observe(a)}
      }
    });
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)scan(node);}).observe(document.body,{childList:true,subtree:true});
  };
  const bindTracking = () => {
    if (document.documentElement.dataset.trackingBound) return;
    document.documentElement.dataset.trackingBound = '1';
    observeCtas();
    document.addEventListener('click', (event) => {
      const el = event.target.closest('[data-track],a[target="_blank"],.compare-btn,.dock-btn,.detail-link');
      if (!el) return;
      if(el.matches(ctaSelector))countCta(el,true);
      if (el.dataset.track) track(el.dataset.track, {
        product: el.dataset.product || '',
        category: el.dataset.category || '',
        path: location.pathname,
        affiliate: el.dataset.affiliate || '',
        placement: el.dataset.placement || '',
        link_kind: el.dataset.linkKind || '',
        link_url: el.href || '',
        link_text: el.textContent?.trim() || '',
      });
      else if (el.matches('a[target="_blank"]')) track('official_or_external_click', { label: el.textContent.trim(), path: location.pathname, link_url: el.href || '' });
      else if (el.matches('.compare-btn,.dock-btn')) track('compare_action', { label: el.textContent.trim(), path: location.pathname });
      else if (el.matches('.detail-link')) track('detail_click', { label: el.textContent.trim(), path: location.pathname });
    });
    document.addEventListener('change', (event) => {
      const el = event.target;
      if (el.matches('.catalog-tools select')) track('catalog_filter', { control: el.name || el.id, value: el.value, path: location.pathname });
    });
  };

  const run = () => {
    loadAnalytics();
    loadUi();
    loadProductMedia();
    enhanceRankingCards();
    enhanceProductPage();
    enhanceComparePage();
    enhanceFooter();
    syncEarphoneCount();
    enhanceCategories();
    syncRakutenAffiliateLinks();
    observeAffiliateMedia();
    bindTracking();
  };

  loadAnalytics();
  loadUi();
  loadProductMedia();
  let scheduled = false;
  const scheduleRun = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; run(); });
  };
  window.addEventListener('DOMContentLoaded', scheduleRun, { once:true });
  const root = document.getElementById('root');
  if (root) new MutationObserver(scheduleRun).observe(root, { childList:true, subtree:true });
  const list = document.getElementById('list');
  if (list && !root?.contains(list)) new MutationObserver(scheduleRun).observe(list, { childList:true, subtree:true });
  if (document.readyState !== 'loading') scheduleRun();
})();
