// 今のサイト（旧画面）の画像の置きかえの前（before）と後（old＝作業中のフォルダ）を並べて撮り、壊れた画像が無いか調べる
const { chromium } = require('playwright');
const OUT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/oldimg/'; require('fs').mkdirSync(OUT,{recursive:true});
const PAGES=['index.html','foods.html','garden.html','pet.html','map.html'];
(async()=>{ const b=await chromium.launch();
 for(const site of ['before','old']){
  const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); const bad=new Set(), errs=[];
  pg.on('pageerror',e=>errs.push(e.message.slice(0,100))); pg.on('response',r=>{ if(r.status()>=400 && /images\//.test(r.url())) bad.add(r.status()+' '+r.url().replace(/^.*?sitetest\/\w+\//,'')); });
  await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.addInitScript(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','999'); ['Index','Foods','Garden','Pet','Map'].forEach(k=>localStorage.setItem('hatopi'+k+'_tutorialDone','1')); });
  const broken={};
  for(const p of PAGES){
    await pg.goto('http://localhost:8990/sitetest/'+site+'/'+p); await pg.waitForTimeout(2000);
    await pg.evaluate(async()=>{ for(let y=0;y<Math.min(document.body.scrollHeight,30000);y+=700){ window.scrollTo(0,y); await new Promise(r=>setTimeout(r,50)); } window.scrollTo(0,0); });
    await pg.waitForTimeout(800);
    broken[p]=await pg.evaluate(()=>[...document.images].filter(i=>i.getAttribute('src') && i.complete && i.naturalWidth===0 && getComputedStyle(i).display!=='none').map(i=>i.getAttribute('src')).slice(0,5));
    await pg.screenshot({path:OUT+site+'_'+p.replace('.html','')+'.png'});
  }
  // 料理の詳細（素材の画像）
  await pg.goto('http://localhost:8990/sitetest/'+site+'/foods.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{ const c=document.querySelector('.item, .food-card, [onclick*="openModal"]'); if(c) c.click(); }); await pg.waitForTimeout(800);
  await pg.screenshot({path:OUT+site+'_foodmodal.png'});
  broken['foodmodal']=await pg.evaluate(()=>[...document.images].filter(i=>i.getAttribute('src') && i.complete && i.naturalWidth===0).map(i=>i.getAttribute('src')).slice(0,5));
  console.log(site,'errors',errs.slice(0,3),'missing',[...bad].slice(0,8),'broken',JSON.stringify(broken));
  await ctx.close(); }
 await b.close(); })();
