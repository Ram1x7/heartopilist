const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for(const block of [true,false]){
 const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:1}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 if(block) await ctx.route(/new-ui\/js\/app\.js/, r=>r.abort());
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('darkMode','true'); localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); });
 await pg.goto('http://localhost:8990/sitetest/new/foods.html'); await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>({theme:document.documentElement.getAttribute('data-theme'), bg:getComputedStyle(document.body).backgroundColor, brand:document.getElementById('brandBadgeImg').complete && document.getElementById('brandBadgeImg').naturalWidth, btn:document.getElementById('themeBtn').textContent}));
 console.log(block?'app.js なし':'app.js あり', JSON.stringify(r));
 if(!block){ await pg.tap('#themeBtn'); await pg.waitForTimeout(200); console.log('  tap ->', await pg.evaluate(()=>document.documentElement.getAttribute('data-theme')+' '+localStorage.getItem('darkMode'))); }
 console.log('  errors', errs); await ctx.close(); }
 await b.close(); })();
