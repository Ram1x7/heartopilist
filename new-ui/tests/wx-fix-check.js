const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const [label,t] of [['12/15 10:00','2026-12-15T01:00:00Z'],['12/24 19:00','2026-12-24T10:00:00Z'],['12/16 03:00','2026-12-15T18:00:00Z']]){
  for(const site of ['new','old']){
   const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(site+': '+e.message.slice(0,80)));
   await pg.clock.install({time:new Date(t)});
   await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
   await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
   await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99'); localStorage.setItem('hatopiUi_a2hs','true'); localStorage.setItem('hatopiUi_helpSeen','{"home":1}'); });
   await pg.goto('http://localhost:8990/sitetest/'+site+'/'+(site==='old'?'index.html':'')); await pg.waitForTimeout(1500); await pg.clock.runFor(1200);
   const r=await pg.evaluate(site=>{ if(site==='new'){ const wc=[...document.querySelectorAll('.weather-compact .wc-col')].map(c=>c.innerText.replace(/\s+/g,' ')).join(' | '); const hc=[...document.querySelectorAll('.today-hourchip')].slice(0,3).map(c=>c.innerText.replace(/\s+/g,' ')).join(' / '); const h2=[...document.querySelectorAll('.sectitle h2')].map(h=>h.textContent).find(t=>/いま出現中/.test(t)); return wc+' || '+hc+' || '+h2; }
     const w=document.getElementById('weatherNow'); return (w?w.innerText.replace(/\s+/g,' '):'?').slice(0,120); }, site);
   console.log(label, site.padEnd(4), r); await ctx.close(); } }
 console.log('errors', errs); await b.close(); })();
