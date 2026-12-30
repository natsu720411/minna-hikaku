import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
const base='http://127.0.0.1:4173';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
let browser;
try {
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}if(i===59)throw Error('Preview not ready');await new Promise(r=>setTimeout(r,500))}
  browser=await chromium.launch({headless:true});
  for(const [name,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',devices['Pixel 7']]]){
    const context=await browser.newContext({...options,acceptDownloads:true});
    await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==base)return route.abort();if(url.pathname==='/api/amazon-price'){const asin=url.searchParams.get('asin');return route.fulfill({status:asin==='B0DRVB48LJ'?200:503,contentType:'application/json',body:JSON.stringify(asin==='B0DRVB48LJ'?{ok:true,result:{provider:'amazon',asin,title:'Anker Soundcore Liberty 5 (テスト)',url:'https://www.amazon.co.jp/dp/'+asin+'?tag=minnahikaku-22',price:12345,currency:'JPY',kind:'featured_new_offer',observedAt:Date.now()}}:{ok:false,error:'amazon_access_denied'})})}if(url.pathname==='/api/product-media')return route.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"rakuten_no_result"}'});return route.continue()});
    const page=await context.newPage();page.setDefaultTimeout(15000);
    await page.goto(base+'/');
    assert.equal(await page.locator('section[aria-label="用途別カテゴリ"] a').count(),31);
    await page.locator('#ux-theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-minna-theme'),'dark');
    assert.equal(await page.locator('#ux-theme-toggle').getAttribute('aria-pressed'),'true');
    await page.goto(base+'/earphones/sony/');
    await page.locator('#ux-theme-toggle').waitFor({state:'visible'});
    assert.equal(await page.locator('html').getAttribute('data-minna-theme'),'dark');
    await page.locator('#ux-theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-minna-theme'),'light');
    await page.goto(base+'/');
    await page.locator('#ux-search-launch').click();
    await page.locator('#ux-category-filter').selectOption('smartwatches');
    await page.waitForFunction(()=>document.querySelectorAll('[data-ux-select]').length>=2&&document.querySelector('[data-ux-select]').dataset.uxSelect.startsWith('/smartwatches/'));
    await page.locator('#ux-search-input').fill('zzzz-999999-no-match');
    await page.locator('[data-retry-search]').waitFor({state:'visible'});
    await page.locator('#ux-search-input').fill('');
    await page.waitForFunction(()=>document.querySelectorAll('[data-ux-select]').length>=2);
    const finderAmazon=page.locator('.ux-results a[data-track="amazon_click"]').first();
    await finderAmazon.waitFor({state:'visible'});
    const assertAmazon=async (link,placement)=>{
      const href=new URL(await link.getAttribute('href'));
      assert.equal(href.origin,'https://www.amazon.co.jp');
      assert.equal(href.searchParams.get('tag'),'minnahikaku-22');
      if((await link.getAttribute('data-link-kind'))==='detail'){assert.match(href.pathname,/^\/dp\/[A-Z0-9]{10}$/);assert.match(await link.getAttribute('data-link-source'),/^https:\/\/www\.ankerjapan\.com\//);}
      else {assert.equal(href.pathname,'/s');assert.equal(href.searchParams.get('k'),await link.getAttribute('data-product'));}
      assert.match(await link.getAttribute('rel'),/\bsponsored\b/);
      assert.equal(await link.getAttribute('data-placement'),placement);
      assert.match(await link.innerText(),/PR/);
    };
    await assertAmazon(finderAmazon,'finder_search');
    const first=page.locator('[data-ux-select]').first();
    const firstUrl=await first.getAttribute('data-ux-select');
    await page.locator('[data-ux-fav-url]').first().click();
    await page.locator('[data-ux-tab="favorites"]').click();
    await page.locator('[data-ux-fav-url]').first().waitFor({state:'visible'});
    await page.locator('.ux-note-edit summary').first().click();
    await page.locator('.ux-note-edit textarea').first().fill('比較メモ');
    await page.locator('[data-ux-note-save]').first().click();
    assert.ok(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('minna-hikaku:favorite-notes:v1')||'{}')).includes('比較メモ')));
    assert.equal(await page.locator('[data-ux-fav-url]').first().getAttribute('data-ux-fav-url'),firstUrl);
    await page.locator('[data-ux-tab="search"]').click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-ux-select]').length>=2);
    await page.locator('[data-ux-select]').nth(0).click();
    await page.locator('[data-ux-select]').nth(1).click();
    await Promise.all([page.waitForURL(/\/smartwatches\/\?compare=/),page.locator('[data-ux-start-compare]').click()]);
    await page.locator('#compare').waitFor({state:'visible'});
    await page.locator('.ux-compare-summary').waitFor({state:'visible'});
    assert.equal(await page.locator('#compare thead tr th').count(),3);
    await page.locator('.ux-compare-actions a[data-track="rakuten_click"]').first().waitFor({state:'visible'});
    assert.equal(await page.locator('.ux-compare-actions a[data-track="rakuten_click"]').count(),2);
    const amazonCompare=page.locator('.ux-compare-actions a[data-track="amazon_click"]');
    assert.equal(await amazonCompare.count(),2);
    for(const a of await amazonCompare.all()) await assertAmazon(a,'comparison_table');
    assert.match(await page.locator('.ux-compare-actions a[data-track="rakuten_click"]').first().getAttribute('href'),/^\/rakuten\/\?q=/);
    const replaceSelect=page.locator('.ux-compare-action-card select').first();
    const otherId=await replaceSelect.locator('option').nth(1).getAttribute('value');
    await replaceSelect.selectOption(otherId);
    await Promise.all([page.waitForURL(url=>url.searchParams.get('compare')?.split(',').includes(otherId)),page.locator('.ux-compare-action-card [data-ux-replace]').first().click()]);
    await page.locator('#compare').waitFor({state:'visible'});
    assert.equal(await page.locator('#compare thead tr th').count(),3);
    const download=page.waitForEvent('download');await page.locator('.ux-image-save').click();assert.equal((await download).suggestedFilename(),'minna-comparison.png');
    await page.goto(base+firstUrl);await page.locator('.ux-detail-compare').waitFor({state:'visible'});
    const detailAmazon=page.locator('.product-shop-box a[data-track="amazon_click"]').first();
    await detailAmazon.waitFor({state:'visible'});await assertAmazon(detailAmazon,'product_detail');
    const priceBox=page.locator('.product-shop-box .merchant-price-check').first();
    await priceBox.waitFor({state:'visible'});
    assert.match(await priceBox.innerText(),/Amazon：価格は販売ページで確認/);
    await page.waitForFunction(()=>typeof window.minnaRakutenMediaLookup==='function');
    await priceBox.locator('button').click();
    await page.waitForFunction(()=>document.querySelector('.product-shop-box .merchant-price-check [role=status]')?.textContent.includes('取得できません'));
    assert.ok(await priceBox.locator('button').isEnabled());
    await page.locator('#ux-search-launch').click();await page.locator('[data-ux-tab="recent"]').click();
    await page.locator('.ux-results a[href="'+firstUrl+'"]').first().waitFor({state:'visible'});
    await page.locator('[data-ux-tab="guide"]').click();
    await page.locator('.ux-guide-select select').first().selectOption('smartwatches');
    await page.waitForFunction(()=>!document.querySelector('.ux-guide-select button')?.disabled);
    assert.ok(await page.locator('.ux-guide-select select').nth(1).isEnabled());
    await page.goto(base+'/?compare=earfun-air-pro-4%2Cearfun-air-pro-4-plus');
    await page.locator('.compare-panel').waitFor({state:'visible'});
    assert.equal(await page.locator('.compare-panel thead th').count(),3);
    assert.ok((await page.locator('.compare-panel').innerText()).includes('未評価'));
    await page.locator('.ux-budget-compare input[type=number]').fill('30000');
    await page.locator('.ux-budget-options input').first().check();
    assert.match(await page.locator('.ux-budget-total').innerText(),/円/);
    await page.getByLabel('比較項目の並び順').selectOption('バッテリー');
    assert.match(await page.locator('.compare-panel tbody tr').first().innerText(),/バッテリー/);
    if(Date.now()<Date.parse('2027-06-21T00:00:00+09:00')){
    // Amazon price page is isolated; use simulated API success and denial, never actual Amazon calls.
    await page.goto(base+'/earphones/products/soundcore-liberty-5/');
    const amazonPriceLink=page.locator('.merchant-price-check a[href="/amazon-price/?asin=B0DRVB48LJ"]').first();
    await amazonPriceLink.waitFor({state:'visible'});await amazonPriceLink.click();
    await page.locator('#refresh').click();
    await page.locator('#offer').waitFor({state:'visible'});
    assert.match(await page.locator('#price').innerText(),/12,345/);
    assert.equal(await page.locator('#buy').getAttribute('href'),'https://www.amazon.co.jp/dp/B0DRVB48LJ?tag=minnahikaku-22');
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,follow');
    assert.doesNotMatch(await page.locator('main').innerText(),/楽天/);
    await page.goto(base+'/amazon-price/?asin=B0F7RVW2QG');await page.locator('#refresh').click();
    await page.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('取得できません'));
    assert.equal(await page.locator('#offer').isVisible(),false);
    }
    // Static purchase navigation works before JS, and hydration upgrades to exact products without duplication.
    for(const [url,expected] of [
      ['/over-ear-headphones/compare/soundcore-q20i-vs-soundcore-q30i/',['B0C3R4W7F7','B0DPX7W84T']],
      ['/earphones/compare/earfun-air-pro-4-vs-soundcore-p42i/',['B0D4Z8KJXY','B0GZT5XM4R']]
    ]){
      const initial=await (await context.request.get(base+url)).text();
      assert.ok(initial.includes('data-merchant-fallback="pair"'));
      assert.ok(initial.includes('data-purchase-decision="1"'));
      await page.goto(base+url);
      const box=page.locator('.compare-shop-box');
      await box.waitFor({state:'visible'});
      assert.equal(await box.count(),1);
      assert.equal(await page.locator('[data-merchant-fallback]').count(),0);
      await page.evaluate(()=>{
        window.__ctaTest=[];
        const old=window.gtag;
        window.gtag=(...args)=>{if(args[0]==='event')window.__ctaTest.push(args[1]);old?.(...args)};
        for(const shop of ['amazon','rakuten']){
          const link=document.querySelector('.compare-shop-box a[data-track="'+shop+'_click"]');
          link.addEventListener('click',e=>e.preventDefault());
          link.click();link.click();
        }
      });
      for(const shop of ['amazon','rakuten'])assert.equal(await page.evaluate(s=>window.__ctaTest.filter(e=>e===s+'_cta_click').length,shop),1);
      const buys=box.locator('a[data-track="amazon_click"]');
      assert.equal(await buys.count(),2);
      if(Date.now()<Date.parse('2027-06-21T00:00:00+09:00')){
        assert.deepEqual((await buys.all()).length,2);
        for(let i=0;i<expected.length;i++){
          assert.equal(new URL(await buys.nth(i).getAttribute('href')).pathname,'/dp/'+expected[i]);
          assert.equal(await buys.nth(i).getAttribute('data-placement'),'comparison_article');
        }
      }
      for(const a of await box.locator('a[data-track="rakuten_click"]').all())assert.equal(await a.getAttribute('data-placement'),'comparison_article');
    }
    await page.goto(base+'/earphones/products/earfun-air-pro-4/');
    await page.locator('.ux-detail-contents').waitFor({state:'visible'});
    const staticHtml=await (await context.request.get(base+'/earphones/products/earfun-air-pro-4/')).text();
    assert.ok(staticHtml.includes('class="ux-detail-contents"'));
    for(const a of await page.locator('.ux-detail-contents a').all()){
      const href=await a.getAttribute('href');assert.ok(href.startsWith('#'));assert.equal(await page.locator(href).count(),1);
    }
    await page.locator('.ux-detail-fav button').waitFor({state:'visible'});
    await page.goto(base+'/earphones/products/earfun-air-pro-4i/');
    await page.locator('.ux-detail-compare').waitFor({state:'visible'});
    await page.locator('.ux-specification-notes').waitFor({state:'visible'});
    assert.match(await page.locator('.ux-specification-notes').innerText(),/注意点/);
    await page.goto(base+'/?compare=soundcore-liberty-5-pro%2Csoundcore-liberty-5-pro-max');
    await page.locator('.compare-panel').waitFor({state:'visible'});
    assert.equal(await page.locator('.compare-panel thead th').count(),3);
    assert.ok((await page.locator('.compare-panel').innerText()).includes('未評価'));
    await page.goto(base+'/earphones/soundcore/');
    await page.locator('a[href="/earphones/compare/soundcore-liberty-5-pro-vs-soundcore-liberty-5-pro-max/"]').first().waitFor({state:'visible'});
    await page.locator('#ux-search-launch').click();
    await page.locator('[data-ux-tab="upgrade"]').click();
    await page.getByLabel('買い替えカテゴリ').selectOption('earphones');
    await page.getByLabel('現在の商品').selectOption('earfun-air-pro-4');
    await page.getByLabel('購入候補').selectOption('earfun-air-pro-4-plus');
    await Promise.all([page.waitForURL(url=>url.searchParams.get('compare')?.includes('earfun-air-pro-4-plus')),page.locator('.ux-upgrade-form button').click()]);
    await page.locator('.compare-panel').waitFor({state:'visible'});
    await page.goto(base+'/earphones/sony/');
    assert.ok((await page.locator('h1').innerText()).includes('ソニー'));
    await page.goto(base+'/earphones/glossary/');
    await page.locator('#ip').waitFor({state:'visible'});
    await page.goto(base+'/first-apartment/');
    assert.ok((await page.locator('h1').innerText()).includes('一人暮らし'));
    for(const key of ['refrigerators','washing-machines','air-conditioners','televisions'])assert.ok(await page.locator('main a[href="/'+key+'/"]').count()>0);
    await page.goto(base+'/earphones/20000-to-30000/');
    assert.ok((await page.locator('h1').innerText()).includes('3万円以下'));
    for(const cell of await page.locator('main table tbody tr td:nth-child(2)').allTextContents()){const price=Number(cell.replace(/[^0-9]/g,''));assert.ok(price>20000&&price<=30000)}
    await page.goto(base+'/rice-cookers/compare/');
    await page.locator('[data-rice-hub-intent="1"]').waitFor({state:'visible'});
    assert.equal(await page.locator('.discovery-grid a[href*="/rice-cookers/compare/"]').count(),12);
    const catalog=await (await context.request.get(base+'/product-catalog.json')).json();
    assert.equal(catalog.length,700);
    // Verify the actual link factory for every generated catalogue item without visiting Amazon.
    const badAmazon=await page.evaluate(rows=>rows.filter(p=>{
      const a=window.minnaAmazonLink(p.name,p.category,'audit'),u=new URL(a.href);
      return u.origin!=='https://www.amazon.co.jp'||u.searchParams.get('tag')!=='minnahikaku-22'||(a.dataset.linkKind==='detail'?!/^\/dp\/[A-Z0-9]{10}$/.test(u.pathname):u.pathname!=='/s'||u.searchParams.get('k')!==p.name.trim())||a.dataset.category!==p.category||!a.rel.split(' ').includes('sponsored');
    }).map(p=>p.url),catalog);
    assert.deepEqual(badAmazon,[]);
    assert.equal(new Set(catalog.map(p=>p.category)).size,29);
    for(const [key,count] of Object.entries({refrigerators:30,'washing-machines':27,televisions:31,'air-conditioners':27}))assert.equal(catalog.filter(p=>p.category===key).length,count);
    assert.equal(catalog.filter(p=>p.category==='mice').length,29);
    assert.equal(catalog.filter(p=>p.category==='keyboards').length,29);
    assert.equal(catalog.filter(p=>p.category==='webcams').length,23);
    assert.equal(catalog.filter(p=>p.category==='toasters').length,25);
    assert.equal(catalog.filter(p=>p.category==='electric-shavers').length,25);
    assert.equal(catalog.filter(p=>p.category==='over-ear-headphones').length,32);
    assert.equal(catalog.filter(p=>p.category==='electric-kettles').length,28);
    await page.goto(base+'/over-ear-headphones/?compare=soundcore-space-one-pro%2Csoundcore-space-one');
    await page.locator('#compare').waitFor({state:'visible'});
    assert.match(await page.locator('#compare').innerText(),/Space One Pro/);
    await page.goto(base+'/electric-kettles/products/tfal-cafe-lock-control/');
    assert.match(await page.locator('h1').innerText(),/カフェ ロック コントロール/);
    await page.locator('.ux-detail-compare').waitFor({state:'visible'});
    await page.goto(base+'/over-ear-headphones/compare/soundcore-space-one-vs-soundcore-space-one-pro/');
    assert.match(await page.locator('h1').innerText(),/Space One Pro/);
    await page.goto(base+'/webcams/?compare=anker-powerconf-c202%2Cankerwork-c310');
    await page.locator('#compare').waitFor({state:'visible'});
    assert.match(await page.locator('#compare').innerText(),/C202/);
    await page.goto(base+'/toasters/products/aladdin-agt-g13b/');
    assert.match(await page.locator('h1').innerText(),/AGT-G13B/);
    await page.goto(base+'/electric-shavers/products/philips-x5012-05/');
    assert.match(await page.locator('h1').innerText(),/X5012\/05/);
    await page.goto(base+'/mice/?compare=elecom-m-it10brbk%2Celecom-m-it11brbk');
    await page.locator('#compare').waitFor({state:'visible'});
    assert.match(await page.locator('#compare').innerText(),/M-IT11BRBK/);
    await page.goto(base+'/keyboards/products/elecom-tk-tm15bpbk/');
    assert.match(await page.locator('h1').innerText(),/TK-TM15BPBK/);
    await page.locator('.ux-detail-compare').waitFor({state:'visible'});
    await page.goto(base+'/keyboards/compare/elecom-tk-tm15bpbk-vs-elecom-tk-tm10bpbk/');
    assert.match(await page.locator('h1').innerText(),/TK-TM15BPBK/);
    for(const [key,a,b] of [['refrigerators','panasonic-nr-f65wx3','sharp-sj-mf61r'],['washing-machines','panasonic-na-lx129el','panasonic-na-fa12v6'],['televisions','panasonic-tv-65z95c','sony-k-65xr90m2'],['air-conditioners','panasonic-cs-x226d','panasonic-cs-ex226d']]){
      await page.goto(base+'/'+key+'/?compare='+a+'%2C'+b);
      await page.locator('#compare').waitFor({state:'visible'});
      assert.equal(await page.locator('#compareHead th').count(),3);
      assert.equal(await page.locator('#compareHead a').count(),2);
      await page.goto(base+'/'+key+'/products/'+a+'/');
      await page.locator('.ux-detail-compare').waitFor({state:'visible'});
      await page.goto(base+'/'+key+'/compare/');
      assert.ok(await page.locator('main a[href*="/'+key+'/compare/"]').count()>0);
    }
    await page.goto(base+'/appliance-size-check/');
    await page.locator('#fit-width').fill('497');await page.locator('#fit-depth').fill('595');await page.locator('#fit-height').fill('1350');
    await page.locator('#fit-form button[type=submit]').click();
    await page.locator('#fit-results article a').first().waitFor({state:'visible'});
    assert.match(await page.locator('#fit-results').innerText(),/NR-B18C3/);
    await page.locator('#fit-margin-width').fill('1');await page.locator('#fit-form button[type=submit]').click();
    assert.ok(!(await page.locator('#fit-results').innerText()).includes('NR-B18C3'));
    await page.locator('#fit-category').selectOption('washing-machines');
    await page.locator('#fit-width').fill('1000');await page.locator('#fit-depth').fill('1000');await page.locator('#fit-height').fill('2000');
    await page.locator('#fit-form button[type=submit]').click();
    assert.equal(await page.locator('#fit-results article').count(),27);
    await page.locator('#fit-results input').nth(0).check();await page.locator('#fit-results input').nth(1).check();
    await Promise.all([page.waitForURL(u=>u.pathname==='/washing-machines/'&&u.searchParams.has('compare')),page.locator('#fit-compare').click()]);
    assert.equal(await page.locator('#compareHead th').count(),3);
    await page.locator('#searchInput').fill('NA-LX');
    await page.getByRole('button',{name:'条件を保存',exact:true}).click();
    await page.locator('#searchInput').fill('');
    await page.getByRole('button',{name:'保存した条件を復元',exact:true}).click();
    assert.equal(await page.locator('#searchInput').inputValue(),'NA-LX');
    await page.goto(base+'/buying-calculators/');
    const electric=page.locator('[data-calculator=electric]');
    for(const [key,val] of [['watts','1000'],['hours','2'],['days','30'],['rate','30']])await electric.locator('[name='+key+']').fill(val);
    await electric.locator('button').click();assert.match(await electric.locator('output').innerText(),/1,800/);
    const battery=page.locator('[data-calculator=battery]');
    for(const [key,val] of [['battery','40'],['device','10'],['efficiency','80']])await battery.locator('[name='+key+']').fill(val);
    await battery.locator('button').click();assert.match(await battery.locator('output').innerText(),/3\.2/);
    const budget=page.locator('[data-calculator=budget]');
    for(const [key,val] of [['budget','100000'],['fridge','40000'],['washer','40000'],['other','10000'],['fees','15000']])await budget.locator('[name='+key+']').fill(val);
    await budget.locator('button').click();assert.match(await budget.locator('output').innerText(),/予算超過 5,000/);
    const tv=page.locator('[data-calculator=tv]');await tv.locator('[name=size]').fill('55');await tv.locator('[name=distance]').fill('200');await tv.locator('button').click();assert.match(await tv.locator('output').innerText(),/121\.76/);
    await page.goto(base+'/refrigerators/capacity-500-plus/');assert.match(await page.locator('h1').innerText(),/500L以上/);
    await page.goto(base+'/air-conditioners/room-6/');assert.match(await page.locator('h1').innerText(),/6畳用/);
    await page.goto(base+'/televisions/size-55/');assert.match(await page.locator('h1').innerText(),/55V型/);
    await page.goto(base+'/');
    await page.locator('#ux-search-launch').click();
    await page.locator('#ux-search-input').fill('NR-B18');
    await page.locator('.ux-suggestions button').first().waitFor({state:'visible'});
    assert.match(await page.locator('.ux-suggestions').innerText(),/NR-B18C3/);
    await page.locator('.ux-suggestions button').first().click();
    assert.match(await page.locator('#ux-search-input').inputValue(),/NR-B18C3/);
    await page.goto(base+'/refrigerators/products/panasonic-nr-b18c3/');
    await page.locator('.ux-correction-link summary').click();
    const issue=new URL(await page.locator('.ux-correction-link a').getAttribute('href'));
    assert.equal(issue.hostname,'github.com');assert.match(issue.searchParams.get('body'),/panasonic-nr-b18c3/);
    await page.goto(base+'/chargers/#charger-fit');
    await page.locator('#charger-fit-form [name=watts]').fill('65');
    await page.locator('#charger-fit-form button').click();
    assert.match(await page.locator('#charger-fit-form output').innerText(),/適合未確認/);
    assert.ok(await page.locator('#charger-fit-results article').count()>0);
    await page.locator('#charger-fit-form [name=watts]').fill('300');
    await page.locator('#charger-fit-form button').click();
    assert.equal(await page.locator('#charger-fit-results article').count(),0);
    for(const u of ['/refrigerators/panasonic/','/refrigerators/sharp/','/televisions/panasonic/','/televisions/sony/']){
      await page.goto(base+u);assert.ok(await page.locator('main table tbody tr').count()>1);
    }
    await page.goto(base+'/');
    await page.locator('.mn-search-entry').waitFor({state:'visible'});
    assert.equal(await page.locator('#categories').count(),1);
    assert.equal(await page.locator('#categories a').count(),31);
    await page.locator('.mn-search-entry').click();await page.locator('#ux-search-input').waitFor({state:'visible'});await page.locator('.ux-modal-close').click();
    await page.goto(base+'/refrigerators/');
    assert.equal(await page.getByRole('heading',{name:'メーカー別・目的別の選び方',exact:true}).count(),1);
    await page.locator('#searchInput').fill('パナソニック NR B18C3');assert.equal(await page.locator('#list .rank-card').count(),1);
    await page.locator('#searchInput').fill('no-such-model-999');await page.locator('[data-reset-empty]').click();assert.equal(await page.locator('#list .rank-card').count(),30);
    await page.getByLabel('一覧の表示').selectOption('grid');assert.equal(await page.locator('#list').getAttribute('data-view'),'grid');await page.getByLabel('一覧の表示').selectOption('list');
    for(let i=0;i<3;i++)await page.locator('#list .compare-btn').nth(i).click();
    await page.locator('#list .compare-btn').nth(3).click();assert.match(await page.locator('.mn-compare-status').innerText(),/最大3商品/);assert.equal(await page.locator('#compareHead th').count(),4);
    await page.locator('.mn-selected-products button').first().click();assert.equal(await page.locator('#compareHead th').count(),3);
    await page.getByLabel('比較項目の並び順').selectOption('幅（mm）');assert.match(await page.locator('#compareBody tr').first().innerText(),/幅/);
    await page.getByLabel('比較商品を追加').selectOption({index:1});await page.locator('.mn-add-compare').click();assert.equal(await page.locator('#compareHead th').count(),4);
    await page.reload();await page.locator('#compare').waitFor({state:'visible'});assert.equal(await page.locator('#compareHead th').count(),4);
    await page.goto(base+'/refrigerators/products/panasonic-nr-b18c3/');await page.locator('.mn-detail-quick').waitFor({state:'visible'});
    await page.goto(base+'/appliance-size-check/?category=washing-machines');assert.equal(await page.locator('#fit-category').inputValue(),'washing-machines');
    await page.locator('#fit-unit').selectOption('cm');await page.locator('#fit-category').selectOption('refrigerators');
    await page.locator('#fit-width').fill('49.7');await page.locator('#fit-depth').fill('59.5');await page.locator('#fit-height').fill('135');await page.locator('#fit-form button[type=submit]').click();assert.match(await page.locator('#fit-results').innerText(),/NR-B18C3/);
    await page.locator('#fit-unit').selectOption('mm');assert.equal(await page.locator('#fit-width').inputValue(),'497');await page.locator('#fit-form button[type=submit]').click();assert.match(await page.locator('#fit-results').innerText(),/NR-B18C3/);
    if(name==='mobile'){await page.setViewportSize({width:360,height:740});for(const u of ['/','/refrigerators/','/appliance-size-check/']){await page.goto(base+u);await page.locator('#ux-search-launch').waitFor({state:'visible'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal page overflow '+u)}}
    await context.close();console.log(name+' smoke checks passed');
  }
} finally {await browser?.close();server.kill()}
