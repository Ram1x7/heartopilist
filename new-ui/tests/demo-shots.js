const { chromium, devices } = require('playwright');
const OUT='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/demo/';
const H='http://localhost:8990/sitetest/new/';
(async()=>{ const b=await chromium.launch(); const errs=[];
 const mk=async(dev, store)=>{ const ctx=await b.newContext({...devices[dev], serviceWorkers:'block', deviceScaleFactor:2, timezoneId:'Asia/Tokyo'}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(dev+': '+e.message));
  await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.fulfill({status:200, body:''}));
  await ctx.route(x=>{ const y=new URL(x); return y.host.startsWith('localhost') && (y.pathname.endsWith('.html')||y.pathname.endsWith('/')); }, async r=>{ const x=await r.fetch(); r.fulfill({response:x, headers:{...x.headers(),'content-type':'text/html; charset=utf-8'}}); });
  await pg.goto('http://localhost:8990/robots.txt'); await pg.evaluate(s=>{ localStorage.clear(); Object.entries(s).forEach(([k,v])=>localStorage.setItem(k,v)); }, store);
  return {ctx,pg}; };
 const base={lang:'ja', lastSeenUpdateId:'34', hatopiUi_helpSeen:'{"home":1,"zukan":1,"record":1,"foods":1}', hatopiUi_a2hs:'true'};
 // 1) 記録のキラキラ
 let {ctx,pg}=await mk('iPhone 15', base);
 await pg.goto(H+'index.html#zukan'); await pg.waitForTimeout(1500);
 const tile=await pg.$('#page .titem'); const box=await tile.boundingBox();
 await pg.tap('#page .titem .check-btn'); await pg.waitForTimeout(170);
 await pg.screenshot({path:OUT+'1-sparkle.png', clip:{x:box.x-10,y:box.y-14,width:box.width+20,height:box.height+20}});
 await pg.waitForTimeout(900);
 // 詳細の窓の記録ボタン
 await pg.tap('#page .titem:nth-child(2) .hit'); await pg.waitForTimeout(600);
 const rec=await pg.$('#catModal .rec, #catModal .rec-comp'); 
 // 2) 詳細の窓を指で下へ（とちゅう）
 const cdp=await ctx.newCDPSession(pg);
 const t=async(type,y)=>cdp.send('Input.dispatchTouchEvent',{type, touchPoints: type==='touchEnd'?[]:[{x:195,y}]});
 await t('touchStart',160); for(let y=160;y<=330;y+=17){ await t('touchMove',y); await pg.waitForTimeout(16); }
 await pg.waitForTimeout(100); await pg.screenshot({path:OUT+'2-swipe-mid.png'});
 await t('touchEnd',330); await pg.waitForTimeout(600);
 const closed=await pg.evaluate(()=>!document.getElementById('catModal').classList.contains('show'));
 console.log('swipe closed:', closed);
 // 3) スクロールでカードが出る（とちゅう）
 await pg.evaluate(()=>scrollTo(0,900)); await pg.waitForTimeout(120); await pg.screenshot({path:OUT+'3-reveal-mid.png'});
 await pg.waitForTimeout(800); await pg.screenshot({path:OUT+'3-reveal-end.png'});
 await ctx.close();
 // 4) ホーム画面に追加の案内（iPhone・Android）
 for(const [dev,name] of [['iPhone 15','4-a2hs-iphone.png'],['Pixel 7','4-a2hs-android.png']]){
  ({ctx,pg}=await mk(dev, {lang:'ja'})); await pg.goto(H); await pg.waitForTimeout(2600); await pg.screenshot({path:OUT+name});
  console.log(dev,'a2hs shown:', await pg.evaluate(()=>!!document.querySelector('.a2-overlay'))); await ctx.close(); }
 // 5) リニューアルのお知らせ（記録のある人・前のお知らせまで見た人）
 ({ctx,pg}=await mk('iPhone 15', {lang:'ja', lastSeenUpdateId:'33', checkedData:'{"fish_1":true}', hatopiUi_a2hs:'true'}));
 await pg.goto(H); await pg.waitForTimeout(1500); await pg.screenshot({path:OUT+'5-renewal.png'});
 console.log('renewal shown:', await pg.evaluate(()=>document.querySelector('.up-title') && document.querySelector('.up-title').textContent));
 await ctx.close();
 // 6) 記録とバックアップのページ
 ({ctx,pg}=await mk('iPhone 15', base)); await pg.goto(H+'index.html#record'); await pg.waitForTimeout(1500);
 await pg.evaluate(()=>document.getElementById('a2Show').scrollIntoView({block:'center'})); await pg.waitForTimeout(900); await pg.screenshot({path:OUT+'6-record.png'});
 await ctx.close();
 console.log('errors', errs); await b.close(); })();
