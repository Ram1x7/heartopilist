// iPhone の画面の大きさで全ページを開き、横のはみ出し・小さすぎるボタン・入力欄の文字の大きさを調べる。
// ノッチ・ホームバーの余白（env(safe-area-inset-*)）は、iPhone 15 と同じ値を入れて確かめる
const { chromium, devices } = require('playwright');
const OUT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/iphone/';
const H='http://localhost:8990/sitetest/new/';
const ROUTES={home:'',now:'index.html#now',zukan:'index.html#zukan',foods:'foods.html',garden:'garden.html',pet:'pet.html',events:'events.html',gacha:'events.html#gacha',codes:'codes.html',faq:'faq.html',achievements:'achievements.html',map:'map.html',shop:'shop.html','order-trend':'order-trend.html',videos:'videos.html',art:'index.html#art',updates:'updates.html',record:'index.html#record',contact:'index.html#contact',privacy:'legal.html',terms:'legal.html#terms'};
const DEV=[['iPhone SE',{top:20,bottom:0}],['iPhone 13 Mini',{top:50,bottom:34}],['iPhone 15',{top:59,bottom:34}],['iPhone 15 Pro Max',{top:59,bottom:34}],['iPhone 15 landscape',{top:0,bottom:21,left:59,right:59}]];
const shots=process.argv[2]==='shots';
(async()=>{ const b=await chromium.launch(); const report={};
 for(const [dn,inset] of DEV){
  const d=devices[dn]; const ctx=await b.newContext({...d, serviceWorkers:'block', timezoneId:'Asia/Tokyo', deviceScaleFactor:1}); const pg=await ctx.newPage(); const errs=[];
  pg.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(x=>/app\.css/.test(x), async r=>{ const x=await r.fetch(); let t=await x.text();
    for(const side of ['top','bottom','left','right']) t=t.replace(new RegExp('env\\(safe-area-inset-'+side+'(\\s*,[^)]*)?\\)','g'), (inset[side]||0)+'px');
    r.fulfill({response:x, body:t, headers:{...x.headers(),'content-type':'text/css'}}); });
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.goto(H+'robots.txt'); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); localStorage.setItem('hatopiUi_helpSeen', JSON.stringify({home:1,now:1,zukan:1,foods:1,garden:1,pet:1,"info/event":1,"info/gacha":1,"info/codes":1,"info/faq":1,achievements:1,shop:1,"order-trend":1,map:1,videos:1,art:1,updates:1,record:1})); });
  for(const [r,u] of Object.entries(ROUTES)){
   await pg.goto(H+u); await pg.waitForTimeout(1300);
   const res=await pg.evaluate(()=>{
     const vw=innerWidth, out={hscroll:document.documentElement.scrollWidth-vw, over:[], small:[], inputs:[]};
     const seen=new Set();
     for(const el of document.querySelectorAll('body *')){
       const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') continue;
       const rc=el.getBoundingClientRect(); if(!rc.width||!rc.height) continue;
       // 横にはみ出している（横スクロールの中・隠れている親の中は除く）
       if(rc.right>vw+1||rc.left<-1){ let p=el.parentElement, clipped=false; while(p&&p!==document.body){ const pc=getComputedStyle(p); if(/(auto|scroll|hidden|clip)/.test(pc.overflowX)){clipped=true;break;} p=p.parentElement; }
         if(!clipped){ const k=(el.className&&el.className.baseVal===undefined?el.className:el.tagName)+''; if(!seen.has(k)){seen.add(k); out.over.push(k.slice(0,40)+' '+Math.round(rc.left)+'..'+Math.round(rc.right));} } }
       // おしにくい小さいボタン（24px 未満）
       if(el.matches('button,a[href],[role=tab],input[type=checkbox],select') && (rc.width<24||rc.height<24)){ const k='small:'+(el.className||el.tagName)+''; if(!seen.has(k)){seen.add(k); out.small.push(((el.className||el.tagName)+'').slice(0,40)+' '+Math.round(rc.width)+'x'+Math.round(rc.height)+' "'+(el.getAttribute('aria-label')||el.textContent||'').trim().slice(0,12)+'"');} }
       // iPhone は、16px 未満の入力欄をおすと画面を拡大する（今は拡大しない設定なので起きないが、記録しておく）
       if(el.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea') && parseFloat(cs.fontSize)<16){ out.inputs.push((el.id||el.className||el.tagName)+' '+cs.fontSize); }
     }
     return out; });
   (report[r] ||= {})[dn]=res;
   if(shots && (dn==='iPhone 15'||dn==='iPhone SE'||dn==='iPhone 15 landscape')) await pg.screenshot({path:OUT+dn.replace(/ /g,'_')+'-'+r+'.png'});
  }
  report._errors=(report._errors||[]).concat(errs.map(e=>dn+': '+e));
  await ctx.close(); }
 require('fs').writeFileSync(OUT+'report.json', JSON.stringify(report,null,1));
 for(const [r,v] of Object.entries(report)){ if(r==='_errors') continue;
   for(const [dn,x] of Object.entries(v)){ if(x.hscroll>0||x.over.length||x.small.length||x.inputs.length) console.log(r.padEnd(12), dn.padEnd(20), 'hscroll',x.hscroll, 'over',JSON.stringify(x.over.slice(0,4)), '\n'+' '.repeat(34)+'small',JSON.stringify(x.small.slice(0,6)), 'inputs<16',JSON.stringify(x.inputs.slice(0,3))); } }
 console.log('errors', report._errors);
 await b.close(); })();
