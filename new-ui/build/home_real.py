import re
p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
# 1) progress + notices block
a=s.index("  +   '<div class=\"progress-row rv\">'")
b=s.index("  +   '<div class=\"sectitle\"><h2>図鑑と一覧</h2></div>'")
s=s[:a]+"  +   homeProgressHTML()\n  +   '<div class=\"sectitle\"><h2>お知らせ</h2></div>'\n  +   homeNoticesHTML()\n"+s[b:]
# 2) helper functions inserted before endingItems
helpers=r'''
// ホーム「記録の進み具合」：保存されている記録（records）と実カタログ件数から計算
function homeProgressHTML(){
  function stat(keys){
    var done = 0, total = 0;
    keys.forEach(function(k){ (CATALOG[k]||[]).forEach(function(it){ total++; if(records[it.id] && records[it.id].comp) done++; }); });
    return { done:done, total:total, pct: total ? Math.round(done * 100 / total) : 0 };
  }
  var all = stat(CATALOG_ORDER);
  var rows = [["魚",["fish"]],["虫",["bug"]],["野鳥",["bird"]],["料理",["food"]],["園芸",["crop","flower"]],["その他",["sand","snow","shell","kabotya"]]];
  return '<div class="progress-row rv">'
    + '<div class="ring" style="--pct:'+all.pct+'"><div class="ring-in"><b>'+all.pct+'%</b><span>'+all.done+' / '+all.total+'</span></div></div>'
    + '<div class="meters">'
    + rows.map(function(r){
        var st = stat(r[1]);
        return '<div class="meter-row"><span class="label">'+r[0]+'</span><div class="meter"><i style="width:'+st.pct+'%"></i></div><span class="val">'+st.pct+'%</span></div>';
      }).join("")
    + '</div>'
  + '</div>'
  + '<p class="badge-note" style="padding-top:6px;">図鑑で★（コンプ）を付けた数から計算しています。</p>';
}
// ホーム「お知らせ」：有効なギフトコードと開催中のイベント・ガチャから生成
function homeNoticesHTML(){
  var now = Date.now(), rows = [];
  function leftPill(d){
    if(!d) return '<span class="pill">期限なし</span>';
    var left = Math.ceil((d.getTime() - now) / 86400000);
    return '<span class="pill'+(left <= 7 ? " warn" : "")+'">あと'+left+'日</span>';
  }
  REAL_CODES.filter(function(c){
    if(c.active === false) return false;
    var ex = parseJstStr(c.expiry);
    return !ex || ex.getTime() > now;
  }).slice(-3).reverse().forEach(function(c){
    rows.push('<a class="notice" href="#codes" style="text-decoration:none;color:inherit;"><span class="dot">🎁</span><div><div class="t1">ギフトコード '+escHTML(c.code)+'</div><div class="t2">'+escHTML(c.reward)+'</div></div>'+leftPill(parseJstStr(c.expiry))+'</a>');
  });
  REAL_EVENTS.filter(function(ev){
    var st = parseJstStr(ev.start), en = parseJstStr(ev.end);
    return st && st.getTime() <= now && (!en || en.getTime() > now);
  }).forEach(function(ev){
    var gacha = ev.category === "gacha";
    rows.push('<a class="notice" href="#events" style="text-decoration:none;color:inherit;"><span class="dot">'+(gacha?"🎰":"📅")+'</span><div><div class="t1">'+escHTML(ev.name)+'</div><div class="t2">開催中の'+(gacha?"ガチャ":"イベント")+'</div></div>'+leftPill(parseJstStr(ev.end))+'</a>');
  });
  if(!rows.length) return '<p class="badge-note rv">現在のお知らせはありません。</p>';
  return '<div class="notice-row rv">'+rows.join("")+'</div>';
}
'''
i=s.index("function endingItems(withinDays){")
s=s[:i]+helpers.lstrip("\n")+s[i:]
# 3) dayEventFlags from real data
a=s.index("// その日がイベント開始日／終了日かどうか")
b=s.index("function dayBadgeHTML(y, m, d){")
s=s[:a]+r'''// その日がイベント・ガチャの開始日／終了日かどうか（REAL_EVENTS・REAL_CODES の日時（日本時間）の日付で判定）
function jstDatePart(str){ return str ? str.split(" ")[0] : ""; }
function dayEventFlags(y, m, d){
  var key = y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
  var flags = [];
  REAL_EVENTS.forEach(function(ev){
    var label = (ev.category === "gacha" ? "ガチャ " : "") + ev.name;
    if(jstDatePart(ev.start) === key) flags.push({ type:"start", name: label });
    if(jstDatePart(ev.end) === key) flags.push({ type:"end", name: label });
    if(jstDatePart(ev.exchangeEnd) === key) flags.push({ type:"end", name: label + "（交換期限）" });
  });
  REAL_CODES.forEach(function(c){
    if(jstDatePart(c.expiry) === key) flags.push({ type:"end", name: "ギフトコード "+c.code+" の期限" });
  });
  return flags;
}
'''+s[b:]
# 4) remove EVENT_NAME_POOL
s=re.sub(r'var EVENT_NAME_POOL = \[[^\]]*\];\n','',s)
open(p,'w',encoding='utf-8').write(s)
