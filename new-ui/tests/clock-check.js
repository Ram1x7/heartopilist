const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[];
 const cases=[['12:59:30 晴れ→くもり','2027-03-01T03:59:30Z'],['10:59:30 晴れ→晴れ','2027-03-01T01:59:30Z'],['13:00:05','2027-03-01T04:00:05Z'],['12:58:50→59分へ','2027-03-01T03:58:50Z']];
 for(const [label,t] of cases){ for(const lang of ['ja','en']){
  const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:2, timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await pg.clock.install({time:new Date(t)});
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(l=>{ localStorage.setItem('lang',l); localStorage.setItem('lastSeenUpdateId','99'); localStorage.setItem('hatopiUi_a2hs','true'); localStorage.setItem('hatopiUi_helpSeen','{"home":1,"now":1}'); }, lang);
  const st=async(id)=>pg.evaluate(id=>{ const e=document.getElementById(id); return e ? e.textContent+(e.classList.contains('wx-soon')?' [色あり] '+e.title:' [ふつう]')+' color='+getComputedStyle(e).color : 'なし'; }, id);
  await pg.goto('http://localhost:8990/sitetest/new/'); await pg.waitForTimeout(1200); await pg.clock.runFor(1500);
  const home=await st('srvClock');
  await pg.goto('http://localhost:8990/sitetest/new/index.html#now'); await pg.waitForTimeout(1200); await pg.clock.runFor(1500);
  let now=await st('nowClock');
  if(label.startsWith('12:58')){ await pg.clock.runFor(70000); now+=' → 70秒後: '+await st('nowClock'); }
  console.log(lang, label.padEnd(18), '| ホーム', home, '\n'+' '.repeat(23)+'| いま  ', now);
  if(lang==='ja' && label.startsWith('12:59')){ const box=await (await pg.$('.ph')).boundingBox(); await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/demo/now-clock-soon.png', clip:{x:0,y:0,width:393,height:box.y+box.height}}); }
  if(lang==='ja' && label.startsWith('10:59')){ const box=await (await pg.$('.ph')).boundingBox(); await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/demo/now-clock-normal.png', clip:{x:0,y:0,width:393,height:box.y+box.height}}); }
  await ctx.close(); } }
 console.log('errors', errs); await b.close(); })();
