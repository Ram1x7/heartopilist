const { chromium } = require('playwright'); const fs=require('fs');
const S='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/';
(async()=>{ const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block', deviceScaleFactor:1}); const pg=await ctx.newPage(); const errs=[];
 pg.on('pageerror',e=>errs.push(e.message.slice(0,100))); pg.on('dialog',d=>d.accept());
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 const H='http://localhost:8990/sitetest/new/';
 await pg.goto(H+'robots.txt'); await pg.evaluate(()=>{ localStorage.clear(); localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); });
 // 試作の帯・試作の文言が無いこと
 for(const u of ['', 'index.html#art', 'index.html#record', 'foods.html']){ await pg.goto(H+u); await pg.waitForTimeout(1500);
   const t=await pg.evaluate(()=>({txt:document.body.innerText, flag:!!document.querySelector('.proto-flag')})); console.log(u||'(home)', '試作:', (t.txt.match(/.{0,20}(試作|プレビュー).{0,20}/g)||[]), '| proto-flag:', t.flag); }
 await pg.goto(H+'index.html#art'); await pg.waitForTimeout(1200);
 const a=await pg.$eval('#page a.btn', a=>a.getAttribute('href')+' | '+a.textContent+' | target='+a.target);
 console.log('art button:', a); await pg.screenshot({path:S+'step8-art.png'});
 await pg.click('#page a.btn'); await pg.waitForTimeout(2000); console.log('after click:', pg.url().split('/').pop(), await pg.title());
 // 今までのホームの「バックアップ・端末移行」の形を読みこむ
 const file={version:1, exportedAt:'2026-12-01T00:00:00.000Z', data:{checkedData:{fish_1:true,fish_2:true}, food_auth:{food_3:true}, pets:[{id:1,name:'ポチ',type:'dog'}], pet_1_dog_food_007:{like:true,dislike:false,given:true}, darkMode:true, gameServer:'asia', fcmToken:'x', 'petitpla-x':{a:1}}};
 fs.writeFileSync(S+'old-site-backup.json', JSON.stringify(file,null,2));
 await pg.goto(H+'index.html#record'); await pg.waitForTimeout(1500);
 const note=await pg.evaluate(()=>[...document.querySelectorAll('#page .note')].map(n=>n.textContent).find(t=>/上書き/.test(t)));
 console.log('note:', note);
 await pg.setInputFiles('#bkImp', S+'old-site-backup.json'); await pg.waitForTimeout(2500);
 const ls=await pg.evaluate(()=>({checkedData:localStorage.getItem('checkedData'), food_auth:localStorage.getItem('food_auth'), pets:localStorage.getItem('pets'), pet:localStorage.getItem('pet_1_dog_food_007'), darkMode:localStorage.getItem('darkMode'), gameServer:localStorage.getItem('gameServer'), fcm:localStorage.getItem('fcmToken'), petit:localStorage.getItem('petitpla-x')}));
 console.log('after import:', JSON.stringify(ls));
 await pg.goto(H+'index.html#zukan'); await pg.waitForTimeout(1500);
 console.log('zukan comp shown:', await pg.evaluate(()=>document.querySelectorAll('#page .titem.is-comp').length));
 console.log('errors', errs); await b.close(); })();
