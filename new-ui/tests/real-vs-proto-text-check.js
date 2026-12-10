const { chromium } = require('playwright');
const MAP={home:'',now:'index.html#now',zukan:'index.html#zukan',foods:'foods.html',garden:'garden.html',pet:'pet.html',info:'events.html',achievements:'achievements.html',codes:'codes.html',events:'events.html',faq:'faq.html',map:'map.html',shop:'shop.html','order-trend':'order-trend.html',videos:'videos.html',art:'index.html#art',updates:'updates.html',privacy:'legal.html',terms:'legal.html#terms',contact:'index.html#contact',record:'index.html#record'};
const lang=process.argv[2]||'ja';
(async()=>{ const b=await chromium.launch(); const out={}; const errsAll={};
 for(const mode of ['proto','real']){
  const ctx=await b.newContext({viewport:{width:390,height:800}, timezoneId:'Asia/Tokyo', serviceWorkers:'block'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,150)));
  const fails=[]; pg.on('requestfailed',r=>fails.push(r.url())); pg.on('response',r=>{ if(r.status()>=400) fails.push(r.status()+' '+r.url()); });
  await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.addInitScript(l=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i','1'); localStorage.clear(); } localStorage.setItem('lang',l); localStorage.setItem('lastSeenUpdateId','999'); }, lang);
  await pg.clock.setFixedTime(1796880000000+3*3600000);
  for(const r of Object.keys(MAP)){
    const url = mode==='proto' ? 'http://localhost:8990/hatopi-base-ui-prototype.html#'+r : 'http://localhost:8990/sitetest/new/'+MAP[r];
    await pg.goto(url); await pg.waitForTimeout(r==='map'?2500:1300);
    out[mode+r]=await pg.evaluate(()=>{ const c=document.querySelector('.srv-row'); if(c) c.remove(); return document.getElementById('page').innerText.replace(/\s+/g,' '); });
  }
  errsAll[mode]=errs; console.log(mode,'errors',errs.slice(0,4),'failed requests',[...new Set(fails)].slice(0,6)); await ctx.close(); }
 let n=0; for(const r of Object.keys(MAP)){ const A=out['proto'+r],B=out['real'+r]; if(A!==B){ n++; let i=0; while(A[i]===B[i]) i++; let j=0; while(j<A.length-i && A[A.length-1-j]===B[B.length-1-j]) j++; console.log('DIFF',r,'\n  proto:',A.slice(Math.max(0,i-30),A.length-j+30).slice(0,240),'\n  real :',B.slice(Math.max(0,i-30),B.length-j+30).slice(0,240)); } }
 console.log(lang,'routes differing',n); await b.close(); })();
