const { chromium } = require('playwright'); const fs=require('fs');
const SNAP=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const H='http://localhost:8990/sitetest/';
const OLD=['index.html','foods.html','garden.html','pet.html','achievements.html','codes.html','events.html','faq.html','shop.html','order-trend.html','map.html','videos.html','updates.html','legal.html'];
const NEW=['','index.html#now','index.html#zukan','index.html#record','index.html#contact','index.html#art','foods.html','garden.html','pet.html','achievements.html','events.html','events.html#gacha','codes.html','faq.html','shop.html','order-trend.html','map.html','videos.html','updates.html','legal.html','legal.html#terms'];
async function mk(b){ const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await ctx.route(u=>{ const x=new URL(u); return x.host.startsWith('localhost') && (x.pathname.endsWith('.html')||x.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await ctx.route(u=>!new URL(u).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await pg.goto(H+'new/robots.txt'); await pg.evaluate(s=>{ localStorage.clear(); Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)); }, SNAP);
  return {ctx,pg,errs}; }
const dump=pg=>pg.evaluate(()=>{ const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); o[k]=localStorage.getItem(k);} return o; });
async function tourOld(pg){ for(const u of OLD){ await pg.goto(H+'old/'+u); await pg.waitForTimeout(1200); const c=await pg.$('#updatePopupCloseBtn'); if(c){ await c.click(); } } }
async function tourNew(pg){ for(const u of NEW){ await pg.goto(H+'new/'+u); await pg.waitForTimeout(1100); const c=await pg.$('.up-close'); if(c){ await c.click(); } }
  // 詳細や一覧を開くだけ（記録はしない）
  await pg.goto(H+'new/index.html#zukan'); await pg.waitForTimeout(1200); await pg.click('#page .titem .hit'); await pg.waitForTimeout(500); await pg.keyboard.press('Escape');
  await pg.goto(H+'new/'); await pg.waitForTimeout(1200); await pg.click('#openTasksBtn'); await pg.waitForTimeout(400); await pg.keyboard.press('Escape');
  await pg.goto(H+'new/index.html#now'); await pg.waitForTimeout(1200); }
function diff(a,b){ const out=[]; const ks=new Set([...Object.keys(a),...Object.keys(b)]); for(const k of [...ks].sort()){ if(!(k in a)) out.push('+ '+k+' = '+String(b[k]).slice(0,80)); else if(!(k in b)) out.push('- '+k); else if(a[k]!==b[k]) out.push('~ '+k+': '+String(a[k]).slice(0,70)+'  →  '+String(b[k]).slice(0,70)); } return out; }
(async()=>{ const b=await chromium.launch();
 const o=await mk(b); await tourOld(o.pg); const LS_OLD=await dump(o.pg); console.log('OLD errors', o.errs.length, o.errs.slice(0,3)); await o.ctx.close();
 const n=await mk(b); await tourNew(n.pg); const LS_NEW=await dump(n.pg); console.log('NEW errors', n.errs); 
 // 表示の確認：記録の数と、画面で記録済みになっている数
 await n.pg.goto(H+'new/index.html#zukan'); await n.pg.waitForTimeout(1300);
 const cats=await n.pg.$$eval('[data-zukan-cat]', bs=>bs.map(b=>b.getAttribute('data-zukan-cat')));
 const shown={};
 for(const c of cats){ await n.pg.click('[data-zukan-cat="'+c+'"]'); await n.pg.waitForTimeout(500);
   await n.pg.evaluate(()=>document.querySelectorAll('details:not([open])').forEach(d=>d.open=true)); await n.pg.waitForTimeout(200);
   shown[c]=await n.pg.evaluate(()=>({comp:document.querySelectorAll('#page .titem.is-comp').length, auth:document.querySelectorAll('#page .titem.is-auth').length, all:document.querySelectorAll('#page .titem').length})); }
 console.log('SHOWN', JSON.stringify(shown));
 await n.ctx.close();
 const m=await mk(b); await tourNew(m.pg); await tourOld(m.pg); const LS_MIX=await dump(m.pg); console.log('MIX errors', m.errs.length); await m.ctx.close();
 console.log('\n== 今のサイトだけ使ったとき（元の記録との差）'); diff(SNAP,LS_OLD).forEach(x=>console.log('  '+x));
 console.log('\n== 新しい画面だけ使ったとき（元の記録との差）'); diff(SNAP,LS_NEW).forEach(x=>console.log('  '+x));
 console.log('\n== 新しい画面と今のサイトの差'); diff(LS_OLD,LS_NEW).forEach(x=>console.log('  '+x));
 console.log('\n== 新しい画面→今のサイト の順に使ったときと、今のサイトだけの差'); diff(LS_OLD,LS_MIX).forEach(x=>console.log('  '+x));
 fs.writeFileSync(process.argv[3], JSON.stringify({SNAP,LS_OLD,LS_NEW,LS_MIX,shown},null,1));
 await b.close(); })();
