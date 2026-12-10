/* ---------- 図鑑ページ（生き物＋料理・園芸・雪像・砂像・かぼちゃ・貝殻を統一） ---------- */
var zukanCat = "fish";
var filters = { location: null, q: "", uncomp: false, unauth: false, sort: "book" };

function zukanTabLabel(k){ return CATALOG_META[k].noun; }
function zukanHasLocation(k){ return k !== "food" && k !== "crop" && k !== "flower"; }
function zukanActiveFilterCount(){ return (filters.location ? 1 : 0) + (filters.uncomp ? 1 : 0) + (filters.unauth ? 1 : 0); }
function zukanFilteredList(){
  var list = (CATALOG[zukanCat] || []).slice();
  if(zukanHasLocation(zukanCat) && filters.location) list = list.filter(function(x){ return x.location === filters.location; });
  if(filters.q) list = list.filter(function(x){ return x.name.indexOf(filters.q) !== -1; });
  if(filters.uncomp) list = list.filter(function(x){ return !(records[x.id] && records[x.id].comp); });
  if(filters.unauth) list = list.filter(function(x){ return x.auth !== false && !(records[x.id] && records[x.id].auth); });
  if(filters.sort === "level") list.sort(function(a,b){ return (a.level||0) - (b.level||0); });
  if(filters.sort === "price") list.sort(function(a,b){ return catalogBasePrice(zukanCat, b) - catalogBasePrice(zukanCat, a); });
  return list;
}
function tilesHTML(catKey, items){
  return items.map(function(item){ return catalogCardHTML(catKey, item); }).join("");
}
function animateTiles(grid){
  Array.prototype.forEach.call(grid.children, function(el, i){ el.style.animationDelay = (Math.min(i, 24)*24)+"ms"; el.classList.add("rv"); });
}
function renderZukan(){
  var html = ''
  + '<div class="ph"><div class="wrap ph-inner">'
  +   '<div class="ph-text">'
  +     '<div class="ph-eyebrow">Hatopi Dex</div>'
  +     '<h1 class="ph-title">はとぴ図鑑</h1>'
  +     '<p class="ph-sub">生き物・料理・園芸・雪像・砂像・かぼちゃ・貝殻をまとめて検索、絞り込みできます。</p>'
  +   '</div>'
  +   '<div class="ph-deco">'+birdDecoSvg()+'</div>'
  + '</div></div>'
  + '<div class="wrap">'
  +   '<div class="subcats" role="tablist" aria-label="カテゴリ">'
  +     CATALOG_ORDER.map(function(k){
          return '<button role="tab" aria-selected="'+(zukanCat===k)+'" data-zukan-cat="'+k+'">'+gicon(CATALOG_META[k].genre)+' '+zukanTabLabel(k)+'</button>';
        }).join("")
  +   '</div>'
  +   '<div class="toolbar">'
  +     '<div class="searchrow">'
  +       '<label class="searchbox">'+searchIcon()+'<input type="search" id="zukanSearch" placeholder="'+CATALOG_META[zukanCat].search+'" aria-label="検索" value="'+filters.q+'"></label>'
  +       '<button class="fbtn" id="openFilter">'+filterIcon()+'<span>絞り込み</span>'+(zukanActiveFilterCount()?'<span class="fbadge">'+zukanActiveFilterCount()+'</span>':'')+'</button>'
  +     '</div>'
  +     '<div class="factive" id="zukanChips">'+renderActiveChips()+'</div>'
  +     '<div class="metarow"><span><b class="num" id="zukanCount">0</b> 件</span>'
  +       '<select aria-label="並び替え" id="zukanSort"><option value="book">図鑑番号順</option><option value="level">レベル順</option><option value="price">売値順</option></select></div>'
  +   '</div>'
  +   '<div class="tile-grid" id="fishGrid"></div>'
  +   '<div id="zukanEnded"></div>'
  + '</div>';
  document.getElementById("page").innerHTML = html;
  document.getElementById("zukanSort").value = filters.sort;

  var grid = document.getElementById("fishGrid");
  var endedBox = document.getElementById("zukanEnded");
  function draw(){
    var filtered = zukanFilteredList();
    var active = filtered.filter(function(x){ return !x.ended; });
    var ended = filtered.filter(function(x){ return x.ended; });
    document.getElementById("zukanCount").textContent = filtered.length;
    grid.innerHTML = active.length ? tilesHTML(zukanCat, active) : (ended.length ? "" : '<p class="badge-note" style="grid-column:1/-1;text-align:center;">該当するものがありません</p>');
    animateTiles(grid);
    bindCatalogGrid(grid);
    endedBox.innerHTML = ended.length
      ? '<div class="zukan-sec">終了したシーズン・フェス限定</div><p class="zukan-sec-note">現在このシーズン・フェスは終了しています</p><div class="tile-grid" id="zukanEndedGrid">'+tilesHTML(zukanCat, ended)+'</div>'
      : "";
    if(ended.length) bindCatalogGrid(document.getElementById("zukanEndedGrid"));
  }
  draw();

  document.querySelectorAll('[data-zukan-cat]').forEach(function(b){
    b.addEventListener("click", function(){
      zukanCat = b.getAttribute("data-zukan-cat");
      filters.location = null; filters.q = "";
      renderZukan();
    });
  });
  document.getElementById("openFilter").addEventListener("click", function(){ renderFilterSheet(); openSheet(document.getElementById("filterSheet")); });
  document.getElementById("zukanSearch").addEventListener("input", function(e){ filters.q = e.target.value; draw(); });
  document.getElementById("zukanSort").addEventListener("change", function(e){ filters.sort = e.target.value; draw(); });
  document.querySelectorAll(".factive .chip:not(.reset) button").forEach(function(b){
    b.addEventListener("click", function(){ filters[b.getAttribute("data-clear")] = b.getAttribute("data-clear") === "location" ? null : false; renderZukan(); });
  });
  var resetChip = document.querySelector(".factive .chip.reset");
  if(resetChip) resetChip.addEventListener("click", function(){ filters.location = null; filters.uncomp = false; filters.unauth = false; renderZukan(); });
  renderBugTimerWidget(zukanCat === "bug");
}

function renderActiveChips(){
  var chips = [];
  if(filters.location) chips.push('<span class="chip">出現場所：'+filters.location+'<button aria-label="解除" data-clear="location">✕</button></span>');
  if(filters.uncomp) chips.push('<span class="chip">未コンプのみ<button aria-label="解除" data-clear="uncomp">✕</button></span>');
  if(filters.unauth) chips.push('<span class="chip">未認証のみ<button aria-label="解除" data-clear="unauth">✕</button></span>');
  if(!chips.length) return "";
  return chips.join("") + '<span class="chip reset">すべて解除</span>';
}
