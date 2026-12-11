/* ---------- 共通：ローカル保存のヘルパー ---------- */
function lsGet(key, def){ try{ var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; }catch(e){ return def; } }
function lsSet(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){} }
function escHTML(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
function withAsset(name, title, sub, render){
  document.getElementById("page").innerHTML = phBand(title[0], title[1], sub) + '<div class="wrap">'+loadingHTML()+'</div>';
  var token = location.hash;
  needAsset(name, function(data){
    if(location.hash !== token) return;
    if(!data){ document.querySelector("#page .wrap:last-child").innerHTML = '<p class="badge-note">データを読み込めませんでした。</p>'; return; }
    render(data);
  });
}

/* ---------- ペット（js/data-cats.js・js/data-dogs.js。本サイトpet.htmlと同じく、ペットごとに
   あげた（画像タップ）／好き／嫌い を記録する。好き→嫌い→未記録→あげた済み の順に並ぶ） ---------- */
var PETS_KEY = "protoUiDemo_pets";
function loadPetList(){
  var pets = lsGet(PETS_KEY, null);
  if(!Array.isArray(pets) || !pets.length){ pets = [{ id: 1, name: "ペット1", type: "dog" }]; lsSet(PETS_KEY, pets); }
  return pets;
}
var currentPetId = null, petQuery = "";
function petStateKey(pet, foodId){ return "protoUiDemo_pet_"+pet.id+"_"+pet.type+"_"+foodId; }
function renderPet(){
  withAsset("pets", ["Pet Food","ペットのエサ"], "ペットごとに、あげたエサ・好き・嫌いを記録できます。エサの画像をタップすると「あげた」になります。", function(data){
    var pets = loadPetList();
    if(!pets.some(function(p){ return p.id === currentPetId; })) currentPetId = pets[0].id;
    var pet = pets.filter(function(p){ return p.id === currentPetId; })[0];
    var foods = pet.type === "dog" ? data.dogs : data.cats;
    var wrap = document.querySelector("#page .wrap:last-child");
    wrap.innerHTML =
      '<div class="pet-bar">'
      +   '<div class="seg" role="tablist" aria-label="ペット">' + pets.map(function(p){
            return '<button role="tab" aria-selected="'+(p.id===currentPetId)+'" data-pet-id="'+p.id+'">'+(p.type==="dog"?"🐶":"🐱")+' '+escHTML(p.name)+'</button>';
          }).join("") + '</div>'
      + '</div>'
      + '<div class="pet-tools">'
      +   '<select id="petNewType" aria-label="追加するペットの種類"><option value="dog">イヌ</option><option value="cat">ネコ</option></select>'
      +   '<button class="pet-tool" id="petAdd">＋ 追加</button>'
      +   '<button class="pet-tool" id="petRename">名前変更</button>'
      +   '<button class="pet-tool" id="petDelete">削除</button>'
      + '</div>'
      + '<div class="pet-progress"><span id="petProgLabel"></span><div class="meter"><i id="petProgFill"></i></div></div>'
      + '<div class="toolbar"><div class="searchrow"><label class="searchbox">'+searchIcon()+'<input type="search" id="petSearch" placeholder="エサの名前で検索" aria-label="検索" value="'+escHTML(petQuery)+'"></label>'
      +   '<button class="fbtn" id="petReset">リセット</button></div></div>'
      + '<div class="tile-grid" id="petGrid"></div>';
    function stateOf(f){ return lsGet(petStateKey(pet, f.id), { like:false, dislike:false, given:false }); }
    function prio(s){ return s.like ? 1 : s.dislike ? 2 : !s.given ? 3 : 4; }
    function draw(){
      var list = foods.map(function(f, i){ return { f:f, s:stateOf(f), i:i }; });
      var done = list.filter(function(x){ return x.s.like || x.s.dislike || x.s.given; }).length;
      document.getElementById("petProgLabel").textContent = "エサリスト "+done+" / "+foods.length;
      document.getElementById("petProgFill").style.width = (foods.length ? done/foods.length*100 : 0)+"%";
      list.sort(function(a,b){ return prio(a.s) - prio(b.s) || a.i - b.i; });
      if(petQuery) list = list.filter(function(x){ return x.f.name.indexOf(petQuery) !== -1; });
      var grid = document.getElementById("petGrid");
      grid.innerHTML = list.map(function(x){
        var s = x.s;
        return '<div class="titem pet-food'+(s.like?" like":s.dislike?" dislike":s.given?" given":"")+'">'
          + '<button class="pet-img" data-food="'+x.f.id+'" aria-label="'+escHTML(x.f.name)+'をあげた"><img src="'+imgSrc(x.f.img)+'" alt=""></button>'
          + '<div class="item-name">'+escHTML(x.f.name)+'</div>'
          + '<div class="pet-btns"><button data-like="'+x.f.id+'" aria-pressed="'+s.like+'">好き</button><button data-dislike="'+x.f.id+'" aria-pressed="'+s.dislike+'">嫌い</button></div>'
        + '</div>';
      }).join("");
      function upd(id, fn){
        var f = foods.filter(function(x){ return x.id === id; })[0];
        var s = stateOf(f); fn(s); lsSet(petStateKey(pet, id), s); draw();
      }
      grid.querySelectorAll("[data-food]").forEach(function(b){ b.addEventListener("click", function(){ upd(b.getAttribute("data-food"), function(s){ s.given = !s.given; }); }); });
      grid.querySelectorAll("[data-like]").forEach(function(b){ b.addEventListener("click", function(){ upd(b.getAttribute("data-like"), function(s){ s.like = !s.like; s.dislike = false; }); }); });
      grid.querySelectorAll("[data-dislike]").forEach(function(b){ b.addEventListener("click", function(){ upd(b.getAttribute("data-dislike"), function(s){ s.dislike = !s.dislike; s.like = false; }); }); });
    }
    draw();
    document.getElementById("petSearch").addEventListener("input", function(e){ petQuery = e.target.value; draw(); });
    wrap.querySelectorAll("[data-pet-id]").forEach(function(b){ b.addEventListener("click", function(){ currentPetId = Number(b.getAttribute("data-pet-id")); renderPet(); }); });
    document.getElementById("petAdd").addEventListener("click", function(){
      if(pets.length >= 13){ toast("ペットは最大13匹までです"); return; }
      var id = Date.now();
      pets.push({ id:id, name:"ペット"+(pets.length+1), type:document.getElementById("petNewType").value });
      lsSet(PETS_KEY, pets); currentPetId = id; renderPet();
    });
    document.getElementById("petRename").addEventListener("click", function(){
      var n = prompt("名前変更", pet.name);
      if(n){ pet.name = n.slice(0, 12); lsSet(PETS_KEY, pets); renderPet(); }
    });
    document.getElementById("petDelete").addEventListener("click", function(){
      if(!confirm("「"+pet.name+"」を削除しますか？")) return;
      foods.forEach(function(f){ try{ localStorage.removeItem(petStateKey(pet, f.id)); }catch(e){} });
      pets = pets.filter(function(p){ return p.id !== pet.id; });
      lsSet(PETS_KEY, pets); currentPetId = null; renderPet();
    });
    document.getElementById("petReset").addEventListener("click", function(){
      if(!confirm("このペットの記録をリセットしますか？")) return;
      foods.forEach(function(f){ try{ localStorage.removeItem(petStateKey(pet, f.id)); }catch(e){} });
      draw();
    });
  });
}

/* ---------- 実績（js/data-achievements.js。バッジをタップして詳細を開き、獲得済みを記録できる。
   隠し実績は獲得するまで名前を「？？？」にして、ヒント文だけを見せる） ---------- */
var ACH_KEY = "protoUiDemo_achievements";
var achFilter = "all";
function renderAchievements(){
  withAsset("achievements", ["Achievements","実績"], "実績バッジの一覧です。タップすると達成条件を確認でき、獲得済みとして記録できます。", function(list){
    var wrap = document.querySelector("#page .wrap:last-child");
    function draw(){
      var got = lsGet(ACH_KEY, {});
      var done = list.filter(function(a){ return got[a.id]; }).length;
      var shown = list.filter(function(a){ return achFilter === "all" || (achFilter === "got" ? got[a.id] : !got[a.id]); });
      wrap.innerHTML =
        '<div class="pet-progress"><span>獲得 '+done+' / '+list.length+'</span><div class="meter"><i style="width:'+(done/list.length*100)+'%"></i></div></div>'
        + '<div class="seg" role="tablist" style="margin:4px 0 0;">'
        +   [["all","すべて"],["not","未獲得"],["got","獲得済み"]].map(function(t){ return '<button role="tab" aria-selected="'+(achFilter===t[0])+'" data-ach-f="'+t[0]+'">'+t[1]+'</button>'; }).join("")
        + '</div>'
        + '<div class="badge-grid" id="achGrid">' + shown.map(function(a){
            var isGot = !!got[a.id];
            var src = isGot ? imgSrc(a.img) : imgSrc(a.hidden ? null : (a.imgLocked || a.img));
            var label = (a.hidden && !isGot) ? "？？？" : a.name;
            return '<button class="badge'+(isGot?"":" locked")+(a.hidden?" hidden-ach":"")+'" data-ach="'+a.id+'">'
              + '<span class="badge-ico">'+(src ? '<img src="'+src+'" alt="">' : '<span class="lock">🔒</span>')+'</span>'
              + '<span class="badge-label">'+escHTML(label)+'</span>'
            + '</button>';
          }).join("") + '</div>';
      wrap.querySelectorAll("[data-ach-f]").forEach(function(b){ b.addEventListener("click", function(){ achFilter = b.getAttribute("data-ach-f"); draw(); }); });
      wrap.querySelectorAll("[data-ach]").forEach(function(b){ b.addEventListener("click", function(){ openAch(Number(b.getAttribute("data-ach"))); }); });
    }
    function openAch(id){
      var a = list.filter(function(x){ return x.id === id; })[0];
      var got = lsGet(ACH_KEY, {});
      var isGot = !!got[id];
      var src = isGot ? imgSrc(a.img) : imgSrc(a.hidden ? null : (a.imgLocked || a.img));
      document.getElementById("catModalBox").innerHTML =
        '<h3 class="cm-name">'+escHTML((a.hidden && !isGot) ? "？？？" : a.name)+'</h3>'
        + '<div class="cm-img">'+(src ? '<img src="'+src+'" alt="">' : '<div class="emoji-fallback">🔒</div>')+'</div>'
        + '<div class="cm-info">'
        +   (a.hidden && !isGot ? '<div class="cm-row"><span class="cm-label">ヒント</span><span class="cm-value">'+escHTML(a.flavorText||"")+'</span></div>' : '')
        +   '<div class="cm-row"><span class="cm-label">達成条件</span><span class="cm-value">'+escHTML(a.condition)+'</span></div>'
        +   '<div class="cm-row"><span class="cm-label">称号報酬</span><span class="cm-value">'+escHTML(a.rewardTitle||"-")+'</span></div>'
        + '</div>'
        + (a.conditionNotes ? '<ul class="cm-notes">'+a.conditionNotes.map(function(n){ return '<li>'+escHTML(n)+'</li>'; }).join("")+'</ul>' : '')
        + '<button type="button" class="cm-toggle'+(isGot?" on":"")+'" id="achToggle">'+(isGot?"獲得済み（タップで取り消し）":"獲得済みにする")+'</button>'
        + '<button type="button" class="cm-close" data-close-sheet>閉じる</button>';
      var modal = document.getElementById("catModal");
      modal.querySelector(".cm-close").addEventListener("click", closeSheet);
      document.getElementById("achToggle").addEventListener("click", function(){
        var g = lsGet(ACH_KEY, {}); if(g[id]) delete g[id]; else g[id] = true; lsSet(ACH_KEY, g);
        closeSheet(); draw(); toast(g[id] ? "獲得済みにしました" : "未獲得に戻しました");
      });
      openSheet(modal);
    }
    draw();
  });
}

/* ---------- イベント・ガチャ・ギフトコード（js/data-events.js・js/data-codes.js） ---------- */
function eventStatusOf(ev, now){
  var st = parseJstStr(ev.start), en = parseJstStr(ev.end);
  if(st && st.getTime() > now) return "upcoming";
  if(en && en.getTime() <= now) return "ended";
  return "active";
}
function fmtJstShort(str){
  if(!str) return "未定";
  var p = str.split(" "), d = p[0].split("-");
  return Number(d[0])+"/"+Number(d[1])+"/"+Number(d[2])+(p[1] ? " "+p[1] : "");
}
var eventStatusTab = "active";
function eventListHTML(events, cat){
  var now = Date.now();
  var list = events.filter(function(e){ return e.category === cat && eventStatusOf(e, now) === eventStatusTab; });
  list.sort(function(a,b){
    var ka = eventStatusTab === "upcoming" ? parseJstStr(a.start) : parseJstStr(a.end) || parseJstStr(a.start);
    var kb = eventStatusTab === "upcoming" ? parseJstStr(b.start) : parseJstStr(b.end) || parseJstStr(b.start);
    var d = (ka ? ka.getTime() : 0) - (kb ? kb.getTime() : 0);
    return eventStatusTab === "ended" ? -d : d;
  });
  var seg = '<div class="seg" role="tablist" aria-label="開催状況" style="margin:0 0 4px;">'
    + [["active","開催中"],["upcoming","近日開催"],["ended","終了"]].map(function(t){ return '<button role="tab" aria-selected="'+(eventStatusTab===t[0])+'" data-ev-status="'+t[0]+'">'+t[1]+'</button>'; }).join("")
    + '</div>';
  if(!list.length) return seg + '<p class="badge-note">該当する'+(cat==="gacha"?"ガチャ":"イベント")+'はありません。</p>';
  return seg + '<div class="list-stack">' + list.map(function(e){
    var left = "";
    if(eventStatusTab === "active" && e.end){ var dl = Math.ceil((parseJstStr(e.end).getTime() - now)/86400000); left = '<span class="ev-left'+(dl<=7?" warn":"")+'">あと'+dl+'日</span>'; }
    if(eventStatusTab === "upcoming" && e.start){ var ds = Math.ceil((parseJstStr(e.start).getTime() - now)/86400000); left = '<span class="ev-left">'+ds+'日後に開始</span>'; }
    return '<div class="ev-card2">'
      + (e.img ? '<img class="ev-banner" src="'+imgSrc(e.img)+'" alt="" loading="lazy">' : '')
      + '<div class="ev-body">'
      +   '<div class="ev-top"><span class="ev-cat '+e.category+'">'+(e.category==="gacha"?"ガチャ":"イベント")+'</span>'+left+'</div>'
      +   '<div class="ev-name">'+escHTML(e.name)+'</div>'
      +   '<div class="ev-period">'+fmtJstShort(e.start)+' 〜 '+fmtJstShort(e.end)+(e.exchangeEnd ? '<br>交換期限：'+fmtJstShort(e.exchangeEnd) : '')+'</div>'
      +   (e.detail ? '<div class="ev-detail">'+escHTML(e.detail)+'</div>' : '')
      +   (e.link ? '<a class="ev-link" href="'+escHTML(e.link)+'" target="_blank" rel="noopener">公式のお知らせを見る ›</a>' : '')
      + '</div>'
    + '</div>';
  }).join("") + '</div>';
}
function codesListHTML(){
  var now = Date.now();
  var active = [], ended = [];
  REAL_CODES.slice().reverse().forEach(function(c){
    var exp = parseJstStr(c.expiry);
    var expired = exp && exp.getTime() <= now;
    if(c.active === false || expired) ended.push(c); else active.push(c);
  });
  function row(c, isActive){
    var exp = parseJstStr(c.expiry);
    var dl = exp ? Math.ceil((exp.getTime() - now)/86400000) : null;
    return '<div class="list-row'+(isActive?"":" ended")+'">'
      + '<span class="ico">🎁</span>'
      + '<span class="main"><div class="t1">'+escHTML(c.code)+'</div><div class="t2">'+escHTML(c.reward)+(c.expiry ? ' ・ '+fmtJstShort(c.expiry)+' まで' : ' ・ 期限なし')+'</div></span>'
      + (isActive && dl != null ? '<span class="ev-left'+(dl<=7?" warn":"")+'">あと'+dl+'日</span>' : '')
      + (isActive ? '<button class="copy-btn" data-code="'+escHTML(c.code)+'">'+copyIcon()+'</button>' : '')
    + '</div>';
  }
  return '<div class="tsec-title"><span>有効なコード <b class="tsec-count">'+active.length+'</b></span><span class="tsec-right">新しい順</span></div>'
    + '<div class="list-stack">'+(active.length ? active.map(function(c){ return row(c, true); }).join("") : '<p class="badge-note">現在有効なコードはありません。</p>')+'</div>'
    + '<details class="ended-box"><summary>配布終了したコード（'+ended.length+'件）</summary><div class="list-stack">'+ended.map(function(c){ return row(c, false); }).join("")+'</div></details>';
}
function bindCopyButtons(root){
  root.querySelectorAll(".copy-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var code = btn.getAttribute("data-code");
      try{ if(navigator.clipboard) navigator.clipboard.writeText(code); }catch(e){}
      btn.classList.add("done"); toast('"'+code+'" をコピーしました');
      setTimeout(function(){ btn.classList.remove("done"); }, 1200);
    });
  });
}
function renderCodes(){ infoTab = "codes"; renderInfo(); }
function renderEvents(){ infoTab = "event"; renderInfo(); }
function renderFaq(){ infoTab = "faq"; renderInfo(); }

/* ---------- Q&A（js/data-faq.js：質問・要望・不具合と、その対応状況） ---------- */
var faqCat = "all";
var FAQ_CAT_LABEL = { question:"質問", request:"要望", bug:"不具合" };
var FAQ_STATUS_LABEL = { fixed:"修正済み", progress:"対応中", considering:"検討中", wontfix:"対応見送り" };
function faqListHTML(){
  var list = FAQ_DATA.slice().reverse().filter(function(f){ return faqCat === "all" || f.category === faqCat; });
  return '<div class="seg" role="tablist" style="margin:0 0 4px;">'
    + [["all","すべて"],["question","質問"],["request","要望"],["bug","不具合"]].map(function(t){ return '<button role="tab" aria-selected="'+(faqCat===t[0])+'" data-faq-cat="'+t[0]+'">'+t[1]+'</button>'; }).join("")
    + '</div><div class="accordion">' + list.map(function(f){
      return '<div class="acc-item">'
        + '<button class="acc-q"><span><span class="faq-tag '+f.category+'">'+FAQ_CAT_LABEL[f.category]+'</span>'+(f.status ? '<span class="faq-status '+f.status+'">'+(FAQ_STATUS_LABEL[f.status]||f.status)+'</span>' : '')+'<span class="faq-q">'+escHTML(f.question)+'</span></span>'+chevIcon()+'</button>'
        + '<div class="acc-a"><div class="acc-a-in">'+escHTML(f.answer).replace(/\n/g,"<br>")+'</div></div>'
      + '</div>';
    }).join("") + '</div>';
}

/* ---------- 商店（トレンド商店：js/data-shop.js。シーズンごとに、ファッション・家具・その他に分けて表示し、
   購入済みをチェックできる。終了したシーズンは畳んでおく） ---------- */
var SHOP_KEY = "protoUiDemo_shopChecked";
var shopRevealed = {};
var SHOP_CATS = [
  { category:"fashion", label:"ファッション", subs:[["hat","帽子系"],["top","トップス系"],["bottom","ボトムス系"],["setup","セットアップ系"],["shoes","靴系"],["accessory","装飾系"],["petCostume","ペット衣装系"]] },
  { category:"furniture", label:"家具" },
  { category:"other", label:"その他" }
];
function renderShop(){
  withAsset("shop", ["Trend Shop","トレンド商店"], "シーズンごとのトレンド商店の商品と価格です。買ったものにチェックを付けて管理できます。", function(data){
    var wrap = document.querySelector("#page .wrap:last-child");
    function draw(){
      var checked = lsGet(SHOP_KEY, {});
      var now = Date.now();
      var bySeason = {};
      data.items.forEach(function(it){ (bySeason[it.season] = bySeason[it.season] || []).push(it); });
      var keys = Object.keys(bySeason).sort(function(a,b){ return parseJstStr(data.seasons[b].start) - parseJstStr(data.seasons[a].start); });
      wrap.innerHTML = keys.map(function(k){
        var s = data.seasons[k], items = bySeason[k];
        var ended = parseJstStr(s.end).getTime() <= now;
        var done = items.filter(function(it){ return checked[it.id]; }).length;
        var head = '<div class="shop-season'+(ended?" ended":"")+'"><div class="shop-season-name">'+(ended?"⚠️ ":"📍 ")+escHTML(s.label)+(ended?" は終了しています":" 開催中")+'</div>'
          + '<div class="shop-season-period">'+s.start.split(" ")[0]+' 〜 '+s.end.split(" ")[0]+'</div>'
          + '<div class="pet-progress" style="margin:8px 0 0;"><span>'+done+' / '+items.length+'</span><div class="meter"><i style="width:'+(done/items.length*100)+'%"></i></div></div></div>';
        if(ended && !shopRevealed[k]) return head + '<button class="more-btn" data-reveal="'+k+'" style="margin:10px auto 18px;display:block;">アイテム一覧を表示</button>';
        var body;
        if(s.categorized === false){
          body = '<div class="tile-grid">'+items.map(function(it){ return shopTileHTML(it, checked, s); }).join("")+'</div>';
        } else {
          body = SHOP_CATS.map(function(c){
            var ci = items.filter(function(it){ return it.category === c.category; });
            if(!ci.length) return "";
            var inner = c.subs ? c.subs.map(function(sb){
              var si = ci.filter(function(it){ return it.subcategory === sb[0]; });
              return si.length ? '<div class="shop-sub">'+sb[1]+'</div><div class="tile-grid">'+si.map(function(it){ return shopTileHTML(it, checked, s); }).join("")+'</div>' : "";
            }).join("") : '<div class="tile-grid">'+ci.map(function(it){ return shopTileHTML(it, checked, s); }).join("")+'</div>';
            return '<div class="shop-cat">【'+c.label+'】</div>' + inner;
          }).join("");
        }
        return head + body;
      }).join("");
      wrap.querySelectorAll("[data-reveal]").forEach(function(b){ b.addEventListener("click", function(){ shopRevealed[b.getAttribute("data-reveal")] = true; draw(); }); });
      wrap.querySelectorAll("[data-shop-check]").forEach(function(b){ b.addEventListener("click", function(){
        var c = lsGet(SHOP_KEY, {}); var id = b.getAttribute("data-shop-check");
        if(c[id]) delete c[id]; else c[id] = true; lsSet(SHOP_KEY, c); draw();
      }); });
    }
    draw();
  });
}
function shopTileHTML(it, checked, season){
  var on = !!checked[it.id];
  var cur = it.currency === "フェスコイン" ? (season.fescoinIcon || "fescoin") : "trendcoin";
  return '<div class="titem'+(on?" is-comp":"")+'">'
    + '<div class="img-wrap"><button class="check-btn'+(on?" checked":"")+'" data-shop-check="'+it.id+'" aria-pressed="'+on+'" aria-label="'+escHTML(it.name)+'を購入済みにする">'+checkIcon()+'</button><img src="'+imgSrc(it.img)+'" alt=""></div>'
    + '<div class="item-name">'+escHTML(it.name)+'</div>'
    + '<div class="tile-price">'+curIcon(CUR_IMG[cur] ? cur : "fescoin", 14)+it.price.toLocaleString()+'</div>'
    + (it.limit != null ? '<div class="tile-sub">上限'+it.limit+'個</div>' : '')
  + '</div>';
}

/* ---------- オーダートレンド（商品注文＝オーダーチケットで過去に入荷したトレンドアイテム：
   js/data-order-trend*.js。入手済みにチェックしたものは各シーズンの一番下へ移動する） ---------- */
var OT_KEY = "protoUiDemo_orderTrendOwned";
var otState = { season:"all", category:"all", currency:"all", q:"" };
var OT_CAT_ORDER = { clothing:0, furniture:1, other:2 };
function renderOrderTrend(){
  withAsset("ordertrend", ["Order Trend","オーダートレンド"], "商品注文（オーダーチケット）で過去に入荷したトレンドアイテムの一覧です。入手したものにチェックできます。", function(data){
    var wrap = document.querySelector("#page .wrap:last-child");
    var seasonKeys = Object.keys(data.seasons).sort(function(a,b){ return data.seasons[a].order - data.seasons[b].order; });
    wrap.innerHTML =
      '<div class="subcats" role="tablist" aria-label="シーズン"><button role="tab" data-ot-season="all">すべて</button>'
      + seasonKeys.map(function(k){ return '<button role="tab" data-ot-season="'+k+'">'+escHTML(data.seasons[k].label)+'</button>'; }).join("") + '</div>'
      + '<div class="ot-filters"><div class="seg" role="tablist" aria-label="カテゴリ">'
      +   [["all","すべて"],["clothing","服"],["furniture","家具"],["other","その他"]].map(function(t){ return '<button role="tab" data-ot-cat="'+t[0]+'">'+t[1]+'</button>'; }).join("")
      + '</div><div class="seg" role="tablist" aria-label="必要アイテム">'
      +   [["all","すべて"],["coin",curIcon("coin",16)],["heart_ishi",curIcon("heart_ishi",16)],["negaiboshi",curIcon("negaiboshi",16)]].map(function(t){ return '<button role="tab" data-ot-cur="'+t[0]+'">'+t[1]+'</button>'; }).join("")
      + '</div></div>'
      + '<div class="toolbar"><div class="searchrow"><label class="searchbox">'+searchIcon()+'<input type="search" id="otSearch" placeholder="アイテム名で検索" aria-label="検索" value="'+escHTML(otState.q)+'"></label></div>'
      + '<div class="metarow"><span><b class="num" id="otCount">0</b> 件</span><span id="otOwnedCount"></span></div></div>'
      + '<div id="otContent"></div>';
    function syncTabs(){
      wrap.querySelectorAll("[data-ot-season]").forEach(function(b){ b.setAttribute("aria-selected", b.getAttribute("data-ot-season") === otState.season); });
      wrap.querySelectorAll("[data-ot-cat]").forEach(function(b){ b.setAttribute("aria-selected", b.getAttribute("data-ot-cat") === otState.category); });
      wrap.querySelectorAll("[data-ot-cur]").forEach(function(b){ b.setAttribute("aria-selected", b.getAttribute("data-ot-cur") === otState.currency); });
    }
    function draw(){
      var owned = lsGet(OT_KEY, {});
      var items = data.items.filter(function(it){
        if(it.hidden) return false;
        if(otState.season !== "all" && it.season !== otState.season) return false;
        if(otState.category !== "all" && it.category !== otState.category) return false;
        if(otState.currency !== "all" && it.currency !== otState.currency) return false;
        if(otState.q && (!it.name || it.name.indexOf(otState.q) === -1)) return false;
        return true;
      });
      document.getElementById("otCount").textContent = items.length;
      document.getElementById("otOwnedCount").textContent = "入手済み "+items.filter(function(it){ return owned[it.id]; }).length;
      var content = document.getElementById("otContent");
      if(!items.length){ content.innerHTML = '<p class="badge-note">該当するアイテムがありません</p>'; return; }
      content.innerHTML = seasonKeys.map(function(k){
        var si = items.map(function(it, i){ return { it:it, i:i }; }).filter(function(x){ return x.it.season === k; });
        if(!si.length) return "";
        si.sort(function(a,b){
          var ao = owned[a.it.id] ? 1 : 0, bo = owned[b.it.id] ? 1 : 0;
          if(ao !== bo) return ao - bo;
          if(otState.category === "all"){ var ac = OT_CAT_ORDER[a.it.category], bc = OT_CAT_ORDER[b.it.category]; if(ac !== bc) return (ac==null?99:ac) - (bc==null?99:bc); }
          var r = (a.it.displayOrder != null ? a.it.displayOrder : a.i) - (b.it.displayOrder != null ? b.it.displayOrder : b.i);
          return r || a.i - b.i;
        });
        var s = data.seasons[k];
        return '<div class="ot-season-title">'+escHTML(s.label)+(s.packImg ? '<span class="ot-pack"><img src="'+imgSrc(s.packImg)+'" alt="">一部建材に'+escHTML(s.packName)+'材料パックを使用</span>' : '')+'</div>'
          + '<div class="tile-grid">'+si.map(function(x){ return otTileHTML(x.it, owned); }).join("")+'</div>';
      }).join("");
    }
    syncTabs(); draw();
    wrap.querySelectorAll("[data-ot-season]").forEach(function(b){ b.addEventListener("click", function(){ otState.season = b.getAttribute("data-ot-season"); syncTabs(); draw(); }); });
    wrap.querySelectorAll("[data-ot-cat]").forEach(function(b){ b.addEventListener("click", function(){ otState.category = b.getAttribute("data-ot-cat"); syncTabs(); draw(); }); });
    wrap.querySelectorAll("[data-ot-cur]").forEach(function(b){ b.addEventListener("click", function(){ otState.currency = b.getAttribute("data-ot-cur"); syncTabs(); draw(); }); });
    document.getElementById("otSearch").addEventListener("input", function(e){ otState.q = e.target.value; draw(); });
    document.getElementById("otContent").addEventListener("click", function(e){
      var b = e.target.closest("[data-ot-check]"); if(!b) return;
      var o = lsGet(OT_KEY, {}); var id = b.getAttribute("data-ot-check");
      if(o[id]) delete o[id]; else o[id] = true; lsSet(OT_KEY, o); draw();
    });
  });
}
function otTileHTML(it, owned){
  var on = !!owned[it.id];
  var sub = [];
  if(it.stampsRequired != null) sub.push(curIcon("orderticket",13)+"必要チケット:"+it.stampsRequired);
  if(it.arrivalDays != null) sub.push("入荷まで:"+it.arrivalDays+"日");
  if(it.packCount != null) sub.push(it.packCount === 0 ? "製作パック不要" : "1個分の材料パック:"+it.packCount);
  return '<div class="titem'+(on?" is-comp ot-owned":"")+'">'
    + '<div class="img-wrap"><button class="check-btn'+(on?" checked":"")+'" data-ot-check="'+it.id+'" aria-pressed="'+on+'" aria-label="入手済みにする">'+checkIcon()+'</button>'+(imgSrc(it.img) ? '<img src="'+imgSrc(it.img)+'" alt="">' : '<div class="emoji-fallback">📦</div>')+'</div>'
    + '<div class="item-name'+(it.name?"":" unconfirmed")+'">'+escHTML(it.name || it.note || "？")+'</div>'
    + '<div class="tile-price">'+curIcon(it.currency, 14)+it.price.toLocaleString()+(it.originalPrice != null ? ' <s>'+it.originalPrice.toLocaleString()+'</s>' : '')+(it.discountPercent != null ? ' <span class="ot-off">'+it.discountPercent+'%OFF</span>' : '')+'</div>'
    + (sub.length ? '<div class="tile-sub">'+sub.join("<br>")+'</div>' : '')
  + '</div>';
}

/* ---------- 場所動画（js/data-videos.js：YouTubeの解説動画。カテゴリごと・新しい順） ---------- */
var videoCat = "pink_bubble";
var VIDEO_CATS = [["pink_bubble","ピンクバブル","毎週更新"],["rainbow_day","虹の日","不定期"],["meteor_shower","流星雨","不定期"]];
function renderVideos(){
  var list = VIDEO_DATA.filter(function(v){ return v.category === videoCat; }).sort(function(a,b){ return a.date < b.date ? 1 : -1; });
  var colors = { pink_bubble:["#ffd3e4","#e88bb0"], rainbow_day:["#cfe6ff","#b9a8ef"], meteor_shower:["#2f3b66","#7b6fc4"] };
  document.getElementById("page").innerHTML =
    phBand("Spot Videos", "場所動画", "ピンクバブル・虹の日・流星雨の場所を解説したYouTube動画の一覧です。")
    + '<div class="wrap">'
    +   '<div class="seg" role="tablist" style="margin:14px 0 0;">'+VIDEO_CATS.map(function(c){ return '<button role="tab" aria-selected="'+(videoCat===c[0])+'" data-video-cat="'+c[0]+'">'+c[1]+'</button>'; }).join("")+'</div>'
    +   '<div class="video-grid">' + list.map(function(v){
          var col = colors[v.category];
          var d = v.date.split("-");
          return '<a class="video-card" href="https://www.youtube.com/watch?v='+encodeURIComponent(v.videoId)+'" target="_blank" rel="noopener">'
            + '<div class="video-thumb" style="background:linear-gradient(160deg,'+col[0]+','+col[1]+');">'+playIcon()+'</div>'
            + '<div class="video-title">'+Number(d[0])+'/'+Number(d[1])+'/'+Number(d[2])+'の'+VIDEO_CATS.filter(function(c){ return c[0]===v.category; })[0][1]+'</div>'
            + '<div class="video-sub">'+(v.note ? escHTML(v.note) : 'YouTubeで見る')+'</div>'
          + '</a>';
        }).join("") + '</div>'
    + '</div>';
  document.querySelectorAll("[data-video-cat]").forEach(function(b){ b.addEventListener("click", function(){ videoCat = b.getAttribute("data-video-cat"); renderVideos(); }); });
}

/* ---------- マップ（js/data-map*.js：ワールドマップ上の地名・NPC・お店・バス停・動物・イベントの位置。
   図鑑詳細の「地図で見る」から開いた場合は、その出現場所をハイライトする） ---------- */
var mapLayers = { landmark:true, npc:true, shop:true, bus:false, animal:false, event:true };
var mapFocusLocation = null;
var mapZoomed = false;
function renderMap(){
  withAsset("map", ["World Map","マップ"], "ワールドマップ上の地名・NPC・お店・イベントの位置を確認できます。", function(m){
    var wrap = document.querySelector("#page .wrap:last-child");
    var focus = mapFocusLocation; mapFocusLocation = null;
    var hl = mapHighlight(m, focus);
    var layerDefs = [["landmark","地名"],["npc","NPC"],["shop","お店"],["event","イベント"],["animal","動物"],["bus","バス停"]];
    function pin(x, y, inner, cls, title){ return '<div class="mpin '+cls+'" style="left:'+x+'%;top:'+y+'%;" title="'+escHTML(title||"")+'">'+inner+'</div>'; }
    function draw(){
      var pins = "";
      if(mapLayers.landmark) pins += m.mapLandmarks.map(function(l){ return pin(l.x, l.y, '<span>'+escHTML(l.name)+'</span>', "mlabel", l.name); }).join("")
        + m.mapPois.map(function(p){ return pin(p.x, p.y, '<img src="'+imgSrc("map:"+p.icon)+'" alt=""><span>'+escHTML(p.name)+'</span>', "micon", p.name); }).join("");
      if(mapLayers.npc) pins += m.mapNpcs.map(function(n){ return pin(n.x, n.y, imgSrc("map:npc/"+n.key) ? '<img src="'+imgSrc("map:npc/"+n.key)+'" alt="">' : '🧑', "mface", n.name); }).join("");
      if(mapLayers.shop) pins += m.mapShops.map(function(s){ return pin(s.x, s.y, '<img src="'+imgSrc("map:shops/"+s.key)+'" alt="">', "mface", s.name); }).join("");
      if(mapLayers.event) pins += m.mapEvents.map(function(e){ return pin(e.x, e.y, '<img src="'+imgSrc("map:events/"+e.key)+'" alt="">', "mface mevent"+(hl.eventKey===e.key?" hl":""), e.name); }).join("");
      if(mapLayers.animal) pins += m.mapAnimals.map(function(a){ return pin(a.x, a.y, '<img src="'+imgSrc("map:animals/"+a.key)+'" alt="">', "mface", a.name); }).join("");
      if(mapLayers.bus) pins += m.mapBusStops.map(function(b){ return pin(b.x, b.y, '<img src="'+imgSrc("map:bus-stop")+'" alt="">', "mface mbus", "バス停"); }).join("");
      if(hl.point) pins += pin(hl.point.x, hl.point.y, '', "mfocus", focus);
      wrap.innerHTML =
        (focus ? '<div class="map-focus">📍「'+escHTML(focus)+'」'+(hl.found ? 'の場所を表示しています' : 'はマップ上の位置が未登録です')+'</div>' : '')
        + '<div class="fchips map-layers">'+layerDefs.map(function(l){ return '<button class="fchip" data-layer="'+l[0]+'" aria-pressed="'+mapLayers[l[0]]+'">'+l[1]+'</button>'; }).join("")
        +   '<button class="fchip" id="mapZoom" aria-pressed="'+mapZoomed+'">'+(mapZoomed?"縮小":"拡大")+'</button></div>'
        + '<div class="map-scroll" id="mapScroll"><div class="map-canvas'+(mapZoomed?" zoomed":"")+'">'
        +   '<img class="map-img" src="'+imgSrc("map:map")+'" alt="ワールドマップ">'
        +   (hl.polys.length ? '<svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">'+hl.polys.map(function(ring){ return '<polygon points="'+ring.map(function(p){ return p[0]+","+p[1]; }).join(" ")+'"/>'; }).join("")+'</svg>' : '')
        +   pins
        + '</div></div>'
        + '<p class="badge-note">ピンにカーソルを合わせる（長押しする）と名前を確認できます。</p>';
      wrap.querySelectorAll("[data-layer]").forEach(function(b){ b.addEventListener("click", function(){ var k = b.getAttribute("data-layer"); mapLayers[k] = !mapLayers[k]; draw(); }); });
      document.getElementById("mapZoom").addEventListener("click", function(){ mapZoomed = !mapZoomed; draw(); });
      if(mapZoomed && hl.center){
        var sc = document.getElementById("mapScroll");
        requestAnimationFrame(function(){ sc.scrollLeft = sc.scrollWidth * hl.center.x/100 - sc.clientWidth/2; sc.scrollTop = sc.scrollHeight * hl.center.y/100 - sc.clientHeight/2; });
      }
    }
    if(focus && hl.found) mapZoomed = true;
    draw();
  });
}
function mapHighlight(m, loc){
  var r = { found:false, point:null, polys:[], eventKey:null, center:null };
  if(!loc) return r;
  function areaByKey(list, key){ return list.filter(function(a){ return a.key === key; })[0]; }
  function addArea(a){ if(!a) return; a.polygons.forEach(function(ring){ r.polys.push(ring); }); r.center = r.center || a.centroid; r.found = true; }
  if(m.mapLocationEventLinks[loc]){
    r.eventKey = m.mapLocationEventLinks[loc];
    var ev = m.mapEvents.filter(function(e){ return e.key === r.eventKey; })[0];
    if(ev){ r.center = { x:ev.x, y:ev.y }; r.found = true; mapLayers.event = true; }
    return r;
  }
  if(m.mapGenericBigAreaLocations[loc]){ addArea(areaByKey(m.mapAreasBig, m.mapGenericBigAreaLocations[loc])); return r; }
  if(m.mapMultiAreaLocations[loc]){ m.mapMultiAreaLocations[loc].forEach(function(k){ addArea(areaByKey(m.mapAreasSmall, k)); }); return r; }
  var p = m.mapLocationLinks[loc];
  if(p){
    r.point = p; r.center = p; r.found = true;
    var near = m.mapAreasSmall.filter(function(a){ return Math.abs(a.centroid.x - p.x) < 0.01 && Math.abs(a.centroid.y - p.y) < 0.01; })[0];
    if(near) addArea(near);
  }
  return r;
}
