// 図鑑の検索：今のサイト（js/main.js・foods.html）の決まりで数えた件数と、新しい画面で検索した件数を比べる
const { chromium, devices } = require('playwright'); const fs=require('fs'), vm=require('vm');
const R='/home/user/heartopilist/js/'; const c={}; vm.createContext(c);
for(const f of ['fish','bugs','birds','sand','snow','shell','kabotya','foods']) vm.runInContext(fs.readFileSync(R+'data-'+f+'.js','utf8').replace(/^(const|let) /mg,'var '),c);
const CAT={fish:'fishData',bug:'bugData',bird:'birdData',sand:'sandData',snow:'snowData',shell:'shellData',kabotya:'kabotyaData',food:'foodsData'};
function oldCount(cat, kw, lang){ const k=kw.toLowerCase(); return c[CAT[cat]].filter(x=>{
  if(cat==='food') return x.name.toLowerCase().includes(k) || ((x.nameI18n||{})[lang]||x.name).toLowerCase().includes(k) || (x.materials||[]).some(m=>m.includes(kw));
  const dn=((x.nameI18n||{})[lang])||x.name, dl=((x.locationI18n||{})[lang])||x.location||'';
  return (x.name||'').toLowerCase().includes(k)||(x.location||'').toLowerCase().includes(k)||dn.toLowerCase().includes(k)||dl.toLowerCase().includes(k)||Object.values(x.nameI18n||{}).some(n=>(n||'').toLowerCase().includes(k)); }).length; }
const CASES=[['ja','fish','川'],['ja','fish','海'],['ja','fish','European'],['ja','bug','森'],['ja','bird','そよ風'],['ja','sand','浜'],['ja','food','野菜'],['ja','food','いちご'],['en','fish','River'],['en','fish','川'],['en','bird','Forest'],['ja','shell','海']];
(async()=>{ const b=await chromium.launch(); const errs=[];
 for(const lang of ['ja','en']){
  const ctx=await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(l=>{ localStorage.setItem('lang',l); localStorage.setItem('lastSeenUpdateId','99'); localStorage.setItem('hatopiUi_a2hs','true'); localStorage.setItem('hatopiUi_helpSeen','{"zukan":1}'); }, lang);
  await pg.goto('http://localhost:8990/sitetest/new/index.html#zukan'); await pg.waitForTimeout(1500);
  for(const [l,cat,kw] of CASES.filter(x=>x[0]===lang)){
   await pg.click('[data-zukan-cat="'+cat+'"]'); await pg.waitForTimeout(300);
   const ph=await pg.getAttribute('#zukanSearch','placeholder');
   await pg.fill('#zukanSearch', kw); await pg.waitForTimeout(400);
   const n=await pg.evaluate(()=>document.querySelectorAll('#page .titem').length);
   const o=oldCount(cat,kw,lang);
   console.log(lang, cat.padEnd(7), kw.padEnd(9), '新しい画面', String(n).padStart(3), '| 今のサイトの決まり', String(o).padStart(3), n>=o?(n===o?'同じ':'新しい画面のほうが多い'):'★少ない', '|', ph);
   await pg.fill('#zukanSearch', ''); await pg.waitForTimeout(200); }
  await ctx.close(); }
 console.log('errors', errs); await b.close(); })();
