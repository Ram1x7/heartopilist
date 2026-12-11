const { chromium } = require('playwright');
const B='http://localhost:8990/realtest/heartopilist/';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(u=>{ const p=new URL(u).pathname; return p.endsWith('.html')||p.endsWith('/'); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await pg.addInitScript(()=>{ localStorage.setItem('lang','ja'); });
 const st=async()=>pg.evaluate(()=>({url:location.pathname.split('/').pop()+location.search+location.hash, title:document.title, h1:(document.querySelector('#page .ph-title')||{}).innerText||'(home)', nav:(document.querySelector('.tabbar a.active, .tabbar .active')||{}).innerText||'', marker:window.__mk||0, hashLinks:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h!=='#page'&&h!=='#'), embed:document.body.classList.contains('embed-mode')}));
 const show=async(l)=>{ const s=await st(); console.log(l.padEnd(28), JSON.stringify(s)); return s; };
 for (const u of ['','index.html','index.html#now','index.html#zukan','index.html#record','index.html#contact','index.html#art','foods.html','garden.html','pet.html','achievements.html','events.html','events.html#gacha','codes.html','faq.html','map.html','shop.html','order-trend.html','videos.html','videos.html?cat=rainbow_day','updates.html','legal.html','legal.html#terms']){
   await pg.goto(B+u); await pg.waitForTimeout(1300); await show('open '+(u||'(dir)')); }
 // 読みなおさずに切りかえ
 await pg.goto(B); await pg.waitForTimeout(1300); await pg.evaluate(()=>{window.__mk=1;});
 await pg.click('.tabbar a[href="./#zukan"]').catch(e=>console.log('no zukan tab', e.message.slice(0,80)));
 await pg.waitForTimeout(900); await show('tab -> zukan');
 await pg.click('.tabbar a[href="pet.html"]').catch(e=>console.log('no pet tab'));
 await pg.waitForTimeout(900); await show('tab -> pet');
 await pg.goBack(); await pg.waitForTimeout(900); await show('back');
 await pg.goBack(); await pg.waitForTimeout(900); await show('back');
 await pg.goForward(); await pg.waitForTimeout(900); await show('forward');
 // 情報のタブ
 await pg.goto(B+'events.html'); await pg.waitForTimeout(1300); await pg.evaluate(()=>{window.__mk=2;});
 for (const t of ['gacha','codes','faq','event']){ await pg.click('[data-info-tab="'+t+'"]'); await pg.waitForTimeout(500); await show('info tab '+t); }
 // 本文へ移動
 await pg.goto(B+'foods.html'); await pg.waitForTimeout(1300); await pg.evaluate(()=>{window.__mk=3; document.querySelector('a.skip').click();}); await pg.waitForTimeout(500); await show('skip link');
 // 地図の loc / embed
 await pg.goto(B+'map.html?loc='+encodeURIComponent('そよ風の海')); await pg.waitForTimeout(2500); console.log('map loc card:', await pg.evaluate(()=>{const c=document.querySelector('.area-detail, .map-area-card, [class*=info-card], [class*=area-card]'); return c? c.innerText.slice(0,60).replace(/\s+/g,' '):'(none)';}));
 await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/url_maploc.png'});
 await pg.goto(B+'map.html?embed=1&loc='+encodeURIComponent('そよ風の海')); await pg.waitForTimeout(2500); await show('map embed'); console.log('header visible:', await pg.evaluate(()=>getComputedStyle(document.querySelector('header.top')).display));
 // ホームのタイルから料理（読みなおさない）
 await pg.goto(B); await pg.waitForTimeout(1300); await pg.evaluate(()=>{window.__mk=4;}); await pg.click('a.tile[href="foods.html"]'); await pg.waitForTimeout(900); await show('home tile foods');
 await pg.reload(); await pg.waitForTimeout(1300); await show('reload');
 console.log('errors', errs); await b.close(); })();
