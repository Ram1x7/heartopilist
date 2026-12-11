const fs=require('fs'), vm=require('vm');
const R='/home/user/heartopilist/';
const proto=fs.readFileSync(process.argv[2],'utf8');
const a=proto.indexOf('var FOOD_INVENTORY_KEY'), b=proto.indexOf('// ── 画面 ──', a);
const block=proto.slice(a,b);
function mkLS(init){ const m=new Map(Object.entries(init)); return { getItem:k=>m.has(k)?m.get(k):null, setItem:(k,v)=>m.set(k,String(v)), removeItem:k=>m.delete(k), _m:m }; }
const data={}; vm.createContext(data); vm.runInContext(fs.readFileSync(R+'js/data-foods.js','utf8').replace(/^(const|let) /mg,'var '), data);
const foods=data.foodsData;
const strip=r=>JSON.parse(JSON.stringify(r,(k,v)=>k==='image'||k==='recipe'?undefined:v));
let cases=0, bad=0;
const rng=(s=>()=>{ s=(s*1103515245+12345)%2147483648; return s/2147483648; })(42);
for(let round=0; round<6; round++){
  // ばらばらの在庫・分解・手入力を作る
  const inv={}, bd={}, ff={};
  foods.forEach(f=>(f.materials||[]).forEach(raw=>{ if(raw && rng()<0.5) inv[raw]=Math.floor(rng()*500); if(raw && rng()<0.4) bd[f.name+'::'+raw]=rng()<0.8; if(raw && raw.includes('なんでもOK') && rng()<0.5) ff[f.name+'::'+raw]=[{name:'x',qty:Math.floor(rng()*3),have:Math.floor(rng()*9)},{name:'',qty:'2',have:null}]; }));
  const init={food_material_inventory:JSON.stringify(inv), food_auth_calc_breakdown:JSON.stringify(bd), food_auth_calc_freeform:JSON.stringify(ff)};
  const lsR=mkLS(init), lsP=mkLS(init);
  const cR=vm.createContext({localStorage:lsR, foodsData:foods, JSON, Math, parseInt}); vm.runInContext(fs.readFileSync(R+'js/food-auth-calc.js','utf8').replace(/^(const|let) /mg,'var '), cR);
  const cP=vm.createContext({localStorage:lsP, CATALOG:{food:foods}, imgSrc:x=>x, JSON, Math, parseInt}); vm.runInContext(block, cP);
  const tR=cR.getAuthTargetFoods().map(f=>f.name), tP=cP.getAuthTargetFoods().map(f=>f.name);
  if(JSON.stringify(tR)!==JSON.stringify(tP)){ console.log('target list differs'); bad++; }
  for(const f of foods){ for(const made of [0, 1, Math.floor((f.authTarget||0)/2), (f.authTarget||0)+5, -3]){
    cases++; const x=strip(cR.calcAuthProgress(f, made)), y=strip(cP.calcAuthProgress(f, made));
    if(JSON.stringify(x)!==JSON.stringify(y)){ bad++; if(bad<3) console.log('DIFF', f.name, made, JSON.stringify(x).slice(0,300), '\n', JSON.stringify(y).slice(0,300)); } } }
  // 書きこみも同じ形になる
  cR.setInventoryQty('トマト', 12.7); cP.setInventoryQty('トマト', 12.7); cR.setBreakdownOn('田園サラダ','野菜ならなんでもOK', true); cP.setBreakdownOn('田園サラダ','野菜ならなんでもOK', true);
  cR.setFreeformParts('田園サラダ','野菜ならなんでもOK',[{name:'a',qty:1,have:2}]); cP.setFreeformParts('田園サラダ','野菜ならなんでもOK',[{name:'a',qty:1,have:2}]);
  for(const k of ['food_material_inventory','food_auth_calc_breakdown','food_auth_calc_freeform']) if(lsR.getItem(k)!==lsP.getItem(k)){ bad++; console.log('write differs', k); }
}
console.log('cases', cases, 'mismatch', bad);
