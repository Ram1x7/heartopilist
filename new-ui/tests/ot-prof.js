const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for(const u of ['new/order-trend.html']){
 const ctx=await b.newContext({...devices['iPhone 15'], serviceWorkers:'block'}); const pg=await ctx.newPage();
 await ctx.route(x=>!new URL(x).host.startsWith('localhost'), r=>r.abort()); await ctx.route(x=>/new-ui\/js\/app\.js/.test(x), r=>r.fulfill({contentType:'application/javascript', body:require('fs').readFileSync('/home/user/heartopilist/new-ui/build/out/app.js','utf8')}));
 await pg.goto('http://localhost:8991/robots.txt').catch(()=>{}); await pg.evaluate(()=>{ localStorage.setItem('lang','ja'); localStorage.setItem('lastSeenUpdateId','99999'); localStorage.setItem('hatopiUi_helpSeen','{"order-trend":1}'); });
 const cdp=await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate',{rate:4}); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
 await pg.goto('http://localhost:8991/sitetest/'+u); await pg.waitForTimeout(3000);
 const {profile}=await cdp.send('Profiler.stop');
 // 関数ごとの自分の時間
 const self={}; const dt=profile.timeDeltas; const idx={}; profile.nodes.forEach(n=>idx[n.id]=n);
 profile.samples.forEach((id,i)=>{ const n=idx[id]; const k=(n.callFrame.functionName||'(anon)')+' '+n.callFrame.url.split('/').pop().split('?')[0]+':'+n.callFrame.lineNumber; self[k]=(self[k]||0)+(dt[i]||0); });
 const top=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,12);
 const lines={}; profile.nodes.forEach(n=>{ if(/app\.js/.test(n.callFrame.url) && n.positionTicks) n.positionTicks.forEach(t=>{ lines[t.line]=(lines[t.line]||0)+t.ticks; }); });
 console.log('  lines', Object.entries(lines).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([l,t])=>l+':'+t).join(' '));
 const st=await pg.evaluate(()=>({items:document.querySelectorAll('.titem, .ot-item, [data-ot-check]').length, nodes:document.querySelectorAll('*').length}));
 console.log('==',u, JSON.stringify(st)); top.forEach(([k,v])=>console.log('  ',Math.round(v/1000),'ms',k));
 await ctx.close(); }
 await b.close(); })();
