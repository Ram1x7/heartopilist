const { chromium, devices } = require('playwright');
const OUT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/iphone/';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:1, timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(x=>/app\.css/.test(x), async r=>{ const x=await r.fetch(); let t=await x.text(); t=t.replace(/env\(safe-area-inset-top(\s*,[^)]*)?\)/g,'59px').replace(/env\(safe-area-inset-bottom(\s*,[^)]*)?\)/g,'34px').replace(/env\(safe-area-inset-(left|right)(\s*,[^)]*)?\)/g,'0px'); r.fulfill({response:x, body:t, headers:{...x.headers(),'content-type':'text/css'}}); });
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); localStorage.setItem('hatopiUi_helpSeen', JSON.stringify({zukan:1,foods:1,home:1})); });
 const H='http://localhost:8990/sitetest/new/';
 await pg.goto(H+'index.html#zukan'); await pg.waitForTimeout(1500);
 await pg.tap('#page .titem .hit'); await pg.waitForTimeout(600); await pg.screenshot({path:OUT+'s-detail.png'});
 await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
 const fb=await pg.$('#page button:has-text("絞り込み")'); if(fb){ await fb.tap(); await pg.waitForTimeout(600); await pg.screenshot({path:OUT+'s-filter.png'}); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); }
 await pg.goto(H+'foods.html'); await pg.waitForTimeout(1500);
 const cb=await pg.$('#page button:has-text("認証マスター計算")'); if(cb){ await cb.tap(); await pg.waitForTimeout(700); await pg.screenshot({path:OUT+'s-calc.png'}); }
 await pg.goto(H); await pg.waitForTimeout(1500); const more=await pg.$('#tabbar [data-more], #tabbar button:last-child, #tabbar a:last-child'); if(more){ await more.tap(); await pg.waitForTimeout(600); await pg.screenshot({path:OUT+'s-more.png'}); }
 console.log('errors', errs); await b.close(); })();
