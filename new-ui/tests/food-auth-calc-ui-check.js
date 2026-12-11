const { chromium } = require('playwright');
const H='http://localhost:8990/sitetest/';
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.goto(H+'new/robots.txt'); await pg.evaluate(()=>{ localStorage.clear(); localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','999');
   // 今のページで入れていた値
   localStorage.setItem('food_auth_calc_state', JSON.stringify({foodName:'ミックスジャム', madeCount:100}));
   localStorage.setItem('food_material_inventory', JSON.stringify({'果物ならなんでもOK':50})); });
 await pg.goto(H+'new/foods.html'); await pg.waitForTimeout(1600);
 await pg.click('#openAuthCalc'); await pg.waitForTimeout(500);
 const v=await pg.evaluate(()=>({food:document.getElementById('facFood').value, made:document.getElementById('facMade').value, prog:document.querySelector('.fac-progress').innerText.replace(/\s+/g,' '), short:document.getElementById('facShort').innerText.replace(/\s+/g,' ').slice(0,120)}));
 console.log('opened with saved state:', JSON.stringify(v));
 await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/calc_1.png'});
 // 操作：料理を変える→作成済み→所持数→分解→手入力
 await pg.selectOption('#facFood', {label:'ティラミス'}).catch(async()=>{ const opts=await pg.$$eval('#facFood option', o=>o.map(x=>x.value)); await pg.selectOption('#facFood', opts[5]); });
 await pg.waitForTimeout(300); await pg.fill('#facMade','40'); await pg.waitForTimeout(200);
 const have=await pg.$('.fac-have'); await have.fill('25'); await pg.waitForTimeout(200);
 const tg=await pg.$('[data-bd]'); if(tg){ await tg.check(); await pg.waitForTimeout(300); }
 const add=await pg.$('.fac-add'); if(add){ await add.click(); await pg.waitForTimeout(200); await pg.fill('.fac-free [data-field="name"]','いちご'); await pg.fill('.fac-free [data-field="qty"]','1'); await pg.waitForTimeout(200); }
 await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/calc_2.png', fullPage:false});
 const st=await pg.evaluate(()=>Object.fromEntries(['food_auth_calc_state','food_material_inventory','food_auth_calc_breakdown','food_auth_calc_freeform'].map(k=>[k,localStorage.getItem(k)])));
 console.log('stored after new UI:', JSON.stringify(st));
 // 今のページで開くと同じ値が出る
 await pg.goto(H+'old/foods.html'); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ const c=document.getElementById('updatePopupCloseBtn'); if(c) c.click(); const t=document.querySelector('.tutorial-overlay, .tut-overlay'); if(t) t.remove(); });
 await pg.evaluate(()=>document.getElementById('calcOpenBtn').click()); await pg.waitForTimeout(500);
 console.log('old page shows:', JSON.stringify(await pg.evaluate(()=>({food:document.getElementById('calcFoodSelect').value, made:document.getElementById('calcMadeInput').value, have:[...document.querySelectorAll('.calc-material-input')].map(i=>i.value), bd:[...document.querySelectorAll('.calc-breakdown-checkbox')].map(c=>c.checked), ff:[...document.querySelectorAll('.calc-freeform-name')].map(i=>i.value)}))));
 // 英語
 await pg.goto(H+'new/robots.txt'); await pg.evaluate(()=>localStorage.setItem('lang','en')); await pg.goto(H+'new/foods.html'); await pg.waitForTimeout(1800); await pg.click('#openAuthCalc'); await pg.waitForTimeout(500);
 console.log('en:', await pg.evaluate(()=>document.getElementById('openAuthCalc').innerText+' | '+document.getElementById('infoHeadLabel').innerText+' | '+document.querySelector('.fac-progress').innerText.replace(/\s+/g,' ')+' | '+[...document.querySelectorAll('.fac-sec')].map(e=>e.innerText).join(',')));
 await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/calc_en.png'});
 console.log('errors', errs); await b.close(); })();
