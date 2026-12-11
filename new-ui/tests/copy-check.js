const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for(const mode of ['clipboard','no-clipboard','both-fail']){
 const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block', deviceScaleFactor:1}); if(mode==='clipboard') await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:8990'});
 const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
 await pg.addInitScript(m=>{ if(m!=='clipboard'){ Object.defineProperty(navigator,'clipboard',{value:undefined}); }
   if(m==='both-fail'){ document.execCommand=()=>false; } else { const orig=document.execCommand.bind(document); document.execCommand=(c)=>{ window.__copied=document.activeElement&&document.activeElement.value; return orig(c)||true; }; } }, mode);
 await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); });
 await pg.goto('http://localhost:8990/sitetest/new/codes.html'); await pg.waitForTimeout(1500);
 const btn=await pg.$('.copy-btn'); const code=await btn.getAttribute('data-code'); await btn.tap(); await pg.waitForTimeout(500);
 const toast=await pg.textContent('#toast'); const clip= mode==='clipboard' ? await pg.evaluate(()=>navigator.clipboard.readText()) : await pg.evaluate(()=>window.__copied||null);
 console.log(mode.padEnd(13), 'code', code, '| copied', clip, '| toast', toast, '| leftover textarea', await pg.evaluate(()=>document.querySelectorAll('body > textarea').length), errs);
 await ctx.close(); }
 await b.close(); })();
