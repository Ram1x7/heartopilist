// 本サイトの形のページで、画像が全部出るか（読みこめない画像・壊れた画像が無いか）を確かめ、試作と並べて写真を撮る
const { chromium } = require('playwright');
const OUT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/imgcmp/';
require('fs').mkdirSync(OUT,{recursive:true});
const MAP={home:'',now:'index.html#now',zukan:'index.html#zukan',foods:'foods.html',garden:'garden.html',pet:'pet.html',info:'events.html',achievements:'achievements.html',codes:'codes.html',faq:'faq.html',map:'map.html',shop:'shop.html','order-trend':'order-trend.html',videos:'videos.html',art:'index.html#art',updates:'updates.html',record:'index.html#record'};
(async()=>{ const b=await chromium.launch();
 for(const mode of ['real','proto']){
  const ctx=await b.newContext({viewport:{width:390,height:844}, deviceScaleFactor:1, timezoneId:'Asia/Tokyo', serviceWorkers:'block'}); const pg=await ctx.newPage();
  const bad=new Set(), errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  pg.on('response',r=>{ if(r.status()>=400) bad.add(r.status()+' '+r.url().replace(/^.*?8990\//,'')); }); pg.on('requestfailed',r=>{ if(!/youtube|google/.test(r.url())) bad.add('failed '+r.url().replace(/^.*?8990\//,'')); });
  await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.addInitScript(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','999'); });
  await pg.clock.setFixedTime(1796880000000+3*3600000);
  const broken={};
  for(const r of Object.keys(MAP)){
    await pg.goto(mode==='proto' ? 'http://localhost:8990/hatopi-base-ui-prototype.html#'+r : 'http://localhost:8990/sitetest/new/'+MAP[r]);
    await pg.waitForTimeout(r==='map'?3000:1800);
    // ページを下まで見て、遅れて読みこむ画像も読みこませる
    await pg.evaluate(async()=>{ for(let y=0;y<document.body.scrollHeight;y+=600){ window.scrollTo(0,y); await new Promise(r=>setTimeout(r,60)); } window.scrollTo(0,0); });
    await pg.waitForTimeout(800);
    broken[r]=await pg.evaluate(()=>[...document.images].filter(i=>i.getAttribute('src') && i.complete && i.naturalWidth===0).map(i=>i.getAttribute('src').slice(0,60)));
    await pg.screenshot({path:OUT+mode+'_'+r+'.png'});
  }
  console.log(mode,'errors',errs,'| missing files',[...bad].slice(0,10),'| broken <img> per page',JSON.stringify(Object.fromEntries(Object.entries(broken).filter(([k,v])=>v.length).map(([k,v])=>[k,v.length+' '+v.slice(0,2).join(',')]))));
  await ctx.close(); }
 await b.close(); })();
