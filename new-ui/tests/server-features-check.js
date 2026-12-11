const { chromium } = require('playwright');
const B='http://localhost:8990/realtest/heartopilist/';
const FB_STUB = `window.firebase={apps:[],initializeApp(c){this.apps.push(c);window.__fbConfig=c;},messaging(){return {onMessage(f){window.__onMsg=f;},getToken(o){window.__getTokenOpts=o; if(typeof Notification==='undefined'||Notification.permission!=='granted') return Promise.reject(new Error('no permission')); return Promise.resolve('TOKEN123');}};}};`;
async function newPage(b, opts){
  const ctx=await b.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  const reqs=[];
  await pg.route(u=>{ const p=new URL(u).pathname; return new URL(u).host.startsWith('localhost') && (p.endsWith('.html')||p.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await pg.route(/googletagmanager\.com/, r=>{ reqs.push('GA '+r.request().url()); r.fulfill({status:200, contentType:'application/javascript', body:''}); });
  await pg.route(/gstatic\.com\/firebasejs/, r=>{ reqs.push('FB '+r.request().url().split('/').pop()); r.fulfill({status:200, contentType:'application/javascript', body: r.request().url().includes('messaging')? '' : FB_STUB}); });
  await pg.route(/registertimer|canceltimer/, r=>{ reqs.push((r.request().url().includes('register')?'REGISTER ':'CANCEL ')+r.request().postData()); r.fulfill({status: opts.regStatus||200, body:'{}'}); });
  await pg.route(/youtube/, r=>r.fulfill({status:200, contentType:'text/html', body:''}));
  await pg.addInitScript(o=>{
    if(!sessionStorage.getItem('__init')){ sessionStorage.setItem('__init','1'); localStorage.clear(); localStorage.setItem('lang','ja'); Object.entries(o.ls||{}).forEach(([k,v])=>localStorage.setItem(k,v)); }
    window.__swReg=[];
    if(navigator.serviceWorker){ navigator.serviceWorker.register=(u)=>{ window.__swReg.push(u); return Promise.resolve({scope:'./'}); }; Object.defineProperty(navigator.serviceWorker,'ready',{get(){return Promise.resolve({});}}); }
    if(o.notif==='none'){ delete window.Notification; }
    else if(o.notif){ let perm=o.notif; window.Notification=function(){}; Object.defineProperty(window.Notification,'permission',{get(){return perm;}}); window.Notification.requestPermission=()=>{ perm=o.answer||perm; return Promise.resolve(perm); }; }
  }, opts);
  return {ctx,pg,errs,reqs};
}
(async()=>{ const b=await chromium.launch();
 // A) アクセス解析・アプリ化
 { const {ctx,pg,errs,reqs}=await newPage(b,{});
   await pg.goto(B+'foods.html'); await pg.waitForTimeout(1500);
   console.log('A ga script:', reqs.filter(x=>x.startsWith('GA')).length, 'config:', await pg.evaluate(()=>JSON.stringify((window.dataLayer||[]).map(a=>Array.from(a)).filter(a=>a[0]==='config'))), 'sw:', await pg.evaluate(()=>window.__swReg));
   await pg.goto(B+'legal.html'); await pg.waitForTimeout(1300); await pg.click('#gaOff'); await pg.waitForTimeout(300);
   console.log('A toggle off -> stored', await pg.evaluate(()=>localStorage.getItem('hatopiUi_gaOff')), 'ga-disable', await pg.evaluate(()=>window['ga-disable-G-92DMJB0KET']));
   const n0=reqs.filter(x=>x.startsWith('GA')).length; await pg.goto(B+'index.html'); await pg.waitForTimeout(1300);
   console.log('A after off, GA loads on next page:', reqs.filter(x=>x.startsWith('GA')).length-n0, 'gtag defined:', await pg.evaluate(()=>typeof window.gtag));
   console.log('A errors', errs); await ctx.close(); }
 // B) アップデートのお知らせ
 for (const [label, ls, page] of [['first visit',{},''],['engaged, seen old',{checkedData:'{"fish_1":true}', lastSeenUpdateId:'1'},''],['engaged, no record',{checkedData:'{"fish_1":true}'},''],['already seen latest',{checkedData:'{"fish_1":true}', lastSeenUpdateId:'99999'},''],['on updates page',{checkedData:'{"fish_1":true}', lastSeenUpdateId:'1'},'updates.html']]){
   const {ctx,pg,errs}=await newPage(b,{ls}); await pg.goto(B+page); await pg.waitForTimeout(1600);
   const shown=await pg.evaluate(()=>!!document.querySelector('.up-overlay')); const title=await pg.evaluate(()=>(document.querySelector('.up-title')||{}).innerText||'');
   if(shown && label==='engaged, seen old') await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/feat_popup.png'});
   if(shown){ await pg.click('.up-close'); await pg.waitForTimeout(200); }
   console.log('B', label.padEnd(20), 'shown', shown, title, '| seenId now', await pg.evaluate(()=>localStorage.getItem('lastSeenUpdateId')), 'errors', errs.length);
   await ctx.close(); }
 // C) 収穫通知
 async function openCrop(pg){ await pg.goto(B+'garden.html'); await pg.waitForTimeout(1500); await pg.click('#page .titem'); await pg.waitForTimeout(600); }
 { const {ctx,pg,errs,reqs}=await newPage(b,{notif:'granted'});
   await openCrop(pg);
   console.log('C granted: fb loaded', reqs.filter(x=>x.startsWith('FB')), 'token', await pg.evaluate(()=>localStorage.getItem('fcmToken')), 'sw', await pg.evaluate(()=>window.__swReg));
   await pg.click('[data-gn="register"][data-mode="weed"]'); await pg.waitForTimeout(800);
   const reg=reqs.find(x=>x.startsWith('REGISTER')); const body=JSON.parse(reg.slice(9));
   console.log('C register body keys', Object.keys(body), 'mode', body.mode, 'labels', body.notifyTimes.map(t=>t.label), 'timer saved', await pg.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('gardenNotifTimers')||'{}'))));
   console.log('C toast', await pg.evaluate(()=>(document.getElementById('toast')||{}).innerText));
   await pg.click('[data-gn="cancel"][data-mode="weed"]'); await pg.waitForTimeout(800);
   console.log('C cancel', reqs.filter(x=>x.startsWith('CANCEL')), 'timers', await pg.evaluate(()=>localStorage.getItem('gardenNotifTimers')));
   await pg.evaluate(()=>window.__onMsg({notification:{title:'収穫の時間です'}})); await pg.waitForTimeout(200);
   console.log('C foreground toast', await pg.evaluate(()=>(document.getElementById('toast')||{}).innerText));
   console.log('C errors', errs); await ctx.close(); }
 { const {ctx,pg,errs,reqs}=await newPage(b,{notif:'granted', regStatus:500});
   await openCrop(pg); await pg.click('[data-gn="register"][data-mode="normal"]'); await pg.waitForTimeout(1200);
   console.log('C server error -> timers', await pg.evaluate(()=>localStorage.getItem('gardenNotifTimers')), 'toast', await pg.evaluate(()=>(document.getElementById('toast')||{}).innerText));
   await ctx.close(); }
 { const {ctx,pg,errs,reqs}=await newPage(b,{notif:'default', answer:'denied'});
   await openCrop(pg); console.log('D default: banner before', await pg.evaluate(()=>!!document.querySelector('.notif-banner')));
   await pg.click('[data-gn="register"][data-mode="normal"]'); await pg.waitForTimeout(800);
   console.log('D after register(no permission): banner', await pg.evaluate(()=>(document.querySelector('.notif-banner')||{}).innerText), '| engaged', await pg.evaluate(()=>localStorage.getItem('gardenNotifEngaged')), '| register sent', reqs.filter(x=>x.startsWith('REGISTER')).length);
   await pg.screenshot({path:'/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/feat_banner.png'});
   await pg.click('[data-notif-allow]'); await pg.waitForTimeout(600);
   console.log('D after allow->denied banner', await pg.evaluate(()=>(document.querySelector('.notif-banner')||{}).innerText.replace(/\s+/g,' ')));
   console.log('D errors', errs); await ctx.close(); }
 { const {ctx,pg,errs,reqs}=await newPage(b,{notif:'none'});
   await openCrop(pg); await pg.click('[data-gn="register"][data-mode="normal"]'); await pg.waitForTimeout(800);
   console.log('E unsupported banner', await pg.evaluate(()=>(document.querySelector('.notif-banner')||{}).innerText), 'fb loaded', reqs.filter(x=>x.startsWith('FB')).length);
   console.log('E errors', errs); await ctx.close(); }
 await b.close(); })();
