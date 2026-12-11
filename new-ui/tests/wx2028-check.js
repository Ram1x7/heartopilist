const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for(const [label,time] of [['2028-01-05 10:00 JST','2028-01-05T01:00:00Z'],['2027-06-10 10:00 JST','2027-06-10T01:00:00Z']]){
 for(const lang of ['ja','en']){
 const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block', timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,120)));
 await pg.clock.install({time:new Date(time)});
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(l=>{ localStorage.setItem('lang',l); localStorage.setItem('lastSeenUpdateId','99999'); }, lang);
 const H='http://localhost:8990/sitetest/new/';
 await pg.goto(H); await pg.waitForTimeout(1500);
 const wc=await pg.evaluate(()=>[...document.querySelectorAll('.weather-compact .wc-col')].map(c=>c.innerText.replace(/\s+/g,' ')).join(' | '));
 const hours=await pg.evaluate(()=>[...document.querySelectorAll('.today-hourchip')].map(c=>c.innerText.replace(/\s+/g,' ')).slice(0,3).join(' / '));
 const nowSec=await pg.evaluate(()=>{ const h=[...document.querySelectorAll('.sectitle h2')].find(x=>/いま出現中|Now/.test(x.textContent)); return h? h.textContent:''; });
 await pg.goto(H+'index.html#now'); await pg.waitForTimeout(1500);
 const now=await pg.evaluate(()=>({sub:(document.querySelector('.ph-sub')||{}).textContent, n:document.querySelectorAll('#page .titem').length}));
 const cal=await pg.evaluate(()=>{ const c=document.getElementById('calCard'); return c? c.querySelector('.cal-nav .label').textContent+' next:'+document.getElementById('calNext').disabled+' prev:'+document.getElementById('calPrev').disabled+' wxDays:'+[...c.querySelectorAll('.cal-day')].filter(d=>d.querySelector('.cal-hours').innerHTML).length : 'no cal'; });
 console.log(label, lang, '\n  home:', wc, '\n  hours:', hours, '\n  home now:', nowSec, '\n  now page:', JSON.stringify(now), '\n  errors', errs);
 await ctx.close(); } }
 await b.close(); })();
