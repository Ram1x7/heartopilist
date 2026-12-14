/**
 * hatopi-data.js
 * 新しい画面（新UI）が使うデータを、本サイトの js/data-*.js から組み立てる窓口。
 *
 * 試作では、データを写して埋めこんでいた（assets/*.js・ページの中の FAQ_DATA など）。
 * 本サイトでは js/data-*.js を今のページと同じように読みこみ、このファイルで新UIの形にそろえる。
 * そのため、データを直すときは今までどおり js/data-*.js だけを直せばよい（新UIの側を直す必要はない）。
 *
 * そろえかた（試作の形と同じになることを new-ui/tests/data-source-check.js で確かめている）
 *   ・○○I18n（訳）は、画面の言語の切りかえで別に使うので、ここでは外す
 *   ・画像の場所は "./images/..." の先頭の "./" を外す
 *   ・料理の image は img にそろえる。素材の画像は場所の文字列の並びにする
 *   ・図鑑は図鑑番号（bookIndex）の順に並べる
 *   ・ペットのエサの名前は日本語（name.jp）にする。画像は、図鑑に同じ名前の品目があればその画像を使う
 *
 * 使いかた（本サイトのページ）：js/data-*.js を読みこんだあとにこのファイルを読みこむと、
 * window.HATOPI_DATA に組み立てたデータが入る。新UIはそれがあればそちらを使う。
 */
(function (root) {
  "use strict";

  function g(name) {
    // js/data-*.js は const で宣言しているので window には載らない。同じページの中の名前として読む
    try { return (0, eval)("typeof " + name + " !== 'undefined' ? " + name + " : undefined"); } catch (e) { return undefined; }
  }
  function normPath(p) { return typeof p === "string" ? p.replace(/^\.\//, "") : p; }
  // ○○I18n を外し、画像の場所をそろえる（中身を書きかえないよう、写しを作る）
  function clean(v) {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === "object") {
      var o = {};
      Object.keys(v).forEach(function (k) {
        if (/I18n$/.test(k)) return;
        o[k] = clean(v[k]);
      });
      return o;
    }
    return typeof v === "string" && v.indexOf("./images/") === 0 ? normPath(v) : v;
  }
  function byBook(a, b) {
    var x = a.bookIndex != null ? a.bookIndex : 99999, y = b.bookIndex != null ? b.bookIndex : 99999;
    return x - y;
  }
  function catalogList(list, opts) {
    var out = (list || []).map(function (x) {
      var o = clean(x);
      delete o.type;
      if (o.image !== undefined && o.img === undefined) { o.img = o.image; }
      delete o.image;
      if (Array.isArray(o.materials_image)) {
        o.materials_image = o.materials_image.map(function (m) { return m && m.image ? normPath(m.image) : null; });
      }
      return o;
    });
    if (!(opts && opts.keepOrder)) out = out.map(function (o, i) { return { o: o, i: i }; })
      .sort(function (a, b) { return byBook(a.o, b.o) || a.i - b.i; }).map(function (x) { return x.o; });
    return out;
  }

  // 今の map.html にある、ゲーム内の画像があるものの一覧（無いものは絵文字で出す）
  var MAP_IMAGES = {
    "npc/azure": "images/map/npc/azure.png",
    "npc/mrs-joan": "images/map/npc/mrs-joan.png",
    "npc/vernie": "images/map/npc/vernie.png",
    "npc/patty": "images/map/npc/patty.png",
    "npc/blanc": "images/map/npc/blanc.png",
    "npc/will": "images/map/npc/will.png",
    "npc/atara": "images/map/npc/atara.png",
    "npc/massimo": "images/map/npc/massimo.png",
    "npc/naniwa": "images/map/npc/naniwa.png",
    "npc/eric": "images/map/npc/eric.png",
    "npc/bob": "images/map/npc/bob.png",
    "npc/annie": "images/map/npc/annie.png",
    "npc/collector": "images/map/npc/collector.png",
    "npc/bailey-j": "images/map/npc/bailey-j.png",
    "npc/andrew": "images/map/npc/andrew.png",
    "npc/dorothee": "images/map/npc/dorothee.png",
    "npc/ka-ching": "images/map/npc/ka-ching.png",
    "npc/albart": "images/map/npc/albart.png",
    "npc/doris": "images/map/npc/doris.webp",
    "npc/vanya": "images/map/npc/vanya.png",
    "npc/bill": "images/map/npc/bill.webp",
    "npc/shonen": "images/map/npc/shonen.png",
    "shops/clothes-store": "images/map/shops/clothes-store.png",
    "shops/furniture-store": "images/map/shops/furniture-store.png",
    "shops/pets-store": "images/map/shops/pets-store.png",
    "shops/books-store": "images/map/shops/books-store.png",
    "animals/panda": "images/map/animals/panda.webp",
    "animals/sea-otter": "images/map/animals/sea-otter.webp",
    "animals/llama": "images/map/animals/llama.webp",
    "animals/fox": "images/map/animals/fox.webp",
    "animals/silka-deer": "images/map/animals/silka-deer.webp",
    "animals/capybara": "images/map/animals/capybara.webp",
    "animals/ferret": "images/map/animals/ferret.webp",
    "animals/bunny": "images/map/animals/bunny.webp",
    "events/sea-fishing": "images/map/events/sea-fishing.webp",
    "events/bait-the-insects": "images/map/events/bait-the-insects.webp",
    "events/nest-of-hundreds": "images/map/events/nest-of-hundreds.png",
    "events/bubble-machine-challenge": "images/map/events/bubble-machine-challenge.webp",
    "events/yellow-duck-jump-puzzle": "images/map/events/yellow-duck-jump-puzzle.webp",
    "events/hot-air-balloon": "images/map/events/hot-air-balloon.png"
  };

  // ページを開いたときに読めばよいデータ（読みこみを軽くするため。移行10）と、そのために要る js/data-*.js の名前
  // （どのファイルかは new-ui/build/make_site.py の LAZY と同じ）
  var LAZY_NEEDS = {
    pets: ["catFoods", "dogFoods"],
    achievements: ["achievementsData"],
    shop: ["shopData", "shopSeasons"],
    ordertrend: ["orderTrendData", "orderTrendSeasons"],
    map: ["mapImage", "mapAreasSmall", "mapAreasBig"]
  };
  // そのデータに要るものが、もう読みこまれているか
  function ready(name) {
    return (LAZY_NEEDS[name] || []).every(function (v) { return g(v) !== undefined; });
  }
  // あとから js/data-*.js を読みこんだときに、そのデータだけ組み立てなおして d に入れる
  function refresh(d, name) {
    var n = build();
    (name === "map" ? ["map", "mapLinkLocations", "mapImages"] : [name]).forEach(function (k) { if (n[k] !== undefined) d[k] = n[k]; });
    return d[name];
  }

  function build() {
    var d = {};
    // ── 図鑑 ──
    d.catalog = {
      fish: catalogList(g("fishData")),
      bug: catalogList(g("bugData")),
      bird: catalogList(g("birdData")),
      sand: catalogList(g("sandData")),
      snow: catalogList(g("snowData")),
      shell: catalogList(g("shellData")),
      kabotya: catalogList(g("kabotyaData")),
      food: catalogList(g("foodsData")),
      crop: catalogList(g("cropData")),
      flower: catalogList(g("flowerData"))
    };
    // ── 図鑑の検索用の文字（今のサイトの検索と同じく、全部の言語の名前・場所でも引けるように） ──
    // 今のサイト：生き物などは 名前・場所（どちらも全部の言語）、料理は 名前・材料 で検索できる。
    // 画面に出すデータ（catalog）からは ○○I18n を外すので、検索に使う文字だけ別に持つ（id → 小文字にした文字）
    var searchText = {};
    [["fishData"], ["bugData"], ["birdData"], ["sandData"], ["snowData"], ["shellData"], ["kabotyaData"], ["foodsData"], ["cropData"], ["flowerData"]].forEach(function (v) {
      (g(v[0]) || []).forEach(function (x) {
        if (!x || x.id == null) return;
        var parts = [x.name, x.location];
        [x.nameI18n, x.locationI18n].forEach(function (o) { if (o && typeof o === "object") Object.keys(o).forEach(function (k) { parts.push(o[k]); }); });
        if (Array.isArray(x.materials)) parts = parts.concat(x.materials);
        searchText[x.id] = parts.filter(function (t) { return typeof t === "string" && t; }).join("\n").toLowerCase();
      });
    });
    d.searchText = searchText;
    // ── ペットのエサ（名前は日本語。図鑑に同じ名前の品目があれば、その切り抜き画像を使う） ──
    var PET_NAME_ALIAS = { "シーフードリゾート": "シーフードリゾット", "タフ・ガーナード": "タブ・ガーナード", "イチゴジャム": "いちごジャム" };
    var byName = {};
    Object.keys(d.catalog).forEach(function (k) { d.catalog[k].forEach(function (it) { if (it.img && !byName[it.name]) byName[it.name] = it.img; }); });
    function pets(list) {
      return (list || []).map(function (x) {
        var name = x.name && typeof x.name === "object" ? (x.name.jp || x.name.ja || "") : x.name;
        var linked = byName[PET_NAME_ALIAS[name] || name];
        return { id: x.id, name: name, img: linked || normPath(x.img) };
      });
    }
    // そのページを開いたときに読むデータ（LAZY）は、読みこまれていれば組み立てる（無ければ入れない。ready() を見る）
    if (ready("pets")) d.pets = { cats: pets(g("catFoods")), dogs: pets(g("dogFoods")) };
    // ── 実績・イベント・商店・オーダートレンド・マップ ──
    if (ready("achievements")) d.achievements = clean(g("achievementsData") || []);
    d.events = clean(g("eventData") || []);
    if (ready("shop")) d.shop = { items: clean(g("shopData") || []), seasons: clean(g("shopSeasons") || {}) };
    if (ready("ordertrend")) d.ordertrend = { items: clean(g("orderTrendData") || []), seasons: clean(g("orderTrendSeasons") || {}) };
    var map = {};
    ["mapImage", "mapLandmarks", "mapPois", "mapNpcs", "mapShops", "mapBusStops", "mapAnimals", "mapEvents",
      "mapLocationLinks", "mapMultiAreaLocations", "mapGenericBigAreaLocations", "mapLocationEventLinks",
      "mapEventQuestNamePrefixes", "mapAreasSmall", "mapAreasBig"].forEach(function (k) { var v = g(k); if (v !== undefined) map[k] = clean(v); });
    d.map = map;
    // マップへのリンクを付けられる場所（場所の名前 → 1）
    var links = {};
    [map.mapLocationLinks, map.mapMultiAreaLocations, map.mapGenericBigAreaLocations, map.mapLocationEventLinks].forEach(function (o) {
      Object.keys(o || {}).forEach(function (k) { if (o[k] && (!Array.isArray(o[k]) || o[k].length)) links[k] = 1; });
    });
    d.mapLinkLocations = links;
    // マップの画像（"npc/キー" などの名前 → 画像の場所）。人・お店・動物・イベントは今の map.html の
    // NPC_IMAGES・SHOP_IMAGES・ANIMAL_IMAGES・EVENT_IMAGES と同じ。そのほかは js/data-map*.js から
    var mi = {};
    Object.keys(MAP_IMAGES).forEach(function (k) { mi[k] = MAP_IMAGES[k]; });
    mi["bus-stop"] = "images/map/bus-stop.webp";
    if (map.mapImage) mi.map = normPath(map.mapImage);
    (map.mapPois || []).forEach(function (x) { if (x.icon) mi[x.icon] = normPath(x.icon); });
    d.mapImages = mi;
    // ── 情報・ホーム ──
    d.faq = clean(g("faqData") || []);
    d.updates = clean(g("updatesData") || []);
    d.videos = clean(g("videoData") || []);
    d.dailyQuests = clean(g("dailyQuests") || []);
    d.dailyUpdates = clean(g("dailyUpdates") || []);
    d.weeklyShops = clean(g("weeklyShops") || []);
    d.puzzles = clean(g("puzzleData") || []);
    d.realEvents = (g("eventData") || []).map(function (e) {
      return { id: e.id, category: e.category, name: e.name, start: e.start, end: e.end, exchangeEnd: e.exchangeEnd };
    });
    d.codes = clean(g("codesData") || []);
    d.weather = g("weatherData") || {};
    var spots = g("dailySpots") || {};
    d.dailySpots = {};
    Object.keys(spots).forEach(function (k) { d.dailySpots[k] = { BASE_DATE: spots[k].BASE_DATE, LOCATIONS: spots[k].LOCATIONS }; });
    return d;
  }

  // ── データの訳（js/data-*.js の ○○I18n を、言語ごとの表にする） ──
  // 新UIは TD(種類, id, 日本語) でこの表を引く（日本語のときは使わない）。
  //   "{データの名前}.{項目}" → { id: 訳 }、"ja.{項目}" → { 日本語: 訳 }
  // 同じ日本語に別の訳があるときは、あとのデータが勝つ（下の並び＝ js/data-*.js のファイル名の順）
  var DATA_VARS = ["achievementsData", "birdData", "bugData", "catFoods", "codesData", "cropData", "dailySpots", "dailyQuests",
    "dailyUpdates", "dogFoods", "eventData", "faqData", "fishData", "flowerData", "colorRarity", "foodsData", "kabotyaData",
    "mapAreasSmall", "mapAreasBig", "mapLocationLinks", "mapMultiAreaLocations", "mapGenericBigAreaLocations",
    "mapLocationEventLinks", "mapEventQuestNamePrefixes", "mapImage", "mapLandmarks", "mapPois", "mapNpcs", "mapShops",
    "mapBusStops", "mapAnimals", "mapEvents", "MATERIALS", "orderTrendSeasons", "orderTrendData", "sandData", "shellData",
    "puzzleData", "shopData", "shopSeasons", "snowData", "updatesData", "videoData", "weatherData", "weeklyShops"];
  // ペットのエサだけは名前が { jp, en, zh_cn, zh_tw, ko, th } の形
  var PET_LANG = { en: "en", "zh-CN": "zh_cn", "zh-TW": "zh_tw", ko: "ko", th: "th" };
  function buildI18n(lang) {
    var out = {};
    function put(kind, key, val) {
      if (val == null || val === "" || key == null) return;
      (out[kind] = out[kind] || {})[String(key)] = val;
    }
    function walk(varName, node) {
      if (Array.isArray(node)) { node.forEach(function (x) { walk(varName, x); }); return; }
      if (!node || typeof node !== "object") return;
      var id = node.id != null ? node.id : node.code != null ? node.code : node.key;
      Object.keys(node).forEach(function (k) {
        var v = node[k];
        if (/I18n$/.test(k) && v && typeof v === "object") {
          var base = k.slice(0, -4), ja = node[base];
          if (id != null) put(varName + "." + base, id, v[lang]);
          if (typeof ja === "string") put("ja." + base, ja, v[lang]);
        } else if (k === "name" && v && typeof v === "object" && "jp" in v) {
          put(varName + ".name", id, v[PET_LANG[lang]]);
        } else if (v && typeof v === "object") {
          walk(varName, v);
        }
      });
    }
    DATA_VARS.forEach(function (n) { var v = g(n); if (v && typeof v === "object") walk(n, v); });
    return out;
  }

  var api = { build: build, buildI18n: buildI18n, clean: clean, normPath: normPath, DATA_VARS: DATA_VARS,
    LAZY_NEEDS: LAZY_NEEDS, ready: ready, refresh: refresh };
  root.HatopiData = api;
  // ページに js/data-*.js が読みこまれていれば、すぐに組み立てておく
  if (root.document && g("fishData") !== undefined) root.HATOPI_DATA = build();
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : this);
