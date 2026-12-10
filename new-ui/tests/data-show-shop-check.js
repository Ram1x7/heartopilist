const { chromium } = require('playwright'); const fs=require('fs');
const SNAP=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const H='http://localhost:8990/sitetest/new/';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage();
 await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto(H+'robots.txt'); await pg.evaluate(s=>{ localStorage.clear(); Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)); localStorage.setItem('lastSeenUpdateId','999'); }, SNAP);
 await pg.goto(H+'shop.html'); await pg.waitForTimeout(1800);
 for(let i=0;i<30;i++){ const r=await pg.$('[data-reveal]'); if(!r) break; await r.click(); await pg.waitForTimeout(150); }
 const shop=await pg.evaluate(()=>[...document.querySelectorAll('[data-shop-check][aria-pressed="true"]')].map(e=>e.getAttribute('data-shop-check')));
 const st=Object.keys(JSON.parse(SNAP.shopChecked)); console.log('shop shown', new Set(shop).size, 'stored', st.length, 'missing', st.filter(x=>!shop.includes(x)));
 await pg.goto(H+'order-trend.html'); await pg.waitForTimeout(1800);
 const seen=new Set(); const seasons=await pg.$$eval('[data-ot-season]', b=>b.map(x=>x.getAttribute('data-ot-season')));
 for(const s of [...new Set(seasons)]){ await pg.click('[data-ot-season="'+s+'"]'); await pg.waitForTimeout(250);
   const cats=await pg.$$eval('[data-ot-cat]', b=>b.map(x=>x.getAttribute('data-ot-cat')));
   for(const c of [...new Set(cats)]){ const el=await pg.$('[data-ot-cat="'+c+'"]'); if(el){ await el.click(); await pg.waitForTimeout(120); }
     (await pg.evaluate(()=>[...document.querySelectorAll('[data-ot-check][aria-pressed="true"]')].map(e=>e.getAttribute('data-ot-check')))).forEach(x=>seen.add(x)); } }
 const ot=Object.keys(JSON.parse(SNAP.orderTrendOwned)); console.log('order-trend seasons', seasons.length, 'shown', seen.size, 'stored', ot.length, 'missing', ot.filter(x=>!seen.has(x)));
 await b.close(); })();
