import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4174';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4174','--strictPort'],{stdio:'inherit'});
let browser;
const results=[];
try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}if(i===59)throw Error('Preview not ready');await new Promise(r=>setTimeout(r,500))}
  browser=await chromium.launch({headless:true});
  for(const [device,options] of [['desktop',{viewport:{width:1280,height:900}}],['mobile',devices['Pixel 7']]]){
    for(const path of ['/','/smartwatches/','/earphones/products/earfun-air-pro-4/']){
      const context=await browser.newContext(options);
      await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(u.pathname==='/api/product-media')return route.fulfill({status:404,contentType:'application/json',body:'{"ok":false,"error":"rakuten_no_result"}'});return route.continue()});
      const page=await context.newPage();
      await page.addInitScript(()=>{
        window.__lab={lcp:null,cls:0,session:0,last:0,start:0};
        try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lab.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch{}
        try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.hadRecentInput)continue;const m=window.__lab;if(m.last&&e.startTime-m.last<1000&&e.startTime-m.start<5000)m.session+=e.value;else{m.session=e.value;m.start=e.startTime}m.last=e.startTime;m.cls=Math.max(m.cls,m.session)}}).observe({type:'layout-shift',buffered:true})}catch{}
      });
      const response=await page.goto(base+path,{waitUntil:'load'});assert.ok(response?.ok());
      await page.locator('#ux-search-launch').waitFor({state:'visible'});
      await page.waitForTimeout(1200);
      const data=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],p=performance.getEntriesByName('first-contentful-paint')[0];return {lcpMs:window.__lab.lcp===null?null:Math.round(window.__lab.lcp),cls:Number(window.__lab.cls.toFixed(4)),fcpMs:p?Math.round(p.startTime):null,domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),loadMs:Math.round(n.loadEventEnd),sameOriginResourceBytes:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/')).reduce((sum,e)=>sum+e.transferSize,0)}});
      results.push({device,path,...data});await context.close();
    }
  }
  const report={createdAt:new Date().toISOString(),environment:'CI lab, local production build, cold browser contexts, third-party requests blocked, merchant API mocked unavailable; no real-user INP or network metrics.',results};
  fs.writeFileSync('browser-performance-report.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## Browser lab performance (not field Core Web Vitals)\n\n| Device | Page | LCP ms | CLS | FCP ms | Load ms |\n|---|---|---:|---:|---:|---:|\n'+results.map(x=>'| '+x.device+' | '+x.path+' | '+(x.lcpMs??'unavailable')+' | '+x.cls+' | '+(x.fcpMs??'unavailable')+' | '+x.loadMs+' |').join('\n')+'\n');
}finally{await browser?.close();server.kill()}
