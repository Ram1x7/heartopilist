// あとから読むデータ（ペット・実績・商店・オーダートレンド・マップの区域）：ホームから画面の中で移ったときと、
// そのページを直接開いたときで、表示が同じか（日本語・英語）。マップの窓（図鑑の詳細の「地図で見る」）も
const { chromium, devices } = require('playwright');
const H='http://localhost:8991/sitetest/new/';
const R={pet:'pet.html',achievements:'achievements.html',shop:'shop.html','order-trend':'order-trend.html',map:'map.html'};
(async()=>{ const b=await chromium.launch();
 for(const lang of ['ja','en']){
  const mk=async()=>{ const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block', timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); const errs=[], reqs=[];
   pg.on('pageerror',e=>errs.push(e.message.slice(0,120))); pg.on('request',r=>{ if(/js\/data-/.test(r.url())) reqs.push(r.url().split('/').pop()); });
   await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
   await pg.goto('http://localhost:8991/robots.txt'); await pg.evaluate(l=>{ localStorage.setItem('lang',l); localStorage.setItem('lastSeenUpdateId','99999'); localStorage.setItem('hatopiUi_helpSeen','{"pet":1,"achievements":1,"shop":1,"order-trend":1,"map":1,"zukan":1}'); localStorage.setItem('pets','[{"id":1,"name":"ポチ","type":"dog"}]'); }, lang);
   return {ctx,pg,errs,reqs}; };
  const text=pg=>pg.evaluate(()=>document.getElementById('page').innerText.replace(/\d{1,2}:\d{2}:\d{2}/g,'').replace(/\s+/g,' ').trim());
  for(const [r,f] of Object.entries(R)){
   const a=await mk(); await a.pg.goto(H+f); await a.pg.waitForTimeout(1800); const direct=await text(a.pg); await a.ctx.close();
   const c=await mk(); await c.pg.goto(H); await c.pg.waitForTimeout(1500); const before=[...c.reqs];
   await c.pg.evaluate(f=>{ const a=document.createElement('a'); a.href=f; document.body.appendChild(a); a.click(); }, f); await c.pg.waitForTimeout(2500);
   const spa=await text(c.pg); const loaded=c.reqs.filter(x=>!before.includes(x));
   console.log(lang, r.padEnd(12), direct===spa?'同じ':'ちがう', '| 文字数', direct.length, spa.length, '| あとから読んだ', loaded.join(' '), '| errors', c.errs.concat(a.errs));
   if(direct!==spa){ let i=0; while(direct[i]===spa[i]) i++; console.log('   direct:', direct.slice(Math.max(0,i-40),i+80)); console.log('   spa   :', spa.slice(Math.max(0,i-40),i+80)); }
   await c.ctx.close(); }
  // 図鑑の詳細から「地図で見る」
  const m=await mk(); await m.pg.goto(H+'index.html#zukan'); await m.pg.waitForTimeout(1500); const before=[...m.reqs];
  await m.pg.click('#page .titem .hit'); await m.pg.waitForTimeout(500); await m.pg.click('.cm-maplink'); await m.pg.waitForTimeout(2500);
  const ok=await m.pg.evaluate(()=>{ const b=document.querySelector('#mapEmbedModal .map-embed-body'); return b ? b.querySelectorAll('img, .map-pin, button').length : -1; });
  console.log(lang, 'マップの窓', 'items', ok, '| あとから読んだ', m.reqs.filter(x=>!before.includes(x)).join(' '), '| errors', m.errs); await m.ctx.close();
 }
 await b.close(); })();
