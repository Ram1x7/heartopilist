// 新しい画面にしないページ（アート・楽譜・建築・カード）が、今までどおり開けて、エラーや読めないファイルが無いか
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for (const p of ['art-create.html','art-convert.html','music.html','build.html','profile-card.html']){
  const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); const errs=[], bad=[];
  pg.on('pageerror',e=>errs.push(e.message.slice(0,100))); pg.on('response',r=>{ if(r.status()>=400) bad.push(r.status()+' '+r.url().replace(/^.*?sitetest\/new\//,'')); });
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.goto('http://localhost:8990/sitetest/new/'+p); await pg.waitForTimeout(2500);
  const navs=await pg.$$eval('a.site-nav-item', as=>as.map(a=>a.getAttribute('href')).join(' '));
  console.log(p.padEnd(18), 'errors', JSON.stringify(errs), 'bad', JSON.stringify(bad), '\n   nav:', navs);
  // ナビの「料理」を押すと新しい画面の料理ページが開く
  if(p==='art-create.html'){ await pg.click('a.site-nav-item[href="./foods.html"]').catch(e=>console.log('click fail',e.message)); await pg.waitForTimeout(2000);
    console.log('   -> foods:', await pg.evaluate(()=>location.pathname.split('/').pop()+' | '+!!document.querySelector('meta[name="hatopi-urls"]')+' | '+(document.querySelector('#page h1,#page h2')||{}).textContent)); }
  await ctx.close(); }
 await b.close(); })();
