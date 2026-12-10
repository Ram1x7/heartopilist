function catalogThumbHTML(catKey, item){
  var src = imgSrc(item.img);
  if(src) return '<img src="'+src+'" alt="" style="width:94%;height:94%;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25));">';
  return item.shadow ? (EMOJI[item.shadow]||"❔") : gicon(CATALOG_META[catKey].genre, 30);
}
// 本サイトのformatWeather()/formatTime()と同じ表記：全天気・全時間、時間帯は連続をまとめて「18〜12」のように表示
function fmtDexWeather(arr){ return arr.length === 3 ? "全天気" : arr.join("・"); }
function fmtDexTime(arr){
  var order = ["0-6","6-12","12-18","18-0"];
  if(arr.length === 4) return "全時間";
  var sorted = order.filter(function(z){ return arr.indexOf(z) !== -1; });
  var result = [], start = null, prev = null;
  sorted.forEach(function(cur){
    if(start === null){ start = cur; prev = cur; return; }
    if(order.indexOf(cur) === order.indexOf(prev) + 1){ prev = cur; return; }
    result.push(start.split("-")[0]+"〜"+prev.split("-")[1]);
    start = cur; prev = cur;
  });
  if(start) result.push(start.split("-")[0]+"〜"+prev.split("-")[1]);
  return result.join("/");
}
// 料理・園芸の時間表記（本サイト foods.html / garden.html の formatTime() と同じ）
function fmtMinutes(min){
  if(!min) return "即時";
  if(min < 60) return min+"分";
  var h = Math.floor(min/60), m = min % 60;
  return m === 0 ? h+"時間" : h+"時間 "+m+"分";
}
function coinText(v){ return curIcon("coin")+v.toLocaleString(); }
function limitedLabel(item){
  if(!item.season && !item.fes) return "";
  return (item.fes ? "フェス限定" : "シーズン限定") + (item.ended ? "（終了）" : "（開催中）");
}
function catalogDetailRows(catKey, item){
  if(catKey === "crop" || catKey === "flower"){
    var r = [["レベル", "Lv."+item.level],["成長時間", fmtMinutes(item.growTime)],["種の値段", coinText(item.seedPrice)]];
    if(catKey === "crop" && item.weedCount != null) r.push(["草抜き", "最大"+item.weedCount+"回"]);
    if(item.isEvent && item.eventName) r.push([item.fes ? "フェス" : "シーズン", item.eventName+(item.ended ? "（終了）" : "（開催中）")]);
    return r;
  }
  if(catKey === "food"){
    var fr = [["材料費", item.cost != null ? coinText(item.cost) : "未確認"],["調理時間", item.time != null ? fmtMinutes(item.time) : "未確認"]];
    if(item.level != null) fr.push(["レベル", "Lv."+item.level]);
    if(limitedLabel(item)) fr.push(["期間限定", limitedLabel(item)]);
    return fr;
  }
  var noMap = /彫刻|清掃|クエスト/.test(item.location);
  var rows = [["場所", item.location + (noMap ? "" : '<a class="cm-maplink" href="#map">📍地図で見る</a>')]];
  if(catKey !== "kabotya"){
    rows.push(["天気", fmtDexWeather(item.weather)]);
    rows.push(["時間", fmtDexTime(item.time)]);
  }
  if(item.designShape) rows.push(["デザイン", item.designShape]);
  if(item.craftAnswer) rows.push(["回答", item.craftAnswer]);
  if(item.star5) rows.push(["★5条件", item.star5]);
  if(limitedLabel(item)) rows.push(["期間限定", limitedLabel(item)]);
  if(item.authCount && item.auth !== false) rows.push(["認証に必要な数", curIcon("master",16)+item.authCount.toLocaleString()]);
  if(catKey === "food" && item.authTarget) rows.push(["認証に必要な数", curIcon("master",16)+item.authTarget.toLocaleString()]);
  return rows;
}
// 売値は★1の値段を基準に★2〜5を自動計算する（js/main.jsのcalcStars()・js/price-calc.jsのderivePrices()と同じ倍率）。
// 野鳥だけ特殊計算（birdStar2）。失敗作・壊れ物など star1Only の場合は★1のみ。個別指定の prices があればそれを優先
function birdStar2(base){
  var value = base * 4;
  if(value <= 16) return value;
  return Math.ceil(value / 10) * 10;
}
function calcCreatureStars(base, isBird){
  if(!base) return [null,null,null,null,null];
  if(isBird){
    var star2 = birdStar2(base);
    return [base, star2, star2*2, star2*4, star2*8];
  }
  return [base, Math.floor(base*1.5), Math.floor(base*2), Math.floor(base*4), Math.floor(base*8)];
}
var PRODUCE_PRICE_MULTIPLIERS = { food:[1,1.5,2,4,8], crop:[1,1.34,1.67,2,3], flower:[1,1.5,2,2.5,4] };
function derivePrices(base, kind, rarity){
  if(base == null) return [null,null,null,null,null];
  return PRODUCE_PRICE_MULTIPLIERS[kind].map(function(m, i){ return (rarity && !rarity[i]) ? null : Math.floor(base*m); });
}
function catalogStarPrices(catKey, item){
  if(PRODUCE_PRICE_MULTIPLIERS[catKey]) return derivePrices(item.prices ? item.prices[0] : null, catKey, item.rarity);
  if(item.star1Only) return [item.price, null, null, null, null];
  if(Array.isArray(item.prices)) return item.prices;
  return calcCreatureStars(item.price, catKey === "bird");
}
function catalogFesPrices(catKey, item){
  if(item.fesCoinPrice == null) return null;
  if(PRODUCE_PRICE_MULTIPLIERS[catKey]) return derivePrices(item.fesCoinPrice, catKey, item.rarity);
  if(Array.isArray(item.fesPrices)) return item.fesPrices;
  return calcCreatureStars(item.fesCoinPrice, catKey === "bird");
}
function catalogBasePrice(catKey, item){ var p = catalogStarPrices(catKey, item); return p[0] || 0; }
function priceTableHTML(catKey, item){
  var prices = catalogStarPrices(catKey, item);
  var fes = catalogFesPrices(catKey, item);
  var fesIcon = item.fesCoinIcon || "fescoin";
  var isFood = catKey === "food", isGarden = catKey === "crop" || catKey === "flower";
  var cost = isFood ? item.cost : isGarden ? item.seedPrice : null;
  var head = '<tr><th>レア度</th><th>売価</th>' + ((isFood || isGarden) ? '<th>利益</th>' : '') + (fes ? '<th>フェスコイン</th>' : '') + (isFood ? '<th>回復量</th>' : '') + '</tr>';
  var rows = prices.map(function(p, i){
    if(p == null && (isFood || isGarden)) return "";
    var cells = '<td>★'+(i+1)+'</td><td'+(p==null?' class="na">-':'>'+coinText(p))+'</td>';
    if(isFood || isGarden){
      if(cost == null || p == null) cells += '<td class="na">未確認</td>';
      else { var pr = p - cost; cells += '<td class="'+(pr>=0?"plus":"minus")+'">'+(pr>=0?"+":"-")+Math.abs(pr).toLocaleString()+'</td>'; }
    }
    if(fes) cells += '<td>'+(fes[i]!=null ? curIcon(CUR_IMG[fesIcon] ? fesIcon : "fescoin")+fes[i].toLocaleString() : "-")+'</td>';
    if(isFood) cells += '<td>'+(item.restore && Number.isFinite(item.restore[i]) ? curIcon("kaifuku")+item.restore[i] : "未確認")+'</td>';
    return '<tr>'+cells+'</tr>';
  }).join("");
  return '<table class="cm-price">'+head+rows+'</table>';
}
function catalogExtraHTML(catKey, item){
  if(catKey === "food" && item.materials){
    var mats = item.materials.map(function(label, i){
      if(!label) return "";
      var im = item.materials_image && item.materials_image[i];
      return '<div class="cm-mat">'+(im ? '<img src="'+imgSrc(im)+'" alt="">' : '')+'<span>'+label+'</span></div>';
    }).join("");
    if(!mats) return "";
    var hint = item.materials.some(function(m){ return m && m.indexOf("(@") !== -1; });
    return '<div class="cm-sec">素材</div><div class="cm-mats">'+mats+'</div>'
      + (hint ? '<p class="cm-hint">（）内の数値は素材の購入価格の目安です（種から育てる場合は種の価格）</p>' : '');
  }
  if(catKey === "flower" && item.colors && item.colors.length){
    return '<div class="cm-sec">交配で作れる色</div><div class="cm-colors">'+item.colors.map(function(c){ return '<span>'+c+'</span>'; }).join("")+'</div>'
      + '<p class="cm-hint">毎朝6時に交配が行われます。同じ色を2株並べると上のレア度の種ができます。</p>';
  }
  return "";
}
function catalogTileImgHTML(catKey, item){
  var src = imgSrc(item.img);
  if(src) return '<img src="'+src+'" alt="">';
  var fallback = item.shadow ? (EMOJI[item.shadow]||"❔") : gicon(CATALOG_META[catKey].genre, 28);
  return '<div class="emoji-fallback">'+fallback+'</div>';
}
function catalogCardHTML(catKey, item){
  var rec = records[item.id] || {};
  var shadowBadge = item.shadow ? '<div class="shadow-badge'+(item.shadow==="金"?" shadow-gold":"")+(item.shadow==="青"?" shadow-blue":"")+'">'+item.shadow+'</div>' : "";
  return '<div class="titem'+(rec.comp?" is-comp":"")+(rec.auth?" is-auth":"")+(item.ended?" is-ended":"")+'">'
    + '<button class="hit" data-cat="'+catKey+'" data-id="'+item.id+'" aria-label="'+item.name+'の詳細を見る"></button>'
    + '<div class="img-wrap">'
    +   (item.level!=null ? '<div class="level-badge">Lv.'+item.level+'</div>' : '')
    +   shadowBadge
    +   '<button class="check-btn'+(rec.comp?" checked":"")+'" data-id="'+item.id+'" data-kind="comp" aria-pressed="'+(!!rec.comp)+'" aria-label="'+item.name+'をコンプ済みにする">'+starIcon()+'</button>'
    +   (item.auth !== false ? '<button class="auth-btn'+(rec.auth?" checked":"")+'" data-id="'+item.id+'" data-kind="auth" aria-pressed="'+(!!rec.auth)+'" aria-label="'+item.name+'を認証マスターにする">'+medalIcon()+'</button>' : '')
    +   catalogTileImgHTML(catKey,item)
    + '</div>'
    + '<div class="item-name">'+item.name+'</div>'
  + '</div>';
}
function openCatalogDetail(catKey, id){
  var item = CATALOG[catKey].filter(function(x){ return x.id === id; })[0];
  if(!item) return;
  var modal = document.getElementById("catModal");
  var imgBox = (catKey === "crop" || catKey === "flower") && item.seedImg
    ? '<div class="cm-img cm-img2"><figure><img src="'+imgSrc(item.seedImg)+'" alt=""><figcaption>種</figcaption></figure><figure>'+catalogTileImgHTML(catKey,item)+'<figcaption>'+(catKey==="flower"?"花":"作物")+'</figcaption></figure></div>'
    : '<div class="cm-img">'+catalogTileImgHTML(catKey,item)+'</div>';
  document.getElementById("catModalBox").innerHTML =
    '<h3 class="cm-name">'+item.name+'</h3>'
    + imgBox
    + '<div class="cm-info">' + catalogDetailRows(catKey,item).map(function(r){
        return '<div class="cm-row"><span class="cm-label">'+r[0]+'</span><span class="cm-value">'+r[1]+'</span></div>';
      }).join("") + '</div>'
    + priceTableHTML(catKey, item)
    + catalogExtraHTML(catKey, item)
    + '<button type="button" class="cm-close" data-close-sheet>閉じる</button>';
  modal.querySelector(".cm-close").addEventListener("click", closeSheet);
  var mapLink = modal.querySelector(".cm-maplink");
  if(mapLink) mapLink.addEventListener("click", closeSheet);
  openSheet(modal);
}
document.getElementById("catModal").addEventListener("click", function(e){ if(e.target.id === "catModal") closeSheet(); });
function bindCatalogGrid(grid){
  grid.querySelectorAll(".hit").forEach(function(btn){
    btn.addEventListener("click", function(){ openCatalogDetail(btn.getAttribute("data-cat"), btn.getAttribute("data-id")); });
  });
  grid.querySelectorAll(".check-btn, .auth-btn").forEach(function(btn){
    btn.addEventListener("click", function(e){ e.stopPropagation(); toggleRecord(btn.getAttribute("data-id"), btn.getAttribute("data-kind")); });
  });
}
/* ---------- いま出現中の判定（js/main.jsのrender()と同じ考え方。料理・作物・花は天気の影響を受けないため対象外、
   終了したシーズン・フェス限定も除外、かぼちゃは出現天気・時間の概念がないため常に対象） ---------- */
function catalogIsNow(catKey, item, cat, zone){
  if(item.ended) return false;
  if(catKey === "kabotya") return true;
  var weatherMatch = item.weather.length === 3 || item.weather.indexOf(cat) !== -1;
  var timeMatch = item.time.length === 4 || item.time.indexOf(zone) !== -1;
  return weatherMatch && timeMatch;
}
var NOW_CATEGORIES = ["fish","bug","bird","sand","snow","shell","kabotya"];
function nowAppearingAll(weatherName, zone, catFilter){
  var cat = WEATHER_DEX_CATEGORY[weatherName] || "晴れ";
  var keys = catFilter ? [catFilter] : NOW_CATEGORIES;
  var results = [];
  keys.forEach(function(k){
    (CATALOG[k] || []).forEach(function(item){
      if(catalogIsNow(k, item, cat, zone)) results.push({ catKey:k, item:item });
    });
  });
  return results;
}
