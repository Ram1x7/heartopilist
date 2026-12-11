const fs=require('fs'), vm=require('vm'); const R='/home/user/heartopilist/js/';
const ctx={}; vm.createContext(ctx);
for(const f of ['fish','bugs','birds','sand','snow','shell','kabotya','foods','crops','flowers','achievements','shop','order-trend','codes','cats','dogs']){
  vm.runInContext(fs.readFileSync(R+'data-'+f+'.js','utf8').replace(/^(const|let) /mg,'var '), ctx); }
const pick=(a,n,step=3)=>a.filter((_,i)=>i%step===0).slice(0,n);
const obj=(arr,f)=>Object.fromEntries(arr.map(x=>[f(x),true]));
const ls={};
// 図鑑：idキーと、昔の名前キーを混ぜる（今のサイトが id に直す前の形）
const creatures=[...ctx.fishData,...ctx.bugData,...ctx.birdData,...ctx.sandData,...ctx.snowData,...ctx.shellData,...ctx.kabotyaData];
const comp=obj(pick(creatures,60),c=>c.id); pick(creatures.slice(1),8,7).forEach(c=>{ if(!comp[c.id]) comp[c.name]=true; });
ls.checkedData=JSON.stringify(comp);
const auth=obj(pick(creatures,20,5),c=>c.id); pick(creatures.slice(2),4,9).forEach(c=>{ if(!auth[c.id]) auth[c.name]=true; });
ls.authData=JSON.stringify(auth);
ls.food_checked=JSON.stringify(obj(pick(ctx.foodsData,25),x=>x.name)); ls.food_auth=JSON.stringify(obj(pick(ctx.foodsData,8,5),x=>x.name));
ls.garden_checked=JSON.stringify(obj([...pick(ctx.cropData,6,2),...pick(ctx.flowerData,4,2)],x=>x.name)); ls.garden_auth=JSON.stringify(obj(pick(ctx.cropData,3,4),x=>x.name));
ls.achievement_obtained=JSON.stringify(obj(pick(ctx.achievementsData,30),x=>x.id));
ls.shopChecked=JSON.stringify(obj(pick(ctx.shopData,20),x=>x.id)); ls.orderTrendOwned=JSON.stringify(obj(pick(ctx.orderTrendData,20),x=>x.id));
ls.receivedCodes=JSON.stringify(obj(pick(ctx.codesData,5,2),x=>x.code));
ls.dailyUpdateChecks=JSON.stringify({"住民のお願い":"2026-12-10","デイリー":"2026-12-09"}); ls.weeklyShopChecks=JSON.stringify({"1_0":"2026-12-07","2_1":"2026-11-30"});
ls.pets=JSON.stringify([{id:1,name:'ポチ',type:'dog'},{id:2,name:'タマ',type:'cat'}]);
ls['pet_1_dog_food_'+ctx.dogFoods[0].id]=JSON.stringify({like:true,dislike:false,given:true});
ls['pet_2_cat_food_'+ctx.catFoods[1].id]=JSON.stringify({like:false,dislike:true,given:false});
ls['pet_1_dog_migrated_v2']='1';
ls.gardenNotifTimers=JSON.stringify({[ctx.cropData[0].name+'_normal']:{end:Date.now()+3600e3,start:Date.now(),total:3600e3,mode:'normal'}});
ls.gardenNotifEngaged='1'; ls.fcmToken='TOKEN-OF-THIS-DEVICE';
ls.hatopiBugTimerCount='17'; ls.hatopiBugTimerActive=JSON.stringify([{id:1,endAt:Date.now()+30e3}]);
ls.darkMode='true'; ls.gameServer='sea'; ls.lang='ja'; ls.weatherMode='only'; ls.manualWeatherOverrides=JSON.stringify({"2026-12-10_0-6":"雨"});
ls.lastSeenUpdateId='30';
ls.priceSortStar='3'; ls.priceSortOrder='asc'; ls.limitedOnly='1'; ls.currentFilter='fish'; ls.currentSort='price'; ls.minLevel='2'; ls.maxLevel='9'; ls.searchKeyword='サケ'; ls.topMinimized='1';
ls.food_auth_calc_state=JSON.stringify({a:1}); ls.food_auth_calc_breakdown='1'; ls.food_auth_calc_freeform=JSON.stringify(['x']); ls.food_material_inventory=JSON.stringify({"トマト":5});
ls.hatopiArt_savedDesigns=JSON.stringify([{id:'d1',w:32,h:32,px:'AAAA'}]); ls.hatopiArt_currentDraft=JSON.stringify({w:16}); ls.hatopiMusic_savedScores=JSON.stringify([{id:'s1'}]); ls.hatopiBuild_designs=JSON.stringify([{id:'b1'}]);
ls.hatopiIndex_tutorialDone='1'; ls.hatopiFoods_tutorialDone='1'; ls.hatopiIconSize='l';
ls['petitpla-checked']=JSON.stringify({a:true}); ls['petitpla-lang']='en';
fs.writeFileSync(process.argv[2], JSON.stringify(ls,null,1));
console.log('keys', Object.keys(ls).length, 'legacy name keys in checkedData', Object.keys(comp).filter(k=>!/^[a-z]+_\d+$/.test(k)).length, 'in authData', Object.keys(auth).filter(k=>!/^[a-z]+_\d+$/.test(k)).length);
