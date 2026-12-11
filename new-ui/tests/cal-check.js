const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for (const u of ['http://localhost:8990/sitetest/new/','http://localhost:8990/hatopi-base-ui-prototype.html']){
 const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block', timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); const errs=[];
 pg.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); });
 await pg.goto(u); await pg.waitForTimeout(1500);
 if(!await pg.$('#calCard')){ console.log('no calCard on home'); }
 const st=()=>pg.evaluate(()=>({label:document.querySelector('#calCard .cal-nav .label').textContent, prev:document.getElementById('calPrev').disabled, next:document.getElementById('calNext').disabled,
   noWx:[...document.querySelectorAll('#calCard .cal-day')].filter(d=>!d.querySelector('.cal-hours').innerHTML).map(d=>d.dataset.m*1+1+'/'+d.dataset.d).join(',')}));
 console.log(u.includes('proto')?'PROTO':'REAL', 'start', JSON.stringify(await st()));
 for(let i=0;i<6;i++){ const p=await pg.$('#calPrev:not([disabled])'); if(!p) break; await p.click(); await pg.waitForTimeout(150); }
 console.log('  first', JSON.stringify(await st()));
 await pg.click('#calCard .cal-day[data-m="7"][data-d="31"]'); await pg.waitForTimeout(400);
 console.log('  8/31 detail:', (await pg.textContent('#infoBody')).slice(0,160));
 await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
 await pg.click('#calCard .cal-day[data-m="8"][data-d="1"]'); await pg.waitForTimeout(400);
 console.log('  9/1 detail:', (await pg.textContent('#infoBody')).slice(0,120));
 await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
 for(let i=0;i<30;i++){ const n=await pg.$('#calNext:not([disabled])'); if(!n) break; await n.click(); await pg.waitForTimeout(100); }
 console.log('  last', JSON.stringify(await st()));
 console.log('  errors', errs); await ctx.close(); }
 await b.close(); })();
