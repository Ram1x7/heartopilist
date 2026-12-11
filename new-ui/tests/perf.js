// スマホに近い条件（回線：下り 1.6Mbps・往復 150ms、CPU：4倍おそい）で、ページが表示されるまでを測る。キャッシュなし
const { chromium, devices } = require('playwright');
const B='http://localhost:8991/sitetest/';
const PAGES=(process.argv[2]||'new/,new/foods.html,new/map.html,new/pet.html,old/index.html,old/foods.html,old/map.html,old/pet.html').split(',');
const RUNS=Number(process.argv[3]||2);
(async()=>{ const b=await chromium.launch();
 for(const p of PAGES){ const res=[];
  for(let i=0;i<RUNS;i++){
   const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:1}); const pg=await ctx.newPage();
   await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.abort());
   await pg.goto('http://localhost:8991/robots.txt').catch(()=>{}); await pg.evaluate(()=>{ try{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); localStorage.setItem('hatopiUi_helpSeen','{"home":1,"zukan":1,"foods":1,"map":1,"pet":1}'); }catch(e){} });
   await pg.addInitScript(()=>{ window.__lcp=0; window.__content=0; new MutationObserver(function(){ if(window.__content) return; var p=document.getElementById('page'); var c=p ? p.querySelector('.titem, .tile, .ph') : document.querySelector('.card, .creature-card, .item-card, .ot-card, .pet-food, .map-container, .shop-item, #mapContainer, .catalog-grid > *, .container .card'); if(c){ requestAnimationFrame(function(){ setTimeout(function(){ window.__content=Math.round(performance.now()); },0); }); } }).observe(document,{childList:true,subtree:true}); try{ new PerformanceObserver(l=>{ l.getEntries().forEach(e=>{ window.__lcp=Math.max(window.__lcp,e.startTime); }); }).observe({type:'largest-contentful-paint', buffered:true}); }catch(e){} });
   const cdp=await ctx.newCDPSession(pg);
   await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
   await cdp.send('Network.emulateNetworkConditions',{offline:false, latency:150, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   let bytes=0, reqs=0; cdp.on('Network.loadingFinished',e=>{ bytes+=e.encodedDataLength; reqs++; });
   const t0=Date.now();
   await pg.goto(B+p, {waitUntil:'load', timeout:120000});
   const tLoad=Date.now()-t0;
   // 中身が出たとき：新しい画面は #page に中身、今のサイトは .container などに図鑑のカード
   await pg.waitForFunction(()=>{ const pgEl=document.getElementById('page'); if(pgEl) return pgEl.children.length>0; return document.readyState==='complete'; }, null, {timeout:120000});
   const m=await pg.evaluate(()=>{ const fcp=(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime; const nav=performance.getEntriesByType('navigation')[0]; return {content:window.__content||0, lcp:Math.round(window.__lcp||0), fcp:Math.round(fcp||0), dcl:Math.round(nav.domContentLoadedEventEnd), load:Math.round(nav.loadEventEnd)}; });
   await pg.waitForTimeout(1500);
   res.push({...m, ready:Date.now()-t0, kb:Math.round(bytes/1024), reqs});
   await ctx.close(); }
  const avg=k=>Math.round(res.reduce((a,r)=>a+r[k],0)/res.length);
  console.log(p.padEnd(20), 'FCP',avg('fcp'),'ms | 中身が出る',avg('content'),'| DOMContentLoaded',avg('dcl'),'| load',avg('load'),'| 転送',avg('kb'),'KB |',avg('reqs'),'件');
 }
 await b.close(); })();
