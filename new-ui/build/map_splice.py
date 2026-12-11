import json,re
p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
m=json.load(open('build/map.json',encoding='utf-8'))
# 1) JS module replace
a=s.index("/* ---------- マップ（js/data-map*.js")
b=s.index("function mapHighlight(m, loc){")
b=s.index("\n}\n",b)+3
links={}
for k,v in m['mapLocationLinks'].items():
    if v: links[k]=1
for d in ('mapMultiAreaLocations','mapGenericBigAreaLocations','mapLocationEventLinks'):
    for k,v in m[d].items():
        if v: links[k]=1
mod=open('build/map_module.js',encoding='utf-8').read()
mod=mod.replace("var mapInstanceSeq = 0;","var mapInstanceSeq = 0;\nvar MAP_LINK_LOCATIONS = "+json.dumps(links,ensure_ascii=False,separators=(',',':'))+";",1)
s=s[:a]+mod+s[b:]
# 2) old CSS remove (map-layers .. mfocus)
a=s.index(".map-layers{ margin:14px 0 10px; }")
b=s.index(".mpin.mfocus{"); b=s.index("\n",b)+1
css=r'''/* マップ（本サイト map.html と同じ見た目・操作。色はこのサイトの配色トークンに置き換え） */
.ds-tab{ flex-shrink:0; padding:9px 12px; border:1px solid var(--card-b); border-radius:999px; background:var(--paper2); color:var(--ink2); font-family:inherit; font-size:12px; cursor:pointer; text-align:center; white-space:nowrap; transition:.15s; }
.ds-tab.active{ background:var(--acc); border-color:var(--acc); color:var(--acc-ink); font-weight:700; }
.map-cat-tabs{ display:flex; gap:6px; margin:12px 0; overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; touch-action:pan-x pan-y; }
.map-cat-tabs::-webkit-scrollbar{ display:none; }
.map-viewport{ position:relative; width:100%; height:min(70vh, 560px); overflow:hidden; border-radius:16px; border:1px solid var(--card-b); background:#7fa8c9; touch-action:none; cursor:grab; user-select:none; -webkit-user-select:none; }
.map-viewport.dragging{ cursor:grabbing; }
.map-stage{ position:absolute; top:0; left:0; transform-origin:0 0; will-change:transform; }
.map-stage img{ display:block; max-width:none; pointer-events:none; user-select:none; -webkit-user-drag:none; }
.map-areas-layer{ position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; overflow:visible; }
.map-area-shape{ fill:transparent; stroke:none; vector-effect:non-scaling-stroke; pointer-events:auto; cursor:pointer; }
.map-area-shape.selected{ fill:var(--map-hatch); fill-opacity:.65; stroke:var(--acc2); stroke-width:.5; }
.map-area-shape.selected.approx{ stroke-dasharray:1.2,.8; }
.map-viewport.show-bigarea .map-area-shape.approx:not(.selected){ fill:#c1955a; fill-opacity:.16; stroke:#a97c3f; stroke-width:.2; stroke-dasharray:1.2,.8; }
.map-viewport.show-bigarea .map-area-shape:not(.approx):not(.keep-tappable){ pointer-events:none; }
.map-area-shape.approx{ pointer-events:none; }
.map-area-shape.approx.keep-tappable{ pointer-events:auto; }
.map-viewport.show-bigarea .map-area-shape.approx{ pointer-events:auto; }
.map-area-hatch-line{ stroke:var(--acc2); stroke-width:.5; }
.map-pins-layer{ position:absolute; top:0; left:0; width:100%; height:100%; overflow:hidden; pointer-events:none; }
.map-pin{ position:absolute; transform:translate(-50%,-100%); transform-origin:50% 100%; display:flex; flex-direction:column; align-items:center; cursor:pointer; pointer-events:auto; }
.map-pin-dot{ width:24px; height:24px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2px solid #fff; box-shadow:0 2px 6px rgba(0,0,0,.35); }
.map-pin-dot span{ font-size:12px; line-height:1; }
.map-pin.cat-npc .map-pin-dot{ background:var(--gold-fill); }
.map-pin.cat-shop .map-pin-dot{ background:#4a8c5f; }
.map-pin.cat-event .map-pin-dot{ background:#c15a7a; }
.map-pin.has-img .map-pin-dot{ background:none; border:none; box-shadow:none; filter:drop-shadow(0 1px 3px rgba(0,0,0,.45)); }
.map-pin-dot img{ width:32px; height:32px; object-fit:contain; display:block; }
.map-pin.cat-busstop .map-pin-dot, .map-pin.cat-animal .map-pin-dot{ width:auto; height:auto; background:none; border:none; box-shadow:none; filter:drop-shadow(0 1px 2px rgba(0,0,0,.55)); }
.map-pin.cat-busstop .map-pin-dot span, .map-pin.cat-animal .map-pin-dot span{ font-size:20px; }
.map-pin.cat-landmark{ pointer-events:none; padding:3px 4px; }
.map-pin.cat-landmark .map-pin-label{ font-size:11px; font-weight:700; color:#fff; text-shadow:0 1px 2px rgba(0,0,0,.7), 0 0 5px rgba(0,0,0,.45); white-space:nowrap; pointer-events:none; }
.map-pin.cat-landmark.bigarea-only{ display:none; pointer-events:auto; cursor:pointer; }
.map-pin.cat-landmark.bigarea-only .map-pin-label{ pointer-events:auto; }
.map-viewport.show-bigarea .map-pin.cat-landmark.bigarea-only{ display:flex; }
.map-viewport.show-bigarea .map-pin.cat-landmark:not(.bigarea-only):not(.water):not(.keep-visible){ display:none; }
.map-zoom-controls{ position:absolute; right:10px; bottom:10px; display:flex; flex-direction:column; gap:6px; z-index:5; }
.map-zoom-btn{ width:34px; height:34px; border-radius:50%; border:1px solid var(--card-b); background:var(--paper); color:var(--ink); font-size:16px; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,.15); cursor:pointer; font-family:inherit; }
.map-info-card{ margin-top:10px; background:var(--paper); border:1px solid var(--card-b); border-radius:16px; padding:14px 16px; display:none; align-items:center; gap:10px; }
.map-info-card.show{ display:flex; }
.map-info-card-body{ flex:1; min-width:0; }
.map-info-card-name{ font-size:14px; font-weight:700; color:var(--ink); }
.map-info-card-cat{ font-size:10.5px; font-weight:700; letter-spacing:.03em; color:var(--ink2); margin-bottom:2px; }
.map-info-card-cat.is-area{ color:var(--acc2); }
.map-info-card-action{ flex-shrink:0; display:inline-flex; align-items:center; gap:4px; background:var(--acc); color:var(--acc-ink); border:none; border-radius:999px; padding:8px 14px; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; }
.map-info-card-zoom{ flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border:1px solid var(--card-b); border-radius:50%; background:transparent; color:var(--ink2); cursor:pointer; padding:0; }
.map-info-card-close{ flex-shrink:0; display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; border:none; border-radius:50%; background:var(--paper2); color:var(--ink2); cursor:pointer; padding:0; }
#areaDetailModal{ display:none; position:fixed; inset:0; background:rgba(0,0,0,.45); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); z-index:90; overflow-y:auto; }
.area-detail-box{ width:90%; max-width:380px; margin:40px auto; padding:20px; border-radius:28px; max-height:85vh; overflow-y:auto; text-align:left; background:var(--paper); color:var(--ink); border:1px solid var(--card-b); box-shadow:0 20px 40px rgba(0,0,0,.18); }
.area-detail-cat{ font-size:11px; font-weight:700; letter-spacing:.03em; color:var(--acc2); margin-bottom:4px; }
.area-detail-name{ margin:0 0 14px; font-size:20px; }
.area-detail-zoom-btn, .area-detail-close{ display:inline-flex; align-items:center; justify-content:center; gap:6px; border:1px solid var(--card-b); background:var(--paper2); color:var(--ink); border-radius:999px; padding:10px 18px; font-size:13px; font-weight:700; cursor:pointer; font-family:inherit; }
.area-detail-zoom-btn{ width:100%; margin-bottom:18px; }
.area-detail-section-title{ font-size:13px; font-weight:700; color:var(--ink2); margin-bottom:10px; }
.area-detail-now-context{ font-size:11.5px; color:var(--ink2); background:var(--paper2); border-radius:10px; padding:6px 10px; margin-bottom:14px; display:inline-block; }
.area-detail-availability-title{ display:flex; align-items:center; gap:5px; font-size:12.5px; font-weight:700; margin:14px 0 8px; }
.area-detail-availability-title:first-of-type{ margin-top:0; }
.area-detail-availability-title.is-now{ color:#4a8c5f; }
.area-detail-availability-title.is-not-now{ color:var(--ink2); }
.area-detail-notnow{ opacity:.55; }
.area-detail-empty{ background:var(--paper2); border-radius:14px; padding:20px 14px; text-align:center; font-size:13px; color:var(--ink2); }
.area-detail-group{ margin-bottom:14px; }
.area-detail-group:last-child{ margin-bottom:0; }
.area-detail-group-title{ display:flex; align-items:center; gap:5px; font-size:12px; font-weight:700; color:var(--ink2); margin-bottom:6px; }
.area-detail-row{ display:flex; align-items:center; gap:10px; padding:7px 0; border-top:1px solid var(--card-b); }
.area-detail-group-title + .area-detail-row{ border-top:none; }
.area-detail-row img{ width:38px; height:38px; border-radius:10px; object-fit:contain; background:var(--paper2); flex-shrink:0; }
.area-detail-row-name{ flex:1; min-width:0; font-size:13px; color:var(--ink); }
.area-detail-row-level{ flex-shrink:0; font-size:11px; font-weight:700; color:var(--ink2); }
#mapEmbedModal{ display:none; position:fixed; inset:0; background:rgba(40,36,30,.5); backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px); z-index:80; }
.map-embed-box{ position:relative; width:94%; max-width:480px; height:88vh; max-height:820px; margin:3vh auto; background:var(--paper); border-radius:22px; border:1px solid var(--gold-fill); box-shadow:0 20px 40px rgba(52,48,43,.15); overflow:hidden; }
.map-embed-body{ height:100%; overflow-y:auto; padding:8px; }
.map-embed-body .map-cat-tabs{ margin-top:4px; padding-right:40px; }
.map-embed-close{ position:absolute; top:10px; right:10px; z-index:5; width:32px; height:32px; border-radius:50%; border:none; background:var(--paper); color:var(--ink2); box-shadow:0 2px 8px rgba(0,0,0,.25); display:flex; align-items:center; justify-content:center; cursor:pointer; }
'''
s=s[:a]+css+s[b:]
# 3) modal map link
old="""  var noMap = /彫刻|清掃|クエスト/.test(item.location);
  var rows = [["場所", item.location + (noMap ? "" : '<a class="cm-maplink" href="#map">📍地図で見る</a>')]];"""
assert s.count(old)==1
s=s.replace(old,"""  var rows = [["場所", escHTML(item.location || "") + (hasMapLink(item.location) ? ' <a class="cm-maplink" href="#map">'+mapIcon("pin",11)+'地図で見る</a>' : '')]];""")
old="""  if(mapLink) mapLink.addEventListener("click", function(){ mapFocusLocation = item.location; closeSheet(); });"""
assert s.count(old)==1
s=s.replace(old,"""  if(mapLink) mapLink.addEventListener("click", function(e){ e.preventDefault(); openMapEmbed(item.location); });""")
s=s.replace(".cm-maplink{ font-size:11.5px; font-weight:700; color:var(--acc); text-decoration:none; margin-left:6px; white-space:nowrap; }",
 ".cm-maplink{ display:inline-flex; align-items:center; gap:2px; font-size:11.5px; font-weight:700; color:var(--acc); text-decoration:none; vertical-align:middle; white-space:nowrap; }",1)
open(p,'w',encoding='utf-8').write(s)
print(len(links))
