const { chromium } = require('playwright'); const fs=require('fs');
const SNAP=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const H='http://localhost:8990/sitetest/new/';
const FB_APP=`self.firebase={apps:[],initializeApp(c){this.apps.push(c);self.__fbInit=(self.__fbInit||0)+1;},messaging(){ self.__fbMessaging=true; self.addEventListener('push',()=>{}); return {}; }};`;
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); const swreq=[];
 await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
 await ctx.route(/gstatic\.com\/firebasejs/, r=>{ swreq.push(r.request().url().split('/').pop()); r.fulfill({status:200, contentType:'application/javascript', body: r.request().url().includes('app-compat') ? FB_APP : ''}); });
 await ctx.route(u=>{ const h=new URL(u).host; return !h.startsWith('localhost') && !h.includes('gstatic'); }, r=>r.fulfill({status:200, body:''}));
 await pg.goto(H+'robots.txt'); await pg.evaluate(s=>{ localStorage.clear(); Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)); localStorage.setItem('lastSeenUpdateId','999'); }, SNAP);
 const state=async(label)=>{ await pg.waitForTimeout(2500); const r=await pg.evaluate(async()=>{ const regs=await navigator.serviceWorker.getRegistrations(); return regs.map(g=>({scope:new URL(g.scope).pathname, script:(g.active||g.waiting||g.installing||{}).scriptURL})); });
   const ws=ctx.serviceWorkers(); const inner=[]; for(const w of ws){ try{ inner.push(await w.evaluate(()=>({url:location.pathname, fb:!!self.__fbMessaging, init:self.__fbInit||0, cache:typeof CACHE_NAME!=='undefined'?CACHE_NAME:null}))); }catch(e){ inner.push('eval failed '+e.message.slice(0,60)); } }
   console.log(label.padEnd(40), JSON.stringify(r), JSON.stringify(inner.slice(-1))); };
 // 1) 今のページと同じく firebase-messaging-sw.js を登録（古い garden.html の動き）
 await pg.goto(H+'index.html'); await pg.waitForTimeout(1500);
 const before=await pg.evaluate(()=>JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))));
 await pg.evaluate(()=>navigator.serviceWorker.register('./firebase-messaging-sw.js')); await state('register firebase-messaging-sw.js');
 // 2) 新しい画面を開く（service-worker.js を登録）→ 入れかわっても通知のしくみが残る
 await pg.goto(H+'foods.html'); await state('open new UI (service-worker.js)');
 await pg.evaluate(()=>navigator.serviceWorker.register('./firebase-messaging-sw.js')); await state('register firebase-messaging-sw.js again');
 await pg.evaluate(()=>navigator.serviceWorker.register('./service-worker.js')); await state('register service-worker.js again');
 const after=await pg.evaluate(()=>JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))));
 const cacheNames=await pg.evaluate(()=>caches.keys());
 console.log('firebase sdk requests', swreq.length, '| caches', cacheNames, '| localStorage unchanged by SW:', before===after ? 'yes' : 'NO');
 if(before!==after){ const a=JSON.parse(before), c=JSON.parse(after); for(const k of new Set([...Object.keys(a),...Object.keys(c)])) if(a[k]!==c[k]) console.log('  diff', k, String(a[k]).slice(0,60), '->', String(c[k]).slice(0,60)); }
 console.log('errors', errs); await b.close(); })();
