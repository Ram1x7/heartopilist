const { chromium } = require('playwright'); const fs=require('fs');
const SNAP=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const H='http://localhost:8990/sitetest/new/';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto(H+'robots.txt'); await pg.evaluate(s=>{ localStorage.clear(); Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)); }, SNAP);
 const close=async()=>{ const c=await pg.$('.up-close'); if(c) await c.click(); };
 const openAll=()=>pg.evaluate(()=>document.querySelectorAll('details:not([open])').forEach(d=>d.open=true));
 // 実績
 await pg.goto(H+'achievements.html'); await pg.waitForTimeout(1800); await close(); await openAll(); await pg.waitForTimeout(300);
 console.log('achievements shown', await pg.evaluate(()=>document.querySelectorAll('#page .titem.is-comp, #page .is-obtained, #page [aria-pressed="true"]').length), 'stored', Object.keys(JSON.parse(SNAP.achievement_obtained)).length);
 // 商店（シーズンのタブすべて）
 await pg.goto(H+'shop.html'); await pg.waitForTimeout(1800); await openAll();
 const shopTabs=await pg.$$eval('#page [role=tab]', t=>t.length); let shopShown=0;
 const seen=new Set(); for(let i=0;i<shopTabs;i++){ const tabs=await pg.$$('#page [role=tab]'); if(!tabs[i]) break; await tabs[i].click(); await pg.waitForTimeout(300); await openAll(); const ids=await pg.evaluate(()=>[...document.querySelectorAll('#page .titem.is-comp [data-id], #page .titem.is-comp')].map(e=>e.getAttribute('data-id')||e.innerText.slice(0,20))); ids.forEach(x=>seen.add(x)); }
 console.log('shop shown(distinct over tabs)', seen.size, 'stored', Object.keys(JSON.parse(SNAP.shopChecked)).length);
 await pg.goto(H+'order-trend.html'); await pg.waitForTimeout(1800);
 const otTabs=await pg.$$eval('#page button[data-ot-season], #page .ot-season-title, #page [role=tab]', t=>t.length); const ots=new Set();
 const btns=await pg.$$('#page button'); 
 for(const bt of btns){ const t=await bt.innerText().catch(()=>''); if(!t) continue; await bt.click().catch(()=>{}); await pg.waitForTimeout(150); const ids=await pg.evaluate(()=>[...document.querySelectorAll('#page .titem.ot-owned')].map(e=>(e.querySelector('[data-id]')||e).getAttribute('data-id')||e.innerText.slice(0,30))); ids.forEach(x=>ots.add(x)); }
 console.log('order-trend shown(distinct)', ots.size, 'stored', Object.keys(JSON.parse(SNAP.orderTrendOwned)).length);
 await pg.goto(H+'codes.html'); await pg.waitForTimeout(1800); await openAll();
 console.log('codes', await pg.evaluate(()=>document.getElementById('page').innerText.match(/受け取り済み|受取済|受け取った/g)?.length||0), 'received checks', await pg.evaluate(()=>document.querySelectorAll('#page [aria-pressed="true"], #page .is-received, #page .done, #page .checked').length), 'stored', Object.keys(JSON.parse(SNAP.receivedCodes)).length);
 await pg.goto(H+'pet.html'); await pg.waitForTimeout(2000);
 const petInfo=async()=>pg.evaluate(()=>({like:document.querySelectorAll('.pet-food.like').length, dislike:document.querySelectorAll('.pet-food.dislike').length, given:document.querySelectorAll('.pet-food.given').length}));
 console.log('pet1(dog)', JSON.stringify(await petInfo()));
 await pg.click('[data-pet-id="2"]'); await pg.waitForTimeout(500); console.log('pet2(cat, legacy key)', JSON.stringify(await petInfo()));
 console.log('errors', errs); await b.close(); })();
