const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const [lang,dark] of [['ja','false'],['ja','true'],['en','false']]){
  const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:2}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(([l,d])=>{ localStorage.setItem('lang',l); localStorage.setItem('darkMode',d); localStorage.setItem('lastSeenUpdateId','99'); localStorage.setItem('hatopiUi_a2hs','true'); localStorage.setItem('hatopiUi_helpSeen','{"info/faq":1}'); }, [lang,dark]);
  await pg.goto('http://localhost:8990/sitetest/new/faq.html'); await pg.waitForTimeout(1800);
  const a=await pg.$('.qa-form'); const info=await a.evaluate(e=>({href:e.href, target:e.target, text:e.innerText.replace(/\s+/g,' ').slice(0,60)}));
  console.log(lang, dark==='true'?'dark':'light', JSON.stringify(info));
  const box=await a.boundingBox(); await pg.evaluate(y=>scrollTo(0,y), box.y-160); await pg.waitForTimeout(700);
  const b2=await a.boundingBox(); await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/demo/qaform-'+lang+'-'+(dark==='true'?'dark':'light')+'.png', clip:{x:0,y:Math.max(0,b2.y-130),width:393,height:b2.height+260}});
  await ctx.close(); }
 console.log('errors', errs); await b.close(); })();
