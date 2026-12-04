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
    await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==base)return route.abort();if(url.pathname==='/api/product-media')return route.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"rakuten_no_result"}'});return route.continue()});
    const page=await context.newPage();page.setDefaultTimeout(15000);
    await page.goto(base+'/');
    await page.locator('#ux-search-launch').click();
    await page.locator('#ux-category-filter').selectOption('smartwatches');
    await page.waitForFunction(()=>document.querySelectorAll('[data-ux-select]').length>=2&&document.querySelector('[data-ux-select]').dataset.uxSelect.startsWith('/smartwatches/'));
    const first=page.locator('[data-ux-select]').first();
    const firstUrl=await first.getAttribute('data-ux-select');
    await page.locator('[data-ux-fav-url]').first().click();
    await page.locator('[data-ux-tab="favorites"]').click();
    await page.locator('[data-ux-fav-url]').first().waitFor({state:'visible'});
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
    assert.match(await page.locator('.ux-compare-actions a[data-track="rakuten_click"]').first().getAttribute('href'),/^\/rakuten\/\?q=/);
    const replaceSelect=page.locator('.ux-compare-action-card select').first();
    const otherId=await replaceSelect.locator('option').nth(1).getAttribute('value');
    await replaceSelect.selectOption(otherId);
    await Promise.all([page.waitForURL(url=>url.searchParams.get('compare')?.split(',').includes(otherId)),page.locator('.ux-compare-action-card button').first().click()]);
    await page.locator('#compare').waitFor({state:'visible'});
    assert.equal(await page.locator('#compare thead tr th').count(),3);
    const download=page.waitForEvent('download');await page.locator('.ux-image-save').click();assert.equal((await download).suggestedFilename(),'minna-comparison.png');
    await page.goto(base+firstUrl);await page.locator('.ux-detail-compare').waitFor({state:'visible'});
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
    await page.goto(base+'/earphones/products/earfun-air-pro-4/');
    await page.locator('.ux-detail-contents').waitFor({state:'visible'});
    await page.goto(base+'/earphones/products/earfun-air-pro-4i/');
    await page.locator('.ux-detail-compare').waitFor({state:'visible'});
    await context.close();console.log(name+' smoke checks passed');
  }
} finally {await browser?.close();server.kill()}
