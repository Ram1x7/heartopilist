/* ---------- マップ（本サイト map.html の操作・仕様をそのまま移植。データは js/data-map*.js） ----------
   ・ドラッグで移動（慣性・ラバーバンドあり）、ピンチ／ホイール／右下の＋－ボタンで拡大縮小
   ・NPC／ショップ／バス停／動物／イベントの表示切り替え（地名・アイコン地点は常に表示）
   ・エリアは透明なタップ領域。タップすると赤枠＋斜線で選択表示し、下の情報カードに名前を表示
   ・縮小表示（倍率1.0以下）の時だけ大エリアの範囲・名前を表示し、大エリアをタップ対象にする
   ・情報カードの「くわしく見る」で、そのエリアで見つかる魚・虫・野鳥（今出現中／今は出現していない）を表示
   ・図鑑詳細の「地図で見る」は、ページ遷移せずマップの埋め込みモーダルで開き、その場所を選択表示する
*/
var MAP_ICON = {
  search:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="m20 20-4.4-4.4"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
  pin:'<path d="M12 21s6.5-6.1 6.5-11A6.5 6.5 0 0 0 5.5 10c0 4.9 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  fish:'<path d="M3.5 12c3-4 8-6.5 12-4.8M15.5 7.2c2 1 4 2.7 5 4.8-1 2.1-3 3.8-5 4.8M15.5 16.8C11.5 18.5 6.5 16 3.5 12"/><circle cx="14.3" cy="10.6" r="0.7" fill="currentColor" stroke="none"/><path d="M3.5 12c1 .8 2.2 1.3 3.4 1.5M3.5 12c1-.8 2.2-1.3 3.4-1.5"/>',
  bug:'<circle cx="12" cy="13" r="5"/><path d="M12 8V5.2M9.5 5.8 8 4M14.5 5.8 16 4M7.2 11l-3-1.4M16.8 11l3-1.4M7.2 15.5l-3 1.8M16.8 15.5l3 1.8M9 13h6"/>',
  bird:'<path d="M4 15c3-6 8-8.5 11.5-6.5 1.4.8 1.7 2.5.6 3.6-1 1-2.6 1-4 .4"/><path d="M12 12.3c2.2 1 3.6 3 3.9 5.4M6.5 12.8C5.2 14 4.4 15.6 4 17.3"/><circle cx="16.3" cy="7.6" r="0.7" fill="currentColor" stroke="none"/>'
};
function mapIcon(name, size){
  var s = size || 18;
  return '<svg class="icon" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(MAP_ICON[name]||"")+'</svg>';
}

var MAP_CAT_TABS = [["npc","NPC"],["shop","ショップ"],["busstop","バス停"],["animal","動物"],["event","イベント"]];
var MAP_SHOP_ICONS = { "clothes-store":"👕", "furniture-store":"🛋️", "pets-store":"🐾", "books-store":"📚" };
var MAP_ANIMAL_ICONS = { "panda":"🐼", "capybara":"🦫", "bunny":"🐰", "fox":"🦊", "sea-otter":"🦦", "ferret":"🦡", "silka-deer":"🦌", "llama":"🦙" };
var MAP_BIGAREA_ONLY_LANDMARKS = ["Forest", "Flower Field", "Onsen Mountain", "Fishing Village"];
var MAP_WATER_LANDMARK_KEYS = ["Whale Sea", "Zephyr Sea", "East Sea", "Old Sea", "Rosy River", "Tranquil River", "Giantwood River", "Shallow River", "Suburban Lake", "Forest Lake", "Meadow Lake", "Onsen Mountain Lake"];
var MAP_ALWAYS_VISIBLE_LANDMARK_KEYS = ["Home Plots"];
var MAP_ALWAYS_TAPPABLE_AREA_KEYS = ["Home Plots"];
var MAP_GENERIC_LOCATION_LANDMARK_KEYS = {
  "川": ["Giantwood River", "Tranquil River", "Shallow River", "Rosy River"],
  "湖": ["Onsen Mountain Lake", "Meadow Lake", "Suburban Lake", "Forest Lake"],
  "海": ["Old Sea", "Whale Sea", "Zephyr Sea", "East Sea"],
  "川辺": ["Giantwood River", "Tranquil River", "Shallow River", "Rosy River"],
  "海辺": ["Old Sea", "Whale Sea", "Zephyr Sea", "East Sea"],
  "水辺": ["Onsen Mountain Lake", "Meadow Lake", "Suburban Lake", "Forest Lake", "Giantwood River", "Tranquil River", "Shallow River", "Rosy River"],
  "中心街": ["Central Square", "Residential Street", "Garden Street", "Art Street"],
  "森林": ["Jump Puzzle", "Spirit Oak Pine Forest", "Forest Island", "Deer Tower", "Giantwood River"],
  "漁村": ["Lighthouse", "Wharf", "Fishing Village Square", "East Pier Fishing Village"],
  "花畑": ["Whale Mountain", "Meadow Lake", "Windmill Flower Field", "Purple Light Beach"],
  "温泉山": ["Onsen", "Onsen Mountain Lake", "Ruins", "Crater Lake", "Stone Cliff"]
};
var MAP_GENERIC_LOCATION_BIGAREA_KEYS = { "森林":"Forest", "漁村":"Fishing Village", "花畑":"Flower Field", "温泉山":"Onsen Mountain", "中心街":"Central District", "郊外":"Suburbs Big Area" };
var MAP_ZONE_LABELS = { "6-12":"6:00〜12:00", "12-18":"12:00〜18:00", "18-0":"18:00〜24:00", "0-6":"0:00〜6:00" };
var MAP_CREATURE_CATS = ["fish","bug","bird"];
var MAP_CREATURE_LABELS = { fish:"魚", bug:"虫", bird:"野鳥" };
var mapInstanceSeq = 0;

// 図鑑詳細の「地図で見る」を出すかどうか（本サイト js/main.js の hasMapLink と同じ条件）。
// マップのデータ本体は遅延読み込みのため、リンク対象の場所名だけはページ内に持っておく
function hasMapLink(location){ return !!(location && MAP_LINK_LOCATIONS[location]); }

function createMapView(host, opts){
  opts = opts || {};
  var M = HATOPI_ASSET.map.data;
  var uid = ++mapInstanceSeq;
  var hatchId = "mapAreaHatch" + uid;
  var activeCats = { npc:true, shop:true, busstop:true, animal:true, event:true };

  host.innerHTML =
    '<div class="hmap">'
    + '<div class="map-cat-tabs">' + MAP_CAT_TABS.map(function(t){ return '<button type="button" class="ds-tab active" data-map-cat="'+t[0]+'">'+t[1]+'</button>'; }).join("") + '</div>'
    + '<div class="map-viewport">'
    +   '<div class="map-stage">'
    +     '<img class="map-img" alt="Heartopia map">'
    +     '<svg class="map-areas-layer" viewBox="0 0 100 100" preserveAspectRatio="none" style="--map-hatch:url(#'+hatchId+')">'
    +       '<defs><pattern id="'+hatchId+'" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="map-area-hatch-line" x1="0" y1="0" x2="0" y2="1.4"></line></pattern></defs>'
    +       '<g class="map-areas-group"></g>'
    +     '</svg>'
    +   '</div>'
    +   '<div class="map-pins-layer"></div>'
    +   '<div class="map-zoom-controls">'
    +     '<button type="button" class="map-zoom-btn" data-zoom="in" aria-label="拡大">＋</button>'
    +     '<button type="button" class="map-zoom-btn" data-zoom="out" aria-label="縮小">－</button>'
    +   '</div>'
    + '</div>'
    + '<div class="map-info-card">'
    +   '<div class="map-info-card-body"><div class="map-info-card-cat"></div><div class="map-info-card-name"></div></div>'
    +   '<button type="button" class="map-info-card-zoom" style="display:none;" aria-label="ここを拡大表示"></button>'
    +   '<button type="button" class="map-info-card-action" style="display:none;"></button>'
    +   '<button type="button" class="map-info-card-close" aria-label="閉じる">'+mapIcon("close",14)+'</button>'
    + '</div>'
  + '</div>';

  var root = host.querySelector(".hmap");
  var viewport = root.querySelector(".map-viewport");
  var stage = root.querySelector(".map-stage");
  var mapImg = root.querySelector(".map-img");
  var svg = root.querySelector(".map-areas-layer");
  var group = root.querySelector(".map-areas-group");
  var pinsLayer = root.querySelector(".map-pins-layer");
  var infoCard = root.querySelector(".map-info-card");
  var infoCat = root.querySelector(".map-info-card-cat");
  var infoName = root.querySelector(".map-info-card-name");
  var infoZoom = root.querySelector(".map-info-card-zoom");
  var infoAction = root.querySelector(".map-info-card-action");
  var SVG_NS = "http://www.w3.org/2000/svg";

  // ── ピン一覧 ──
  function buildAllPins(){
    var list = [];
    M.mapLandmarks.forEach(function(p){ list.push({ cat:"landmark", key:p.key, name:p.name, x:p.x, y:p.y, bigareaOnly:MAP_BIGAREA_ONLY_LANDMARKS.indexOf(p.key) !== -1, water:MAP_WATER_LANDMARK_KEYS.indexOf(p.key) !== -1, alwaysVisible:MAP_ALWAYS_VISIBLE_LANDMARK_KEYS.indexOf(p.key) !== -1 }); });
    (M.mapPois||[]).forEach(function(p){ list.push({ cat:"poi", img:imgSrc("map:"+p.icon), name:p.name, x:p.x, y:p.y }); });
    M.mapNpcs.forEach(function(p){ list.push({ cat:"npc", img:imgSrc("map:npc/"+p.key), icon:"🧑", name:p.name, x:p.x, y:p.y }); });
    M.mapShops.forEach(function(p){ list.push({ cat:"shop", img:imgSrc("map:shops/"+p.key), icon:MAP_SHOP_ICONS[p.key] || "🛍️", name:p.name, x:p.x, y:p.y }); });
    M.mapBusStops.forEach(function(p){ list.push({ cat:"busstop", img:imgSrc("map:bus-stop"), icon:"🚌", name:"バス停", x:p.x, y:p.y }); });
    M.mapAnimals.forEach(function(p){ list.push({ cat:"animal", img:imgSrc("map:animals/"+p.key), icon:MAP_ANIMAL_ICONS[p.key] || "🐾", name:p.name, x:p.x, y:p.y }); });
    M.mapEvents.forEach(function(p){ list.push({ cat:"event", key:p.key, img:imgSrc("map:events/"+p.key), icon:"⭐", name:p.name, x:p.x, y:p.y }); });
    return list;
  }
  var allPins = buildAllPins();

  function renderPins(){
    pinsLayer.innerHTML = "";
    allPins.filter(function(p){ return p.cat === "landmark" || p.cat === "poi" || activeCats[p.cat]; }).forEach(function(p){
      var el = document.createElement("div");
      el.className = "map-pin cat-" + p.cat + (p.bigareaOnly ? " bigarea-only" : "") + (p.water ? " water" : "") + (p.alwaysVisible ? " keep-visible" : "") + (p.img ? " has-img" : "");
      el.innerHTML = p.cat === "landmark"
        ? '<div class="map-pin-label">'+escHTML(p.name)+'</div>'
        : (p.img ? '<div class="map-pin-dot"><img src="'+p.img+'" alt=""></div>' : '<div class="map-pin-dot"><span>'+p.icon+'</span></div>');
      el._pinData = p;
      pinsLayer.appendChild(el);
    });
    updatePinPositions();
  }
  function updatePinPositions(){
    pinsLayer.querySelectorAll(".map-pin").forEach(function(el){
      var p = el._pinData;
      if(!p) return;
      el.style.left = (p.x / 100 * naturalW * scale + tx) + "px";
      el.style.top = (p.y / 100 * naturalH * scale + ty) + "px";
    });
  }

  // ── エリア ──
  function drawAreaShape(area, kind){
    var d = area.polygons.map(function(ring){ return "M" + ring.map(function(pt){ return pt[0]+","+pt[1]; }).join("L") + "Z"; }).join(" ");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("class", "map-area-shape" + (kind === "big" ? " approx" : "") + (!area.name ? " unnamed" : "") + (MAP_ALWAYS_TAPPABLE_AREA_KEYS.indexOf(area.key) !== -1 ? " keep-tappable" : ""));
    path._areaData = area;
    path._areaKind = kind;
    group.appendChild(path);
  }
  function polygonArea(polygons){
    var total = 0;
    polygons.forEach(function(ring){
      var a = 0;
      for(var i = 0; i < ring.length; i++){
        var p1 = ring[i], p2 = ring[(i+1) % ring.length];
        a += p1[0]*p2[1] - p2[0]*p1[1];
      }
      total += Math.abs(a) / 2;
    });
    return total;
  }
  function renderAreas(){
    group.innerHTML = "";
    (M.mapAreasBig||[]).forEach(function(a){ drawAreaShape(a, "big"); });
    (M.mapAreasSmall||[]).slice().sort(function(a,b){ return polygonArea(b.polygons) - polygonArea(a.polygons); }).forEach(function(a){ drawAreaShape(a, "small"); });
    applyAreaSelection();
  }
  function matchAreaAtPct(px, py, allowBig){
    if(!svg.createSVGPoint) return null;
    var pt = svg.createSVGPoint();
    pt.x = px; pt.y = py;
    var smallMatch = null, bigMatch = null;
    group.querySelectorAll(".map-area-shape").forEach(function(el){
      try{ if(el.isPointInFill(pt)){ if(el._areaKind === "big") bigMatch = el; else smallMatch = el; } }catch(e){}
    });
    return smallMatch || (allowBig ? bigMatch : null);
  }
  function findAreaForWorldPoint(px, py){ return matchAreaAtPct(px, py, true); }
  function findAreaShapeAtPoint(clientX, clientY){
    var rect = viewport.getBoundingClientRect();
    var worldX = (clientX - rect.left - tx) / scale, worldY = (clientY - rect.top - ty) / scale;
    return matchAreaAtPct(worldX / naturalW * 100, worldY / naturalH * 100, viewport.classList.contains("show-bigarea"));
  }

  var selectedArea = null, selectedAreaMultiKeys = null;
  function applyAreaSelection(){
    group.querySelectorAll(".map-area-shape.selected").forEach(function(el){ el.classList.remove("selected"); });
    group.querySelectorAll(".map-area-shape").forEach(function(el){
      if(selectedAreaMultiKeys){ if(el._areaData && selectedAreaMultiKeys[el._areaData.key]) el.classList.add("selected"); }
      else if(selectedArea && el._areaData === selectedArea.area) el.classList.add("selected");
    });
  }

  // ── エリア・イベントで見つかる生き物（本サイトと同じ逆引き） ──
  function findAreaForLandmark(lm, allAreas){
    for(var i = 0; i < allAreas.length; i++) if(allAreas[i].key === lm.key) return allAreas[i];
    for(var j = 0; j < allAreas.length; j++) if(allAreas[j].name === lm.name) return allAreas[j];
    return null;
  }
  var locationsByAreaKey = (function(){
    var result = {};
    var allAreas = (M.mapAreasSmall||[]).concat(M.mapAreasBig||[]);
    M.mapLandmarks.forEach(function(lm){
      var area = findAreaForLandmark(lm, allAreas);
      if(!area) return;
      var set = result[area.key] = result[area.key] || {};
      set[lm.name] = true;
      Object.keys(M.mapLocationLinks).forEach(function(locName){
        var pt = M.mapLocationLinks[locName];
        if(pt && Math.abs(pt.x - lm.x) < 0.01 && Math.abs(pt.y - lm.y) < 0.01) set[locName] = true;
      });
      Object.keys(MAP_GENERIC_LOCATION_LANDMARK_KEYS).forEach(function(g){
        if(MAP_GENERIC_LOCATION_LANDMARK_KEYS[g].indexOf(lm.key) !== -1) set[g] = true;
      });
    });
    Object.keys(MAP_GENERIC_LOCATION_BIGAREA_KEYS).forEach(function(g){
      var k = MAP_GENERIC_LOCATION_BIGAREA_KEYS[g];
      (result[k] = result[k] || {})[g] = true;
    });
    return result;
  })();
  function getCreaturesForLocations(locs){
    var groups = { fish:[], bug:[], bird:[] };
    MAP_CREATURE_CATS.forEach(function(cat){
      (CATALOG[cat]||[]).forEach(function(c){ if(locs[c.location] && !c.ended) groups[cat].push(c); });
    });
    return groups;
  }
  var eventLocationNames = (function(){
    var map = {}, allLocs = {};
    MAP_CREATURE_CATS.forEach(function(cat){ (CATALOG[cat]||[]).forEach(function(c){ if(c.location) allLocs[c.location] = true; }); });
    Object.keys(M.mapEventQuestNamePrefixes||{}).forEach(function(prefix){
      var key = M.mapEventQuestNamePrefixes[prefix];
      Object.keys(allLocs).forEach(function(loc){ if(loc.indexOf(prefix) === 0) (map[key] = map[key] || []).push(loc); });
    });
    return map;
  })();
  function getCreaturesForEventKey(eventKey){
    var names = eventLocationNames[eventKey];
    if(!names || !names.length) return null;
    var set = {}; names.forEach(function(n){ set[n] = true; });
    return getCreaturesForLocations(set);
  }

  // 現在の天気・時間帯（ホームの「いま出現中」と同じ判定）
  function currentWeatherAndZone(){
    var now = new Date(), h = now.getHours();
    var win = h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3;
    var name = dayWindowWeatherName(now.getFullYear(), now.getMonth(), now.getDate(), win);
    return { zone: ZONE_BY_WINDOW[win], weather: WEATHER_DEX_CATEGORY[name] || name, cat: WEATHER_DEX_CATEGORY[name] || "晴れ" };
  }

  function renderDetailModal(catLabel, name, groups, onZoom){
    var modal = ensureAreaDetailModal();
    modal.querySelector(".area-detail-cat").textContent = catLabel;
    modal.querySelector(".area-detail-name").textContent = name;
    var zoomBtn = modal.querySelector(".area-detail-zoom-btn");
    zoomBtn.innerHTML = mapIcon("search",13)+'<span>ここを拡大表示</span>';
    zoomBtn.onclick = function(){ onZoom(); closeAreaDetailModal(); infoCard.classList.remove("show"); };
    var wz = currentWeatherAndZone();
    modal.querySelector(".area-detail-now-context").textContent = "現在の判定：" + wz.weather + "・" + (MAP_ZONE_LABELS[wz.zone] || wz.zone);
    var nowBy = { fish:[], bug:[], bird:[] }, notNowBy = { fish:[], bug:[], bird:[] };
    MAP_CREATURE_CATS.forEach(function(cat){
      groups[cat].forEach(function(c){ (catalogIsNow(cat, c, wz.cat, wz.zone) ? nowBy : notNowBy)[cat].push(c); });
    });
    function rows(arr){
      return arr.map(function(c){
        return '<div class="area-detail-row"><img src="'+(imgSrc(c.img)||"")+'" alt=""><div class="area-detail-row-name">'+escHTML(c.name)+'</div><div class="area-detail-row-level">Lv.'+(c.level != null ? c.level : "-")+'</div></div>';
      }).join("");
    }
    function groupsHtml(by){
      return MAP_CREATURE_CATS.filter(function(cat){ return by[cat].length; }).map(function(cat){
        return '<div class="area-detail-group"><div class="area-detail-group-title">'+mapIcon(cat,13)+'<span>'+MAP_CREATURE_LABELS[cat]+'</span></div>'+rows(by[cat])+'</div>';
      }).join("");
    }
    var total = MAP_CREATURE_CATS.reduce(function(n, cat){ return n + groups[cat].length; }, 0);
    var list = modal.querySelector(".area-detail-list");
    if(!total){
      list.innerHTML = '<div class="area-detail-empty">まだ情報がありません</div>';
    }else{
      var nowHtml = groupsHtml(nowBy), notNowHtml = groupsHtml(notNowBy);
      list.innerHTML =
        (nowHtml ? '<div class="area-detail-availability-title is-now">'+mapIcon("check",13)+'<span>今出現中</span></div>'+nowHtml
                 : '<div class="area-detail-empty">今は出現しているものがありません</div>')
        + (notNowHtml ? '<div class="area-detail-availability-title is-not-now">'+mapIcon("close",11)+'<span>今は出現していない</span></div><div class="area-detail-notnow">'+notNowHtml+'</div>' : '');
    }
    modal.style.display = "block";
    modal.scrollTop = 0;
  }
  function openAreaDetail(area, kind){
    renderDetailModal(kind === "big" ? "大エリア" : "エリア", area.name ? area.name : area.key + "？", getCreaturesForLocations(locationsByAreaKey[area.key] || {}), function(){ zoomToArea(area); });
  }

  // ── 情報カード ──
  var CAT_LABEL = { landmark:"地名", poi:"地名", npc:"NPC", shop:"ショップ", busstop:"バス停", animal:"動物", event:"イベント" };
  function showPinInfo(p){
    infoName.textContent = p.name;
    infoCat.textContent = CAT_LABEL[p.cat] || "";
    infoCat.classList.remove("is-area");
    infoZoom.style.display = "none";
    var eventGroups = p.cat === "event" && p.key ? getCreaturesForEventKey(p.key) : null;
    if(eventGroups){
      var pins = M.mapEvents.filter(function(e){ return e.key === p.key; });
      infoAction.style.display = "";
      infoAction.innerHTML = '<span>くわしく見る</span>';
      infoAction.onclick = function(){ renderDetailModal("イベント", p.name, eventGroups, function(){ zoomToEventPins(pins); }); };
    }else{
      infoAction.style.display = "none";
    }
    infoCard.classList.add("show");
    selectedArea = null; selectedAreaMultiKeys = null;
    applyAreaSelection();
  }
  function showAreaInfo(area, kind){
    infoCat.textContent = kind === "big" ? "大エリア" : "エリア";
    infoCat.classList.add("is-area");
    infoName.textContent = area.name ? area.name : area.key + "？";
    infoZoom.style.display = "";
    infoZoom.innerHTML = mapIcon("search",15);
    infoZoom.onclick = function(){ zoomToArea(area); };
    infoAction.style.display = "";
    infoAction.innerHTML = '<span>くわしく見る</span>';
    infoAction.onclick = function(){ openAreaDetail(area, kind); };
    infoCard.classList.add("show");
    selectedArea = { area:area, kind:kind }; selectedAreaMultiKeys = null;
    applyAreaSelection();
  }
  function showMultiAreaInfo(areas){
    infoCat.textContent = "登場エリア";
    infoCat.classList.add("is-area");
    infoName.textContent = areas.map(function(a){ return a.name || a.key; }).join("・");
    infoZoom.style.display = "";
    infoZoom.innerHTML = mapIcon("search",15);
    infoZoom.onclick = function(){ zoomToAreas(areas); };
    infoAction.style.display = "none";
    infoCard.classList.add("show");
    selectedArea = null;
    selectedAreaMultiKeys = {}; areas.forEach(function(a){ selectedAreaMultiKeys[a.key] = true; });
    applyAreaSelection();
  }
  function handlePinTap(p){
    var bigArea = p.bigareaOnly ? (M.mapAreasBig||[]).filter(function(a){ return a.key === p.key; })[0] : null;
    if(bigArea) showAreaInfo(bigArea, "big"); else showPinInfo(p);
  }
  root.querySelector(".map-info-card-close").onclick = function(){
    infoCard.classList.remove("show");
    selectedArea = null; selectedAreaMultiKeys = null;
    applyAreaSelection();
  };
  root.querySelectorAll("[data-map-cat]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var cat = btn.getAttribute("data-map-cat");
      activeCats[cat] = !activeCats[cat];
      btn.classList.toggle("active", activeCats[cat]);
      renderPins();
    });
  });

  // ── パン／ズーム ──
  var scale = 1, tx = 0, ty = 0, naturalW = 1200, naturalH = 1200;
  var MIN_SCALE = 0.4, MAX_SCALE = 5, PAN_MARGIN = 120, RUBBER_BAND = 0.35, BIGAREA_VISIBLE_MAX_SCALE = 1.0;
  function applyTransform(){
    stage.style.transform = "translate("+tx+"px,"+ty+"px) scale("+scale+")";
    viewport.classList.toggle("show-bigarea", scale <= BIGAREA_VISIBLE_MAX_SCALE);
    updatePinPositions();
  }
  function panBoundsAt(s){
    var vw = viewport.clientWidth, vh = viewport.clientHeight;
    return { minTx: Math.min(vw - naturalW * s - PAN_MARGIN, 0), maxTx: PAN_MARGIN, minTy: Math.min(vh - naturalH * s - PAN_MARGIN, 0), maxTy: PAN_MARGIN };
  }
  function clampPan(){
    var b = panBoundsAt(scale);
    tx = Math.min(b.maxTx, Math.max(b.minTx, tx));
    ty = Math.min(b.maxTy, Math.max(b.minTy, ty));
  }
  function rubberBand(v, min, max){
    if(v < min) return min - (min - v) * RUBBER_BAND;
    if(v > max) return max + (v - max) * RUBBER_BAND;
    return v;
  }
  function fitToViewport(){
    var vw = viewport.clientWidth, vh = viewport.clientHeight;
    scale = Math.max(vw / naturalW, vh / naturalH) * 1.02;
    tx = (vw - naturalW * scale) / 2;
    ty = (vh - naturalH * scale) / 2;
    applyTransform();
  }
  function animateToClamped(cx, cy, targetScale, duration){
    var vw = viewport.clientWidth, vh = viewport.clientHeight;
    var b = panBoundsAt(targetScale);
    animateTo(Math.min(b.maxTx, Math.max(b.minTx, vw / 2 - cx * targetScale)), Math.min(b.maxTy, Math.max(b.minTy, vh / 2 - cy * targetScale)), targetScale, duration);
  }
  function zoomToArea(area){
    animateToClamped(area.centroid.x / 100 * naturalW, area.centroid.y / 100 * naturalH, 2.0, 320);
  }
  function fitBox(minX, minY, maxX, maxY){
    var vw = viewport.clientWidth, vh = viewport.clientHeight;
    var boxW = Math.max(1, maxX - minX), boxH = Math.max(1, maxY - minY);
    var targetScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.min(vw / boxW, vh / boxH) * 0.85));
    animateToClamped((minX + maxX) / 2, (minY + maxY) / 2, targetScale, 320);
  }
  function zoomToAreas(areas){
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    areas.forEach(function(area){ area.polygons.forEach(function(ring){ ring.forEach(function(pt){
      var px = pt[0] / 100 * naturalW, py = pt[1] / 100 * naturalH;
      if(px < minX) minX = px; if(px > maxX) maxX = px; if(py < minY) minY = py; if(py > maxY) maxY = py;
    }); }); });
    fitBox(minX, minY, maxX, maxY);
  }
  function zoomToEventPins(points){
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    points.forEach(function(p){
      var px = p.x / 100 * naturalW, py = p.y / 100 * naturalH;
      if(px < minX) minX = px; if(px > maxX) maxX = px; if(py < minY) minY = py; if(py > maxY) maxY = py;
    });
    if(points.length === 1){ animateToClamped((minX + maxX) / 2, (minY + maxY) / 2, 2.0, 320); return; }
    fitBox(minX, minY, maxX, maxY);
  }

  var animRAF = null, momentumRAF = null, velTrack = [];
  function stopAnim(){ if(animRAF){ cancelAnimationFrame(animRAF); animRAF = null; } }
  function stopMomentum(){ if(momentumRAF){ cancelAnimationFrame(momentumRAF); momentumRAF = null; } }
  function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }
  function animateTo(targetTx, targetTy, targetScale, duration){
    stopAnim(); stopMomentum();
    var sTx = tx, sTy = ty, sScale = scale, start = performance.now();
    function step(now){
      var t = Math.min(1, (now - start) / duration), e = easeOutCubic(t);
      tx = sTx + (targetTx - sTx) * e; ty = sTy + (targetTy - sTy) * e; scale = sScale + (targetScale - sScale) * e;
      applyTransform();
      animRAF = t < 1 ? requestAnimationFrame(step) : null;
    }
    animRAF = requestAnimationFrame(step);
  }
  function trackVelocity(x, y){
    var t = performance.now();
    velTrack.push({ x:x, y:y, t:t });
    while(velTrack.length > 6) velTrack.shift();
    velTrack = velTrack.filter(function(p){ return t - p.t < 120; });
  }
  function getVelocity(){
    if(velTrack.length < 2) return { vx:0, vy:0 };
    var f = velTrack[0], l = velTrack[velTrack.length - 1], dt = l.t - f.t;
    if(dt <= 0) return { vx:0, vy:0 };
    return { vx:(l.x - f.x) / dt, vy:(l.y - f.y) / dt };
  }
  function startMomentum(vx, vy){
    stopMomentum();
    if(Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) return;
    var lastT = performance.now();
    function step(now){
      var dt = Math.min(now - lastT, 48);
      lastT = now;
      tx += vx * dt; ty += vy * dt;
      var decay = Math.pow(0.0025, dt / 1000);
      vx *= decay; vy *= decay;
      var b = panBoundsAt(scale);
      if(tx < b.minTx || tx > b.maxTx) vx = 0;
      if(ty < b.minTy || ty > b.maxTy) vy = 0;
      clampPan(); applyTransform();
      if(Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02){ momentumRAF = null; return; }
      momentumRAF = requestAnimationFrame(step);
    }
    momentumRAF = requestAnimationFrame(step);
  }
  function mapZoomStep(factor){
    stopAnim(); stopMomentum();
    var vw = viewport.clientWidth, vh = viewport.clientHeight, cx = vw / 2, cy = vh / 2;
    var worldX = (cx - tx) / scale, worldY = (cy - ty) / scale;
    var targetScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * factor));
    var b = panBoundsAt(targetScale);
    animateTo(Math.min(b.maxTx, Math.max(b.minTx, cx - worldX * targetScale)), Math.min(b.maxTy, Math.max(b.minTy, cy - worldY * targetScale)), targetScale, 220);
  }
  root.querySelectorAll("[data-zoom]").forEach(function(btn){
    btn.addEventListener("click", function(){ mapZoomStep(btn.getAttribute("data-zoom") === "in" ? 1.3 : 1/1.3); });
  });

  var activePointers = new Map(), dragStart = null, pinchStartDist = null, pinchStartScale = 1;
  var tapCandidate = null, gestureMoved = false, TAP_MOVE_THRESHOLD = 6;
  function dist(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); }
  viewport.addEventListener("pointerdown", function(e){
    if(e.target.closest(".map-zoom-btn")) return;
    stopAnim(); stopMomentum();
    try{ viewport.setPointerCapture(e.pointerId); }catch(err){}
    activePointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if(activePointers.size === 1){
      dragStart = { x:e.clientX, y:e.clientY, tx:tx, ty:ty };
      viewport.classList.add("dragging");
      tapCandidate = { target:e.target, x:e.clientX, y:e.clientY };
      gestureMoved = false;
      velTrack = [{ x:e.clientX, y:e.clientY, t:performance.now() }];
    }else if(activePointers.size === 2){
      var pts = Array.from(activePointers.values());
      pinchStartDist = dist(pts[0], pts[1]);
      pinchStartScale = scale;
      tapCandidate = null;
    }
  });
  viewport.addEventListener("pointermove", function(e){
    if(!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if(tapCandidate && dist({ x:e.clientX, y:e.clientY }, tapCandidate) > TAP_MOVE_THRESHOLD) gestureMoved = true;
    var b;
    if(activePointers.size === 2){
      var pts = Array.from(activePointers.values()), d = dist(pts[0], pts[1]);
      if(pinchStartDist){
        var rect = viewport.getBoundingClientRect();
        var midX = (pts[0].x + pts[1].x) / 2 - rect.left, midY = (pts[0].y + pts[1].y) / 2 - rect.top;
        var worldX = (midX - tx) / scale, worldY = (midY - ty) / scale;
        scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, pinchStartScale * (d / pinchStartDist)));
        tx = midX - worldX * scale; ty = midY - worldY * scale;
        b = panBoundsAt(scale);
        tx = rubberBand(tx, b.minTx, b.maxTx); ty = rubberBand(ty, b.minTy, b.maxTy);
        applyTransform();
      }
    }else if(activePointers.size === 1 && dragStart){
      b = panBoundsAt(scale);
      tx = rubberBand(dragStart.tx + (e.clientX - dragStart.x), b.minTx, b.maxTx);
      ty = rubberBand(dragStart.ty + (e.clientY - dragStart.y), b.minTy, b.maxTy);
      applyTransform();
      trackVelocity(e.clientX, e.clientY);
    }
  });
  function endPointer(e){
    if(!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    viewport.classList.remove("dragging");
    if(activePointers.size < 2) pinchStartDist = null;
    if(activePointers.size === 1){
      var rem = Array.from(activePointers.values())[0];
      dragStart = { x:rem.x, y:rem.y, tx:tx, ty:ty };
      tapCandidate = null;
      velTrack = [{ x:rem.x, y:rem.y, t:performance.now() }];
    }
    if(activePointers.size === 0){
      var wasDragging = !!dragStart;
      dragStart = null;
      var b = panBoundsAt(scale);
      var out = tx < b.minTx - 0.5 || tx > b.maxTx + 0.5 || ty < b.minTy - 0.5 || ty > b.maxTy + 0.5;
      if(out) animateTo(Math.min(b.maxTx, Math.max(b.minTx, tx)), Math.min(b.maxTy, Math.max(b.minTy, ty)), scale, 260);
      else if(wasDragging){ var v = getVelocity(); startMomentum(v.vx, v.vy); }
      velTrack = [];
      // pointer capture のためネイティブのclickが来ないので、タップはここで判定する
      if(tapCandidate && !gestureMoved){
        var pinEl = tapCandidate.target.closest(".map-pin");
        var areaEl = tapCandidate.target.closest(".map-area-shape");
        if(pinEl && pinEl._pinData) handlePinTap(pinEl._pinData);
        else{
          if(!areaEl) areaEl = findAreaShapeAtPoint(tapCandidate.x, tapCandidate.y);
          if(areaEl && areaEl._areaData) showAreaInfo(areaEl._areaData, areaEl._areaKind);
        }
      }
      tapCandidate = null;
    }
  }
  viewport.addEventListener("pointerup", endPointer);
  viewport.addEventListener("pointercancel", endPointer);
  viewport.addEventListener("pointerleave", function(e){ if(activePointers.has(e.pointerId)) endPointer(e); });
  viewport.addEventListener("wheel", function(e){
    e.preventDefault();
    stopAnim(); stopMomentum();
    var rect = viewport.getBoundingClientRect();
    var cx = e.clientX - rect.left, cy = e.clientY - rect.top;
    var worldX = (cx - tx) / scale, worldY = (cy - ty) / scale;
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * (e.deltaY < 0 ? 1.15 : 1/1.15)));
    tx = cx - worldX * scale; ty = cy - worldY * scale;
    clampPan(); applyTransform();
  }, { passive:false });
  function onResize(){ if(!document.body.contains(root)){ window.removeEventListener("resize", onResize); return; } stopAnim(); stopMomentum(); clampPan(); applyTransform(); }
  window.addEventListener("resize", onResize);

  // ── 画像読み込み後：初期表示と、?loc= に相当する出現場所の選択表示 ──
  var highlightLocKey = opts.loc || null;
  mapImg.onload = function(){
    naturalW = mapImg.naturalWidth; naturalH = mapImg.naturalHeight;
    stage.style.width = naturalW + "px"; stage.style.height = naturalH + "px";
    fitToViewport();
    renderPins();
    renderAreas();
    if(!highlightLocKey) return;
    if(M.mapGenericBigAreaLocations && M.mapGenericBigAreaLocations[highlightLocKey]){
      var bigArea = (M.mapAreasBig||[]).filter(function(a){ return a.key === M.mapGenericBigAreaLocations[highlightLocKey]; })[0];
      if(bigArea){ zoomToArea(bigArea); showAreaInfo(bigArea, "big"); }
    }else if(M.mapMultiAreaLocations && M.mapMultiAreaLocations[highlightLocKey]){
      var areas = M.mapMultiAreaLocations[highlightLocKey].map(function(k){ return (M.mapAreasSmall||[]).filter(function(a){ return a.key === k; })[0]; }).filter(Boolean);
      if(areas.length){ zoomToAreas(areas); showMultiAreaInfo(areas); }
    }else if(M.mapLocationEventLinks && M.mapLocationEventLinks[highlightLocKey]){
      var eventKey = M.mapLocationEventLinks[highlightLocKey];
      var matches = M.mapEvents.filter(function(e){ return e.key === eventKey; });
      if(matches.length){ zoomToEventPins(matches); showPinInfo({ name:highlightLocKey, cat:"event", key:eventKey, x:matches[0].x, y:matches[0].y }); }
    }else if(M.mapLocationLinks){
      var coord = M.mapLocationLinks[highlightLocKey];
      var areaEl = coord ? findAreaForWorldPoint(coord.x, coord.y) : null;
      if(areaEl && areaEl._areaData){ zoomToArea(areaEl._areaData); showAreaInfo(areaEl._areaData, areaEl._areaKind); }
    }
  };
  mapImg.src = imgSrc("map:map");
  renderPins();
  renderAreas();
}

// エリア詳細モーダル（本サイト map.html の #areaDetailModal と同じ内容）
function ensureAreaDetailModal(){
  var m = document.getElementById("areaDetailModal");
  if(m) return m;
  m = document.createElement("div");
  m.id = "areaDetailModal";
  m.innerHTML =
    '<div class="area-detail-box">'
    + '<div class="area-detail-cat"></div>'
    + '<h3 class="area-detail-name"></h3>'
    + '<button type="button" class="area-detail-zoom-btn"></button>'
    + '<div class="area-detail-section-title">ここで見つかる生き物</div>'
    + '<div class="area-detail-now-context"></div>'
    + '<div class="area-detail-list"></div>'
    + '<div style="text-align:center;margin-top:20px;"><button type="button" class="area-detail-close">閉じる</button></div>'
  + '</div>';
  m.addEventListener("click", function(e){ if(e.target === m) closeAreaDetailModal(); });
  m.querySelector(".area-detail-close").addEventListener("click", closeAreaDetailModal);
  document.body.appendChild(m);
  return m;
}
function closeAreaDetailModal(){
  var m = document.getElementById("areaDetailModal");
  if(m) m.style.display = "none";
}

// マップページ
function renderMap(){
  withAsset("map", ["World Map","マップ"], "ドラッグで移動・ピンチ／ホイールで拡大縮小できます", function(){
    createMapView(document.getElementById("pageBody"));
  });
}

// 図鑑詳細の「地図で見る」：ページ遷移せず、埋め込みモーダルでマップを開いてその場所を選択表示する
// （本サイト js/main.js の openMapEmbed と同じ挙動。モーダルを開いている間は背景のスクロールを止める）
var mapEmbedScrollY = 0;
function openMapEmbed(location){
  var modal = document.getElementById("mapEmbedModal");
  if(!modal){
    modal = document.createElement("div");
    modal.id = "mapEmbedModal";
    modal.innerHTML = '<div class="map-embed-box"><button type="button" class="map-embed-close" aria-label="閉じる">'+mapIcon("close",14)+'</button><div class="map-embed-body"></div></div>';
    modal.addEventListener("click", function(e){ if(e.target === modal) closeMapEmbed(); });
    modal.querySelector(".map-embed-close").addEventListener("click", closeMapEmbed);
    document.body.appendChild(modal);
  }
  var body = modal.querySelector(".map-embed-body");
  mapEmbedScrollY = window.scrollY;
  document.body.style.position = "fixed";
  document.body.style.top = -mapEmbedScrollY + "px";
  document.body.style.width = "100%";
  modal.style.display = "block";
  body.innerHTML = loadingHTML();
  needAsset("map", function(){ createMapView(body, { loc: location }); });
}
function closeMapEmbed(){
  var modal = document.getElementById("mapEmbedModal");
  if(!modal) return;
  modal.style.display = "none";
  modal.querySelector(".map-embed-body").innerHTML = "";
  closeAreaDetailModal();
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  window.scrollTo(0, mapEmbedScrollY);
}
