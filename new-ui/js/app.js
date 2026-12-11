/* はとぴ図鑑 新しい画面の動き（new-ui/build/make_site.py が new-ui/prototype.html から作る。直接は直さない） */
/* 本体：選んだ言語の翻訳ファイルを読みこんでから動かす（下の小さなスクリプトが呼ぶ） */
window.__hatopiMain = function(){
/* データの出どころ：本サイトでは js/data-*.js を読みこみ、new-ui/js/hatopi-data.js で組み立てたものを使う（HD）。
   無いとき（試作）は、このページに写してあるデータを使う */
var HD = window.HATOPI_DATA || null;
window.HATOPI_ASSET = window.HATOPI_ASSET || {};
var S = window.HatopiStore; // 記録の読み書きの窓口（本サイト js/hatopi-store.js と同じ）
/* ---------- 言語（本サイト js/i18n.js と同じ6言語・同じ保存名 "lang"・同じ決め方） ----------
   T(キー, 日本語, 置きかえ) … 画面の文言。日本語のときは書いてある日本語をそのまま出す。ほかの言語は翻訳ファイルから引き、無ければ日本語
   TD(種類, id, 日本語) … データの名前など（本サイトの data の ○○I18n と同じ中身）
   本サイトへ移すときは、T は window.i18n.t(キー, 置きかえ, 日本語) に、翻訳は locales/<言語>.json に入る */
// i18n:skip-start（言語名は翻訳しない）
var LANGS = [["ja","🇯🇵 JA","日本語"],["en","🇺🇸 EN","English"],["zh-CN","🇨🇳 简","简体中文"],["zh-TW","🇹🇼 繁","繁體中文"],["ko","🇰🇷 KR","한국어"],["th","🇹🇭 TH","ไทย"]];
var LANG_CODES = LANGS.map(function(x){ return x[0]; });
function detectLang(){
  var saved = S.prefs.lang();
  if(saved && LANG_CODES.indexOf(saved) !== -1) return saved;
  var nav = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || "ja"];
  for(var i = 0; i < nav.length; i++){
    var l = String(nav[i] || "").toLowerCase();
    var exact = LANG_CODES.filter(function(c){ return c.toLowerCase() === l; })[0]; if(exact) return exact;
    var pre = LANG_CODES.filter(function(c){ return c.toLowerCase().indexOf(l.slice(0, 2)) === 0; })[0]; if(pre) return pre;
  }
  return "ja";
}
var LANG = detectLang();
// i18n:skip-end
// 翻訳は起動のときに読みこみ済み（window.HATOPI_ASSET["i18n-<言語>"]）
var I18N = (function(){ var a = window.HATOPI_ASSET && window.HATOPI_ASSET["i18n-" + LANG]; return (a && a.data && a.data.t) ? a.data : { t:{}, d:{} }; })();
function T(key, ja, vars){
  // 訳が空のときも、そのまま使う（英語の「個」「あと」など、その言語では何も出さない部分があるため。本サイト js/i18n.js の t() と同じ）
  var v = (LANG && LANG !== "ja" && I18N) ? I18N.t[key] : null;
  var t = (v != null) ? v : ja;
  if(vars) Object.keys(vars).forEach(function(k){ t = String(t).split("{" + k + "}").join(vars[k]); });
  return t;
}
// 言語ごとの翻訳ファイル（assets/i18n-<言語>.js）を読みこむ。日本語は読みこまない
function loadLang(l, cb){
  if(l === "ja"){ I18N = { t:{}, d:{} }; cb(); return; }
  needAsset("i18n-" + l, function(data){ I18N = (data && data.t) ? data : { t:{}, d:{} }; cb(); });
}
// 最初からページにある文字（ヘッダー・フッター・シートの見出しなど）は data-t で訳す
function applyStaticText(){
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-t]").forEach(function(el){
    if(!el.hasAttribute("data-ja")) el.setAttribute("data-ja", el.textContent);
    el.textContent = T(el.getAttribute("data-t"), el.getAttribute("data-ja"));
  });
  document.querySelectorAll("[data-t-aria]").forEach(function(el){
    if(!el.hasAttribute("data-ja-aria")) el.setAttribute("data-ja-aria", el.getAttribute("aria-label"));
    el.setAttribute("aria-label", T(el.getAttribute("data-t-aria"), el.getAttribute("data-ja-aria")));
  });
}
// 言語を変えたら、保存してページを読みこみ直す（はじめに決まる見出しなども含めて、すべて切りかえるため）
function setLang(l){
  if(LANG_CODES.indexOf(l) === -1) l = "ja";
  S.prefs.setLang(l);
  location.reload();
}
// 図鑑の名前・場所（本サイトの data の nameI18n / locationI18n。訳が無いものは日本語のまま）
function NM(o){ return o ? TD("ja.name", o.name, o.name) : ""; }
function LOC(l){ return l ? TD("ja.location", l, l) : ""; }
// 検索：日本語の名前でも、表示中の言語の名前でも見つかるようにする
function nameHit(o, q){ if(!q) return true; q = String(q).toLowerCase(); return String(o.name || "").toLowerCase().indexOf(q) !== -1 || String(NM(o)).toLowerCase().indexOf(q) !== -1; }
// 天気名（本サイト js/weather-master.js の i18nKey と同じキー＝locales の weather_*）
var WEATHER_KEY = {"晴れ":"weather_sunny","雨":"weather_rain","くもり":"weather_cloudy","小雨":"weather_light_rain","大雨":"weather_heavy_rain","豪雨":"weather_storm","天気雨":"weather_sun_shower","月雨":"weather_moon_rain","虹":"weather_rainbow","月虹":"weather_moon_rainbow","流星雨":"weather_meteor","流星雨1":"weather_meteor","流星雨2":"weather_meteor","流星雨3":"weather_meteor","オーロラ":"weather_aurora","オーロラ1":"weather_aurora","オーロラ2":"weather_aurora","オーロラ3":"weather_aurora","弱い雪":"weather_light_snow","大雪":"weather_heavy_snow","豪雪":"weather_blizzard","猛暑":"weather_heatwave","花吹雪":"weather_sakura_blizzard","雪":"weather_snow"};
// 天気の名前。データの無い日（天気が分からないとき）は「不明」（今のサイトと同じ）
function W(n){ if(!n) return T("weather_unknown", "不明"); return WEATHER_KEY[n] ? T(WEATHER_KEY[n], n) : n; }
// 魚影の大きさ（図鑑のカードの左下）
function SHADOW(v){ return v === "小" ? T("nu_shadow_s", "小") : v === "中" ? T("nu_shadow_m", "中") : v === "大" ? T("nu_shadow_l", "大") : v === "金" ? T("nu_shadow_gold", "金") : v === "青" ? T("nu_shadow_blue", "青") : v; }
// 日本語そのものをキーにして訳す（今日やること・定時クエストなど、日本語の名前を処理にも使っているデータの表示用）
function TJ(ja){ return ja ? T("ja:" + ja, ja) : ja; }
// 蛍石・オークの木の場所（「6番地」など）
function SPOT(l){ var m = /^(\d+)番地$/.exec(l || ""); return m ? T("nu_spot_n", "{n}番地", {n: m[1]}) : TJ(l); }
// 曜日（0=日曜）
function WD(n){ return [T("nu_wd0","日"),T("nu_wd1","月"),T("nu_wd2","火"),T("nu_wd3","水"),T("nu_wd4","木"),T("nu_wd5","金"),T("nu_wd6","土")][n]; }
function TD(kind, id, ja){
  if(LANG === "ja") return ja;
  var m = I18N.d[kind], v = m && m[id];
  return (v != null && v !== "") ? v : ja;
}
"use strict";

/* サイトの新アイコン（オークの精霊・ハート石モチーフ）。apple-touch-icon.png(180x180)をdata URI化して埋め込み、
   ブランドバッジ・ページ見出し帯の装飾・ホームのヒーロー装飾すべてで共通利用する */
var BRAND_ICON = "images/new-ui/brand-icon/9067f39dc9.png";

var EMOJI = {"小":"🐟","中":"🐠","青":"🐡","金":"🐉","大":"🐋"};
var GENRE_IMG = {
  "fish": "images/new-ui/genre-img/fish.png",
  "bug": "images/new-ui/genre-img/bug.png",
  "bird": "images/new-ui/genre-img/bird.png",
  "food": "images/new-ui/genre-img/food.png",
  "crop": "images/new-ui/genre-img/crop.png",
  "flower": "images/new-ui/genre-img/flower.png",
  "sand": "images/new-ui/genre-img/sand.png",
  "kabotya": "images/new-ui/genre-img/kabotya.png",
  "snow": "images/new-ui/genre-img/snow.png",
  "shell": "images/new-ui/genre-img/shell.png"
};
var TODAY_IMG = {
  "sunny": "images/new-ui/today-img/sunny.png",
  "kumori": "images/new-ui/today-img/kumori.png",
  "kosame": "images/new-ui/today-img/kosame.png",
  "rainy": "images/new-ui/today-img/rainy.png",
  "rainbow": "images/new-ui/today-img/rainbow.png",
  "hotaruishi": "images/new-ui/css/wi-hotaruishi.png",
  "oku": "images/new-ui/css/wi-oku.png"
};
/* ---------- 実データ（本サイトの js/data-*.js と images/ から生成した assets/*.js を読み込む） ----------
   図鑑（魚・虫・野鳥・砂像・雪像・貝殻・かぼちゃ・料理・作物・花）は assets/catalog.js をページ読み込み時に、
   ペット・実績・イベント・商店・オーダートレンドは該当ページを開いた時に assets/<名前>.js を読み込む */
var HATOPI_ASSET = window.HATOPI_ASSET || (window.HATOPI_ASSET = {});
var IMG = {};
function mergeAssetImages(name){ var a = HATOPI_ASSET[name]; if(a && a.img) Object.keys(a.img).forEach(function(k){ IMG[k] = a.img[k]; }); }
mergeAssetImages("catalog");
function imgSrc(k){
  if(!k) return "";
  if(IMG[k]) return IMG[k];
  if(!HD) return "";
  // 本サイト：マップの画像は名前から場所を引く（無いものは絵文字で出す）
  if(k.indexOf("map:") === 0) return (HD.mapImages || {})[k.slice(4)] || "";
  // 新しい切り抜きがあれば images/cutout/ のものを使う（new-ui/js/hatopi-cutouts.js の表）。無ければ元の画像
  var cut = window.HATOPI_CUTOUTS && window.HATOPI_CUTOUTS[k.replace(/\.[^.\/]+$/, "")];
  return cut || k;
}
function needAsset(name, cb){
  if(HD && HD[name] && !/^i18n-/.test(name)){ cb(HD[name]); return; }
  if(HATOPI_ASSET[name]){ mergeAssetImages(name); cb(HATOPI_ASSET[name].data); return; }
  var sc = document.createElement("script");
  sc.src = "assets/" + name + ".js";
  sc.onload = function(){ mergeAssetImages(name); cb(HATOPI_ASSET[name].data); };
  sc.onerror = function(){ cb(null); };
  document.head.appendChild(sc);
}
function loadingHTML(){ return ('<p class="badge-note" style="text-align:center;padding:40px 0;">'+T("nu_d1c13ac5cc",'読み込み中…')+'</p>'); }
var CUR_IMG = {"azuki":"images/new-ui/cur-img/azuki.webp","beginner":"images/new-ui/cur-img/beginner.webp","beteran":"images/new-ui/cur-img/beteran.webp","chef_salad":"images/new-ui/cur-img/chef_salad.webp","coffee_mame":"images/new-ui/cur-img/coffee_mame.webp","coin":"images/new-ui/cur-img/coin.webp","eiyouzai":"images/new-ui/cur-img/eiyouzai.webp","fescoin":"images/new-ui/cur-img/fescoin.webp","heart_ishi":"images/new-ui/cur-img/heart_ishi.webp","hiryo":"images/new-ui/cur-img/hiryo.webp","ine_seed":"images/new-ui/cur-img/ine_seed.webp","kaifuku":"images/new-ui/cur-img/kaifuku.webp","kawaii_panda":"images/new-ui/cur-img/kawaii_panda.webp","kosame":"images/new-ui/cur-img/kosame.webp","kumori":"images/new-ui/cur-img/kumori.webp","kuro_panda":"images/new-ui/cur-img/kuro_panda.webp","master":"images/new-ui/cur-img/master.webp","mermaid_shippo":"images/new-ui/cur-img/mermaid_shippo.webp","milk":"images/new-ui/cur-img/milk.webp","muku_hotaruishi":"images/new-ui/cur-img/muku_hotaruishi.webp","negaiboshi":"images/new-ui/cur-img/negaiboshi.webp","niji_hanabi":"images/new-ui/cur-img/niji_hanabi.webp","niku":"images/new-ui/cur-img/niku.webp","ooame":"images/new-ui/cur-img/ooame.webp","orderticket":"images/new-ui/cur-img/orderticket.webp","r_hiryo":"images/new-ui/cur-img/r_hiryo.webp","rainbow":"images/new-ui/cur-img/rainbow.webp","rainbow_hanataba":"images/new-ui/cur-img/rainbow_hanataba.webp","rainbow_powder":"images/new-ui/cur-img/rainbow_powder.webp","rainy":"images/new-ui/cur-img/rainy.webp","ringo":"images/new-ui/cur-img/ringo.webp","rookie":"images/new-ui/cur-img/rookie.webp","ryoshitsu_hiryo":"images/new-ui/cur-img/ryoshitsu_hiryo.webp","ryoshitsu_mokuzai":"images/new-ui/cur-img/ryoshitsu_mokuzai.webp","seed_kabotya":"images/new-ui/cur-img/seed_kabotya.webp","seed_wheat":"images/new-ui/cur-img/seed_wheat.webp","senshokuzai":"images/new-ui/cur-img/senshokuzai.webp","shuribako":"images/new-ui/cur-img/shuribako.webp","starrain":"images/new-ui/cur-img/starrain.webp","sunny":"images/new-ui/cur-img/sunny.webp","surprise_gacha":"images/new-ui/cur-img/surprise_gacha.webp","teiboku_eda":"images/new-ui/cur-img/teiboku_eda.webp","tenjikaipass":"images/new-ui/cur-img/tenjikaipass.webp","tenkiame":"images/new-ui/cur-img/tenkiame.webp","trendcoin":"images/new-ui/cur-img/trendcoin.webp","tsuki_houseki":"images/new-ui/cur-img/tsuki_houseki.webp","tsukiame":"images/new-ui/cur-img/tsukiame.webp","tsukiniji":"images/new-ui/cur-img/tsukiniji.webp","tsurutsuru_oak":"images/new-ui/cur-img/tsurutsuru_oak.webp","waribiki_30":"images/new-ui/cur-img/waribiki_30.webp","waribiki_5":"images/new-ui/cur-img/waribiki_5.webp","yoru_sunny":"images/new-ui/cur-img/yoru_sunny.webp","yuuyafes_coin":"images/new-ui/cur-img/yuuyafes_coin.webp"};
// 実サイト js/currency-icons.js の injectCurrencyIcons と同じ置換順（テキストはエスケープ済みで渡す）
function curInline(name){ return CUR_IMG[name] ? '<img class="currency-icon" src="'+CUR_IMG[name]+'" alt="">' : ""; }
// str の at の位置の直前が、words のどれでもないか（正規表現の後読み (?<!…) の代わり。
// 後読みは iOS 16.3 以前の Safari で読めず、このファイル全体が動かなくなるため使わない）
function notAfter(str, at, words){
  for(var i = 0; i < words.length; i++){ if(str.slice(Math.max(0, at - words[i].length), at) === words[i]) return false; }
  return true;
}
function injectCurrencyIcons(text, overrides){
  if(!text) return text;
  overrides = overrides || {};
  var c = curInline;
  return text
    .replace(/展示会パス/g, c("tenjikaipass")+T("nu_d9c51fa567","展示会パス"))
    .replace(/フェスコイン/g, c("fescoin")+T("nu_c8f5633849","フェスコイン"))
    .replace(/マーメイドの魚寄せ装置/g, c("mermaid_shippo")+T("nu_aa35851299","マーメイドの魚寄せ装置"))
    .replace(/コイン/g, function(m, at, str){ return notAfter(str, at, ["トレンド", "フェス"]) ? c("coin")+T("nu_d5f49e9e07","コイン") : m; })
    .replace(/願い星/g, c("negaiboshi")+T("nu_131856c2e3","願い星"))
    .replace(/シェフ特製サラダ/g, c("chef_salad")+T("nu_0cc94e8118","シェフ特製サラダ"))
    .replace(/コーヒー豆/g, c("coffee_mame")+T("nu_1a0c20ecae","コーヒー豆"))
    .replace(/ハート石/g, c("heart_ishi")+T("nu_9d90763784","ハート石"))
    .replace(/稲の種/g, c("ine_seed")+T("nu_e70a7ef467","稲の種"))
    .replace(/小麦の種/g, c("seed_wheat")+T("nu_c77515ec1b","小麦の種"))
    .replace(/かぼちゃの種/g, c("seed_kabotya")+T("nu_3bcb7a19af","かぼちゃの種"))
    .replace(/良質肥料/g, c(overrides.ryoshitsu_hiryo || "ryoshitsu_hiryo")+T("nu_4e5de28a4c","良質肥料"))
    .replace(/牛乳/g, c("milk")+T("nu_fdfa9bd12b","牛乳"))
    .replace(/可愛いパンダのシャボン玉液/g, c("kawaii_panda")+T("nu_3ebf238911","可愛いパンダのシャボン玉液"))
    .replace(/黒顔パンダのシャボン玉液/g, c("kuro_panda")+T("nu_23bb00cd3d","黒顔パンダのシャボン玉液"))
    .replace(/無垢な蛍石/g, c("muku_hotaruishi")+T("nu_e9cafd2817","無垢な蛍石"))
    .replace(/虹の花火ツリー/g, c("niji_hanabi")+T("nu_da8681aafb","虹の花火ツリー"))
    .replace(/レインボー育成パウダー/g, c("rainbow_powder")+T("nu_a3dbad037b","レインボー育成パウダー"))
    .replace(/良質木材/g, c("ryoshitsu_mokuzai")+T("nu_e1450c1048","良質木材"))
    .replace(/染色剤/g, c("senshokuzai")+T("nu_699e3457c2","染色剤"))
    .replace(/修理箱/g, c("shuribako")+T("nu_c03297a77c","修理箱"))
    .replace(/低木の枝/g, c("teiboku_eda")+T("nu_c1e51f2029","低木の枝"))
    .replace(/月の水晶/g, c("tsuki_houseki")+T("nu_0b4fe360c4","月の水晶"))
    .replace(/ツルツルオーク/g, c("tsurutsuru_oak")+T("nu_19bade580b","ツルツルオーク"))
    .replace(/あずき/g, c("azuki")+T("nu_03f06247d9","あずき"))
    .replace(/肥料/g, function(m, at, str){ return notAfter(str, at, ["良質"]) ? c("hiryo")+T("nu_611e2116b1","肥料") : m; })
    .replace(/肉/g, c("niku")+T("nu_a2cacd210d","肉"))
    .replace(/りんご/g, c("ringo")+T("nu_baa0430926","りんご"))
    .replace(/栄養剤/g, c("eiyouzai")+T("nu_6ebcdd1289","栄養剤"))
    .replace(/レインボー花束/g, c("rainbow_hanataba")+T("nu_c9c27f2417","レインボー花束"))
    .replace(/サプライズガチャ/g, c("surprise_gacha")+T("nu_076513ffba","サプライズガチャ"));
}
function codeReward(text){ return injectCurrencyIcons(escHTML(TD("ja.reward", text, text)), { ryoshitsu_hiryo:"r_hiryo" }); }
function giftIcon(size){ return evKindIcon("code", size || 20); }
function curIcon(name, size){ var s = size || 15; return '<img class="cur-ico" src="'+(CUR_IMG[name]||CUR_IMG.coin)+'" alt="" style="width:'+s+'px;height:'+s+'px;">'; }
var CATALOG = (HD && HD.catalog) || (HATOPI_ASSET.catalog && HATOPI_ASSET.catalog.data) || {};
/* フェスが終わったら、そのフェスの図鑑項目（フェスコインで見分ける）を自動で「終了」にする。
   終了日時は js/data-events.js のフェスの end と同じ。かぼちゃの彫刻は雪像・貝殻と同じ常設なので、終了にしない。
   cats にカテゴリ名を入れると、そのカテゴリ全件をフェス限定として扱う（今は使っていない） */
var FES_PERIODS = [
  { coin:"yuuyafes_coin", name:"幽夜の集い", end:"2026-11-21 05:59", cats:[], ids:["bird_108"] } // トリュフワタリガラス（クエスト入手でフェスコインの値段が無い）
];
(function(){
  var now = Date.now();
  FES_PERIODS.forEach(function(f){
    var ev = (HD && HD.realEvents || []).filter(function(e){ return e.name === "フェス「" + f.name + "」"; })[0];
    if(ev && ev.end) f.end = ev.end;
    var over = parseJstStr(f.end).getTime() <= now;
    Object.keys(CATALOG).forEach(function(k){
      var whole = f.cats.indexOf(k) !== -1;
      (CATALOG[k] || []).forEach(function(it){
        if(!(whole || it.fesCoinIcon === f.coin || it.eventName === f.name || (f.ids || []).indexOf(it.id) !== -1)) return;
        if(whole){ it.fes = true; if(!it.eventName) it.eventName = f.name; }
        if(over) it.ended = true;
      });
    });
  });
})();
var CATALOG_META = {
  fish:{ noun:T("nu_987f469a22","魚"), genre:"fish", search:T("nu_d86cfb490f","魚の名前で検索") },
  bug:{ noun:T("nu_edf0459c56","虫"), genre:"bug", search:T("nu_ec6f6a233d","虫の名前で検索") },
  bird:{ noun:T("nu_84f14b65fa","野鳥"), genre:"bird", search:T("nu_2428ce2d4a","野鳥の名前で検索") },
  sand:{ noun:T("nu_f2404ba65c","砂像"), genre:"sand", search:T("nu_bb1bcdc75c","砂像の名前で検索") },
  snow:{ noun:T("nu_7f387b216f","雪像"), genre:"snow", search:T("nu_911415eee7","雪像の名前で検索") },
  shell:{ noun:T("nu_99eb896865","貝殻"), genre:"shell", search:T("nu_2f8b3a0b66","貝殻の名前で検索") },
  kabotya:{ noun:T("nu_12438be7b0","かぼちゃ"), genre:"kabotya", search:T("nu_7290e8689f","かぼちゃの名前で検索") },
  food:{ noun:T("nu_5ed6460a06","料理"), genre:"food", search:T("nu_d1b64403c3","料理名で検索") },
  crop:{ noun:T("nu_c9235fd481","作物"), genre:"crop", search:T("nu_06fd882d4a","作物名で検索") },
  flower:{ noun:T("nu_cbe35f52e7","花"), genre:"flower", search:T("nu_0a21d71ccb","花の名前で検索") }
};
var CATALOG_ORDER = ["fish","bug","bird","sand","snow","shell","kabotya","food","crop","flower"];

function catalogThumbHTML(catKey, item){
  var src = imgSrc(item.img);
  if(src) return '<img src="'+src+'" alt="" style="width:94%;height:94%;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25));">';
  return item.shadow ? (EMOJI[item.shadow]||"❔") : gicon(CATALOG_META[catKey].genre, 30);
}
// 本サイトのformatWeather()/formatTime()と同じ表記：全天気・全時間、時間帯は連続をまとめて「18〜12」のように表示
function fmtDexWeather(arr){ return arr.length === 3 ? T("nu_6d9c181d22","全天気") : arr.map(W).join(T("nu_sep_dot", "・")); }
function fmtDexTime(arr){
  var order = ["0-6","6-12","12-18","18-0"];
  if(arr.length === 4) return T("nu_3cfe174eed","全時間");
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
// 出現時間帯を選んだサーバーの時間で（本サイト js/main.js の formatTimeForServer() と同じ。Asia は fmtDexTime と同じ）
function fmtDexTimeSrv(arr){
  if(arr.length === 4) return T("nu_3cfe174eed","全時間");
  var delta = serverOffset() - 9;
  if(delta === 0) return fmtDexTime(arr);
  var zoneHours = { "0-6":[0,6], "6-12":[6,12], "12-18":[12,18], "18-0":[18,24] };
  var covered = []; for(var i = 0; i < 24; i++) covered.push(false);
  arr.forEach(function(z){ var r = zoneHours[z]; if(!r) return; for(var h = r[0]; h < r[1]; h++) covered[((h + delta) % 24 + 24) % 24] = true; });
  if(covered.every(function(v){ return !v; })) return "";
  var ranges = [], start = null;
  for(var h2 = 0; h2 < 24; h2++){
    if(covered[h2] && start === null) start = h2;
    if(!covered[h2] && start !== null){ ranges.push([start, h2]); start = null; }
  }
  if(start !== null) ranges.push([start, 24]);
  if(ranges.length > 1 && ranges[0][0] === 0 && ranges[ranges.length-1][1] === 24){ var first = ranges.shift(); ranges[ranges.length-1][1] = 24 + first[1]; }
  return ranges.map(function(r){ return (r[0] % 24)+"〜"+(r[1] % 24); }).join("/");
}
// 料理・園芸の時間表記（本サイト foods.html / garden.html の formatTime() と同じ）
function fmtMinutes(min){
  if(!min) return T("nu_4e20186bf6","即時");
  if(min < 60) return T("nu_fmt_m", "{m}分", {m:min});
  var h = Math.floor(min/60), m = min % 60;
  return m === 0 ? T("nu_fmt_h", "{h}時間", {h:h}) : T("nu_fmt_hm", "{h}時間 {m}分", {h:h, m:m});
}
function coinText(v){ return curIcon("coin")+v.toLocaleString(); }
function limitedLabel(item){
  if(!item.season && !item.fes) return "";
  return (item.fes ? T("nu_5fcca32dde","フェス限定") : T("nu_6f3f475ce7","シーズン限定")) + (item.ended ? T("nu_33672aa308","（終了）") : T("nu_1f183fe9d1","（開催中）"));
}
function catalogDetailRows(catKey, item){
  if(catKey === "crop" || catKey === "flower"){
    var r = [[T("nu_473ab4e50e","レベル"), "Lv."+item.level],[T("nu_d5b7dd2e0e","成長時間"), fmtMinutes(item.growTime)],[T("nu_17cddbe8b4","種の値段"), coinText(item.seedPrice)]];
    if(catKey === "crop" && item.weedCount != null) r.push([T("nu_ebb31a2c37","草抜き"), T("nu_67c84c3e8b","最大")+item.weedCount+T("nu_e206e275fc","回")]);
    if((item.isEvent || item.fes || item.season) && item.eventName) r.push([item.fes ? T("nu_13f12fcdbd","フェス") : T("nu_e172d42374","シーズン"), item.eventName+(item.ended ? T("nu_8ad7ad968b","（終了）") : T("nu_1f183fe9d1","（開催中）"))]);
    return r;
  }
  if(catKey === "food"){
    var fr = [[T("nu_65fc499bb8","材料費"), item.cost != null ? coinText(item.cost) : T("nu_8620198293","未確認")],[T("nu_98fc07bbe7","調理時間"), item.time != null ? fmtMinutes(item.time) : T("nu_549884da78","未確認")]];
    if(item.level != null) fr.push([T("nu_c3bb28fbc0","レベル"), "Lv."+item.level]);
    if(limitedLabel(item)) fr.push([T("nu_271102cfbf","期間限定"), limitedLabel(item)]);
    if(item.authTarget && item.auth !== false) fr.push([T("nu_20dda24ccd","認証に必要な数"), curIcon("master",16)+item.authTarget.toLocaleString()]);
    return fr;
  }
  var rows = [[T("nu_loc", "場所"), escHTML(LOC(item.location || "")) + (hasMapLink(item.location) ? ' <a class="cm-maplink" href="#map">'+mapIcon("pin",11)+T("nu_view_map", "地図で見る")+'</a>' : '')]];
  if(catKey !== "kabotya"){
    rows.push([T("nu_26c9825af1","天気"), fmtDexWeather(item.weather)]);
    rows.push([T("nu_75e2e17545","時間"), fmtDexTimeSrv(item.time)]);
  }
  if(item.designShape) rows.push([T("nu_8207ee2424","デザイン"), item.designShape]);
  if(item.craftAnswer) rows.push([T("nu_e793bcb10f","回答"), item.craftAnswer]);
  if(item.star5) rows.push([T("nu_680174c55e","★5条件"), item.star5]);
  if(limitedLabel(item)) rows.push([T("nu_4674fd334f","期間限定"), limitedLabel(item)]);
  if(item.authCount && item.auth !== false) rows.push([T("nu_20dda24ccd","認証に必要な数"), curIcon("master",16)+item.authCount.toLocaleString()]);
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
  var head = ('<tr><th>'+T("nu_7604f46a93",'レア度')+'</th><th>'+T("nu_853c049a04",'売価')+'</th>') + ((isFood || isGarden) ? ('<th>'+T("nu_32eeca4bff",'利益')+'</th>') : '') + (fes ? ('<th>'+T("nu_c8f5633849",'フェスコイン')+'</th>') : '') + (isFood ? ('<th>'+T("nu_c55cd7fbcf",'回復量')+'</th>') : '') + '</tr>';
  var rows = prices.map(function(p, i){
    if(p == null && (isFood || isGarden)) return "";
    var cells = '<td>★'+(i+1)+'</td><td'+(p==null?' class="na">-':'>'+coinText(p))+'</td>';
    if(isFood || isGarden){
      if(cost == null || p == null) cells += ('<td class="na">'+T("nu_ef93d471d3",'未確認')+'</td>');
      else { var pr = p - cost; cells += '<td class="'+(pr>=0?"plus":"minus")+'">'+(pr>=0?"+":"-")+Math.abs(pr).toLocaleString()+'</td>'; }
    }
    if(fes) cells += '<td>'+(fes[i]!=null ? curIcon(CUR_IMG[fesIcon] ? fesIcon : "fescoin")+fes[i].toLocaleString() : "-")+'</td>';
    if(isFood) cells += '<td>'+(item.restore && Number.isFinite(item.restore[i]) ? curIcon("kaifuku")+item.restore[i] : T("nu_784cab71a2","未確認"))+'</td>';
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
    return ('<div class="cm-sec">'+T("nu_96055b0eea",'素材')+'</div><div class="cm-mats">')+mats+'</div>'
      + (hint ? '<p class="cm-hint">'+T("nu_mat_hint", "（）内の数値は素材の購入価格の目安です（種から育てる場合は種の価格）")+'</p>' : '');
  }
  if(catKey === "flower" && item.colors && item.colors.length){
    return ('<div class="cm-sec">'+T("nu_e7592b51ab",'交配で作れる色')+'</div><div class="cm-colors">')+item.colors.map(function(c){ return '<span>'+c+'</span>'; }).join("")+'</div>'
      + ('<p class="cm-hint">'+T("nu_ab17db9e0d",'毎朝6時に交配が行われます。同じ色を2株並べると上のレア度の種ができます。')+'</p>');
  }
  return "";
}
function catalogTileImgHTML(catKey, item){
  var src = imgSrc(item.img);
  if(src) return '<img src="'+src+'" alt="">';
  var fallback = item.shadow ? (EMOJI[item.shadow]||"❔") : gicon(CATALOG_META[catKey].genre, 28);
  return '<div class="emoji-fallback">'+fallback+'</div>';
}
/* ---------- 園芸タイマー（本サイト garden.html の「収穫通知」と同じ仕様：作物ごとに通常モード／草抜きモード。
   試作では端末内のタイマーとして動き、データは本サイトと同じ gardenNotifTimers に同じ形
   （{作物名_モード: {end, start, total, mode}}）で保存する。本サイトへ移すときは registerNotification／
   cancelNotification（FCM・通知サーバーへの登録）をこの setGardenTimer／cancelGardenTimer につなぐ） ---------- */
var GARDEN_TIMER_KEY = S.KEYS.gardenNotifTimers;
function gardenTimers(){ var t = lsGet(GARDEN_TIMER_KEY, {}); return (t && typeof t === "object") ? t : {}; }
function gardenActive(item, mode){ var t = gardenTimers()[item.name + "_" + mode]; return t && t.end > Date.now() ? t : null; }
function gardenCurrent(item){ return gardenActive(item, "normal") || gardenActive(item, "weed"); }
function gardenNotifAllowed(item){ return !((item.isEvent || item.season || item.fes) && item.ended); }
function fmtGrowTime(min){ if(min < 60) return T("nu_fmt_m", "{m}分", {m:min}); var h = Math.floor(min / 60), m = min % 60; return m ? T("nu_fmt_hm", "{h}時間 {m}分", {h:h, m:m}) : T("nu_fmt_h", "{h}時間", {h:h}); }
function fmtClock(sec){ var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return (h > 0 ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0"); }
function fmtClockTime(ts){ var d = new Date(ts); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
function trophyIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1"/><path d="M12 13v3M9 20h6M10 16h4l1 4H9z"/></svg>'; }
function bellIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>'; }
function sproutIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20v-8"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 12c0-3 2-5 6-5 0 3-2 5-6 5z"/></svg>'; }
function checkMiniIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'; }
function gardenTimerHTML(item){
  var t = gardenCurrent(item);
  if(!t) return "";
  var markers = "";
  if(t.mode === "weed"){
    var third = t.total / 3;
    [third, third * 2, t.total - 90000].forEach(function(v){ markers += '<span class="weed-marker" style="left:'+(v / t.total * 100)+'%"></span>'; });
  }
  return '<div class="g-timer" data-gt-text="'+escHTML(item.name)+'"></div><div class="g-track"><i data-gt-bar="'+escHTML(item.name)+'" style="width:0%"></i>'+markers+'</div>';
}
function setGardenTimer(item, mode){
  if(!SERVER_FEATURES){ saveGardenTimer(item, mode); return; }
  // 本サイト：garden.html と同じく、先に通知用のトークンを用意してから登録する
  startGardenNotifications();
  var token = null; try{ token = localStorage.getItem(S.KEYS.fcmToken); }catch(e){}
  (token ? Promise.resolve(token) : getFCMToken()).then(function(tk){
    if(!tk){
      // ここで初めて通知の許可の案内を出す（初めて開いたときから出しっぱなしにはしない）
      try{ localStorage.setItem(S.KEYS.gardenNotifEngaged, "1"); }catch(e){}
      refreshNotifBanner();
      toast(T("garden_toast_allow_first", "先に通知を許可してください"));
      return;
    }
    var now = Date.now();
    saveGardenTimer(item, mode, now);
    // 通知サーバーへはうしろで送る。失敗したらタイマーを取り消す
    postJSON(REGISTER_URL, { fcmToken: tk, cropName: item.name, mode: mode, notifyTimes: gardenNotifyTimes(item, mode, now) })
      .then(function(res){ if(!res.ok) throw new Error("HTTP " + res.status); })
      .catch(function(e){
        console.error(e);
        var timers = gardenTimers(); delete timers[item.name + "_" + mode]; lsSet(GARDEN_TIMER_KEY, timers);
        toast(T("garden_toast_notif_set_failed", "通知のセットに失敗しました"));
        refreshGardenViews(item);
      });
  });
}
function saveGardenTimer(item, mode, now){
  now = now || Date.now();
  var growMs = item.growTime * 60 * 1000;
  var timers = gardenTimers();
  timers[item.name + "_" + mode] = { end: now + growMs, start: now, total: growMs, mode: mode };
  lsSet(GARDEN_TIMER_KEY, timers);
  toast(T("nu_8f2f345a06","通知をセットしました（") + fmtGrowTime(item.growTime) + T("nu_12998be525","後）"));
  refreshGardenViews(item);
}
function cancelGardenTimer(item, mode){
  var timers = gardenTimers();
  delete timers[item.name + "_" + mode];
  lsSet(GARDEN_TIMER_KEY, timers);
  toast(T("nu_7418fcbe8a","通知をキャンセルしました"));
  refreshGardenViews(item);
  if(!SERVER_FEATURES) return;
  var token = null; try{ token = localStorage.getItem(S.KEYS.fcmToken); }catch(e){}
  if(token) postJSON(CANCEL_URL, { fcmToken: token, cropName: item.name }).catch(function(e){ console.error(e); });
}
function cleanExpiredGardenTimers(){
  var timers = gardenTimers(), now = Date.now(), changed = false;
  Object.keys(timers).forEach(function(k){ if(!timers[k] || timers[k].end <= now){ delete timers[k]; changed = true; } });
  if(changed) lsSet(GARDEN_TIMER_KEY, timers);
  return changed;
}
var gardenDetailItem = null;
function gardenNotifSectionHTML(item){
  if(!gardenNotifAllowed(item)) return "";
  var n = gardenActive(item, "normal"), w = gardenActive(item, "weed"), cur = n || w;
  return '<div class="cm-sec">'+bellIcon().replace('<svg ', '<svg style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;" ')+(T("nu_6b85380ff1",'収穫通知')+'</div>')
    + (cur ? '<div class="cm-timer">'+gardenTimerHTML(item)+'</div>' : '')
    + notifBannerHTML()
    + '<div class="notif-btns">'
    +   '<button type="button" class="notif-btn'+(n?" set":"")+'" data-gn="'+(n?"cancel":"register")+'" data-mode="normal">'+(n ? checkMiniIcon()+T("nu_gn_normal_on", "通常：通知中") : bellIcon()+T("nu_f789804d67",'通常モード'))+'</button>'
    +   '<button type="button" class="notif-btn'+(w?" set":"")+'" data-gn="'+(w?"cancel":"register")+'" data-mode="weed">'+(w ? checkMiniIcon()+T("nu_gn_weed_on", "草抜き：通知中") : sproutIcon()+T("nu_ff64d670a6",'草抜きモード'))+'</button>'
    + '</div>'
    + ('<p class="cm-hint">'+T("nu_a21669b59a",'通常：収穫タイムにバックグラウンド通知')+'<br>'+T("nu_3cce78294c",'草抜き：草抜きタイミング3回＋収穫時に通知')+'<br>'+T("nu_65e1c9c12b",'通知は、ホーム画面に追加し、通知を許可した状態でのみ届きます。最大1分ほどずれることがあります。')+'</p>');
}
function bindGardenNotif(box, item){
  var allow = box.querySelector("[data-notif-allow]");
  if(allow) allow.addEventListener("click", requestNotifPermission);
  box.querySelectorAll("[data-gn]").forEach(function(b){
    b.addEventListener("click", function(){
      if(b.getAttribute("data-gn") === "register") setGardenTimer(item, b.getAttribute("data-mode"));
      else cancelGardenTimer(item, b.getAttribute("data-mode"));
    });
  });
}
/* 通知のセット・キャンセル後に、開いている詳細・一覧のカード・ホームのタイマー欄を描き直す */
function refreshGardenViews(item){
  var sec = document.getElementById("cmGardenNotif");
  if(sec && gardenDetailItem && gardenDetailItem.id === item.id){ sec.innerHTML = gardenNotifSectionHTML(item); bindGardenNotif(sec, item); }
  document.querySelectorAll('.titem [data-id="'+item.id+'"].hit').forEach(function(hit){
    var card = hit.closest(".titem"); if(!card) return;
    var t = document.createElement("div"); t.innerHTML = catalogCardHTML("crop", item);
    var n = t.firstChild; n.classList.add("in"); card.replaceWith(n);
    var grid = n.parentNode; if(grid) bindCatalogCard(n);
  });
  var home = document.getElementById("homeGarden"); if(home) home.outerHTML = homeGardenHTML();
  updateGardenTimers();
}
function updateGardenTimers(){
  var els = document.querySelectorAll("[data-gt-text]");
  if(!els.length) return;
  var timers = gardenTimers(), now = Date.now(), expired = false;
  els.forEach(function(el){
    var name = el.getAttribute("data-gt-text");
    var tn = timers[name + "_normal"], tw = timers[name + "_weed"];
    var t = (tn && tn.end > now) ? tn : (tw && tw.end > now) ? tw : null;
    var bar = document.querySelector('[data-gt-bar="'+CSS.escape(name)+'"]');
    if(!t){ expired = true; return; }
    var ms = t.end - now;
    el.textContent = "⏱ " + fmtClock(Math.ceil(ms / 1000)) + T("nu_1c13b7c67e","（") + fmtClockTime(t.end) + T("nu_6dcf7bf98e","完了）") + (t.mode === "weed" ? T("nu_6358e3c554","・草抜き") : "");
    document.querySelectorAll('[data-gt-bar="'+CSS.escape(name)+'"]').forEach(function(b){ b.style.width = Math.max(0, Math.min(100, (t.total - ms) / t.total * 100)) + "%"; });
  });
  if(expired && cleanExpiredGardenTimers()){
    (CATALOG.crop || []).forEach(function(it){ if(document.querySelector('[data-gt-text="'+CSS.escape(it.name)+'"]') && !gardenCurrent(it)) refreshGardenViews(it); });
  }
}
setInterval(updateGardenTimers, 1000);
cleanExpiredGardenTimers();
/* ホーム：タイマーをセットしている作物があるときだけ「園芸タイマー」を出す（タップで作物の詳細を開く） */
function homeGardenHTML(){
  var items = (CATALOG.crop || []).filter(function(it){ return gardenCurrent(it); });
  if(!items.length) return '<div id="homeGarden"></div>';
  items.sort(function(a, b){ return gardenCurrent(a).end - gardenCurrent(b).end; });
  return ('<div id="homeGarden"><div class="sectitle"><h2>'+T("nu_974a21a018",'園芸タイマー')+'</h2><a class="now-more" href="#garden">'+T("nu_b42a6d4761",'作物を見る →')+'</a></div><div class="g-home">')
    + items.map(function(it){
        var t = gardenCurrent(it);
        return '<button type="button" class="g-home-row" data-g-open="'+it.id+'"><img src="'+imgSrc(it.img)+'" alt=""><span class="main"><div class="t1">'+escHTML(NM(it))+'<small>'+(t.mode === "weed" ? T("nu_ff64d670a6","草抜きモード") : T("nu_f789804d67","通常モード"))+'</small></div>'+gardenTimerHTML(it)+'</span></button>';
      }).join("") + '</div></div>';
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-g-open]");
  if(b) openCatalogDetail("crop", b.getAttribute("data-g-open"));
});
function catalogCardHTML(catKey, item){
  var rec = records[item.id] || {};
  var shadowBadge = item.shadow ? '<div class="shadow-badge'+(item.shadow==="金"?" shadow-gold":"")+(item.shadow==="青"?" shadow-blue":"")+'">'+SHADOW(item.shadow)+'</div>' : "";
  return '<div class="titem'+(rec.comp?" is-comp":"")+(rec.auth?" is-auth":"")+(item.ended?" is-ended":"")+'">'
    + '<button class="hit" data-cat="'+catKey+'" data-id="'+item.id+'" aria-label="'+escHTML(NM(item))+((T("nu_15b697f42e",'の詳細を見る')+'">')+'</button>')
    + '<div class="img-wrap">'
    +   (item.level!=null ? '<div class="level-badge">Lv.'+item.level+'</div>' : '')
    +   shadowBadge
    +   '<button class="check-btn'+(rec.comp?" checked":"")+'" data-id="'+item.id+'" data-kind="comp" aria-pressed="'+(!!rec.comp)+'" aria-label="'+escHTML(NM(item))+(T("nu_e64c72480d",'をコンプ済みにする')+'">')+starIcon(rec.comp)+'</button>'
    +   (item.auth !== false ? '<button class="auth-btn'+(rec.auth?" checked":"")+'" data-id="'+item.id+'" data-kind="auth" aria-pressed="'+(!!rec.auth)+'" aria-label="'+escHTML(NM(item))+(T("nu_9f4b50e306",'を認証マスターにする')+'">')+medalIcon(rec.auth)+'</button>' : '')
    +   (catKey === "crop" && gardenNotifAllowed(item) && gardenCurrent(item) ? ('<div class="notif-badge" aria-label="'+T("nu_0b5d9e4e46",'通知中')+'">')+bellIcon()+'</div>' : '')
    +   catalogTileImgHTML(catKey,item)
    + '</div>'
    + '<div class="item-name">'+escHTML(NM(item))+'</div>'
    + ((catKey === "crop" || catKey === "flower") && item.growTime ? '<div class="grow-time">'+fmtGrowTime(item.growTime)+'</div>' : '')
    + (catKey === "crop" && gardenNotifAllowed(item) ? gardenTimerHTML(item) : '')
  + '</div>';
}
function openCatalogDetail(catKey, id){
  var item = CATALOG[catKey].filter(function(x){ return x.id === id; })[0];
  if(!item) return;
  var modal = document.getElementById("catModal");
  var imgBox = (catKey === "crop" || catKey === "flower") && item.seedImg
    ? '<div class="cm-img cm-img2"><figure><img src="'+imgSrc(item.seedImg)+('" alt=""><figcaption>'+T("nu_da3a8188da",'種')+'</figcaption></figure><figure>')+catalogTileImgHTML(catKey,item)+'<figcaption>'+(catKey==="flower"?T("nu_6730c29dcf","花"):T("nu_48845bb10e","作物"))+'</figcaption></figure></div>'
    : '<div class="cm-img">'+catalogTileImgHTML(catKey,item)+'</div>';
  document.getElementById("catModalBox").innerHTML =
    '<h3 class="cm-name">'+escHTML(NM(item))+'</h3>'
    + imgBox
    + '<div class="cm-info">' + catalogDetailRows(catKey,item).map(function(r){
        return '<div class="cm-row"><span class="cm-label">'+r[0]+'</span><span class="cm-value">'+r[1]+'</span></div>';
      }).join("") + '</div>'
    + priceTableHTML(catKey, item)
    + catalogExtraHTML(catKey, item)
    + (catKey === "crop" ? '<div id="cmGardenNotif">'+gardenNotifSectionHTML(item)+'</div>' : '')
    + ('<button type="button" class="cm-close" data-close-sheet>'+T("nu_27014d458d",'閉じる')+'</button>');
  gardenDetailItem = catKey === "crop" ? item : null;
  if(catKey === "crop"){ bindGardenNotif(document.getElementById("cmGardenNotif"), item); startGardenNotifications(); }
  updateGardenTimers();
  modal.querySelector(".cm-close").addEventListener("click", closeSheet);
  var mapLink = modal.querySelector(".cm-maplink");
  if(mapLink) mapLink.addEventListener("click", function(e){ e.preventDefault(); openMapEmbed(item.location); });
  openSheet(modal);
}
document.getElementById("catModal").addEventListener("click", function(e){ if(e.target.id === "catModal") closeSheet(); });
function bindCatalogCard(card){
  card.querySelectorAll(".hit").forEach(function(btn){
    btn.addEventListener("click", function(){ openCatalogDetail(btn.getAttribute("data-cat"), btn.getAttribute("data-id")); });
  });
  card.querySelectorAll(".check-btn, .auth-btn").forEach(function(btn){
    btn.addEventListener("click", function(e){ e.stopPropagation(); toggleRecord(btn.getAttribute("data-id"), btn.getAttribute("data-kind")); });
  });
}
function bindCatalogGrid(grid){
  setTimeout(updateGardenTimers, 0);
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
// 出現の判定に使う天気の分類。天気が分からないとき（データの無い日）は「不明」のままにして、
// 天気が決まっている生き物を「今出る」にしない（今のサイト js/main.js と同じ）
function weatherCatForCheck(weatherName){ return weatherName ? (WEATHER_DEX_CATEGORY[weatherName] || "晴れ") : "不明"; }
function nowAppearingAll(weatherName, zone, catFilter){
  var cat = weatherCatForCheck(weatherName);
  var keys = catFilter ? [catFilter] : NOW_CATEGORIES;
  var results = [];
  keys.forEach(function(k){
    (CATALOG[k] || []).forEach(function(item){
      if(catalogIsNow(k, item, cat, zone)) results.push({ catKey:k, item:item });
    });
  });
  return results;
}
/* ---------- 実データ：Q&A（js/data-faq.js）・アップデート履歴（js/data-updates.js）・場所動画（js/data-videos.js） ---------- */
var FAQ_DATA = (HD && HD.faq) || [];
var UPDATES_DATA = (HD && HD.updates) || [];
var VIDEO_DATA = (HD && HD.videos) || [];

function heartIcon(){ return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.4-9.5-9C.8 7.3 2.6 4 6 4c2 0 3.5 1.1 4.5 2.6C11.5 5.1 13 4 15 4c3.4 0 5.2 3.3 3.5 7-2.5 4.6-9.5 9-9.5 9z"/></svg>'; }
function checkIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>'; }
function copyIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>'; }
function playIcon(){ return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
function pinIcon2(){ return '<svg viewBox="0 0 24 24" fill="currentColor" style="width:13px;height:13px;"><circle cx="12" cy="12" r="5"/></svg>'; }
function chevIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'; }
function arrowIcon(dir){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="'+(dir==="up"?"M6 15l6-6 6 6":"M6 9l6 6 6-6")+'"/></svg>'; }

var records = {};
/* 図鑑の記録（★5＝comp・認証＝auth）は、本サイトと同じ保存場所から読む（どれも図鑑の id がキー。古い名前のキーは読むときに id へ移す）。
   画面の中では records[図鑑のid] = { comp, auth } の形で持つ */
var RECORD_ITEM = {};
Object.keys(CATALOG).forEach(function(cat){ (CATALOG[cat] || []).forEach(function(it){ RECORD_ITEM[it.id] = { cat: cat, item: it }; }); });
function loadRecords(){
  records = {};
  Object.keys(RECORD_ITEM).forEach(function(id){ var x = RECORD_ITEM[id], r = S.getRecord(x.cat, x.item); if(r.comp || r.auth) records[id] = r; });
}
// 本サイト index.html と同じく、昔の名前キーの記録を id キーへ移してから読む
S.migrateCreatureNameKeys(S.recordPlace ? [].concat.apply([], ["fish","bug","bird","sand","snow","shell","kabotya"].map(function(k){ return CATALOG[k] || []; })) : []);
// 料理・園芸も、本サイト foods.html・garden.html と同じく id キーへ移す（園芸の認証が authData に混ざっていた分も同じく分ける）
S.migrateFoodNameKeys(CATALOG.food || []);
S.migrateGardenKeys(CATALOG.crop || [], CATALOG.flower || []);
loadRecords();
function saveRecord(id){ var x = RECORD_ITEM[id]; if(x) S.setRecord(x.cat, x.item, { comp: !!(records[id] && records[id].comp), auth: !!(records[id] && records[id].auth) }); }

/* 下タブバー：6項目（ぷちぷら図鑑の方針どおり）。はとぴ図鑑は実ページ数が14と多いため、
   頻度の高い5つ＋「もっと」で残りを拾う構成にした */
/* ホームと「もっと」は固定。中の4枠はユーザーが好きなページに入れ替えられる（localStorageに保存） */
var NAV_POOL = [
  {hash:"now", label:T("nu_6ea145b72e","いま"), icon:navIcon("clock")},
  {hash:"zukan", label:T("nu_798e65cd34","図鑑"), icon:navIcon("book")},
  {hash:"pet", label:T("nu_09315b3d4c","ペット"), icon:navIcon("paw")},
  {hash:"info", label:T("nu_750dbf6797","情報"), icon:navIcon("info")},
  {hash:"achievements", label:T("nu_d1bb9d597c","実績"), icon:navIcon("medal")},
  {hash:"shop", label:T("nu_f9db92dd84","商店"), icon:navIcon("shop")},
  {hash:"map", label:T("nu_6b5f523f0a","マップ"), icon:navIcon("map")},
  {hash:"order-trend", label:T("nu_6168eeac63","オーダー"), icon:navIcon("trend")},
  {hash:"videos", label:T("nu_14a61a2bbd","場所動画"), icon:navIcon("video")}
];
var NAV_SLOT_DEFAULT = ["now","zukan","pet","info"];
var NAV_SLOTS_KEY = S.UI_KEYS.navSlots;
function loadNavSlots(){
  var saved = null;
  try{ saved = JSON.parse(localStorage.getItem(NAV_SLOTS_KEY)); }catch(e){}
  if(!Array.isArray(saved) || saved.length !== 4) return NAV_SLOT_DEFAULT.slice();
  var valid = saved.every(function(h){ return NAV_POOL.some(function(p){ return p.hash===h; }); });
  return valid ? saved : NAV_SLOT_DEFAULT.slice();
}
function saveNavSlots(slots){ try{ localStorage.setItem(NAV_SLOTS_KEY, JSON.stringify(slots)); }catch(e){} }
var navSlots = loadNavSlots();
function navPoolItem(hash){ return NAV_POOL.filter(function(p){ return p.hash===hash; })[0]; }
function currentNav(){
  return [{hash:"home", label:T("nu_674a6ed250","ホーム"), icon:navIcon("home")}]
    .concat(navSlots.map(navPoolItem))
    .concat([{hash:"__more__", label:T("nu_175c94e03c","もっと"), icon:navIcon("more")}]);
}
/* PCの上部ナビ（.gnav）は実サイトと同じく全ページをそのまま横並びで表示する */
var ALL_PAGES = [
  {hash:"home", label:T("nu_3fea0942f3","ホーム")},
  {hash:"now", label:T("nu_68242de130","いま")},
  {hash:"zukan", label:T("nu_cde7d5cedd","図鑑")},
  {hash:"pet", label:T("nu_e0cd034140","ペット")},
  {hash:"info", label:T("nu_b68beea991","情報")},
  {hash:"achievements", label:T("nu_d1986d2aa4","実績")},
  {hash:"shop", label:T("nu_03a247b0ce","商店")},
  {hash:"map", label:T("nu_d697cd675a","マップ")},
  {hash:"order-trend", label:T("nu_b836010aec","オーダー")},
  {hash:"videos", label:T("nu_0fea4b5a18","場所動画")},
  {hash:"art", label:T("nu_a9a18525c1","アート")},
  {hash:"updates", label:T("nu_e5694e1d49","アプデ履歴")}
];
/* 「もっと」シートに出す項目＝下タブバーの4枠に入っていないページ */
function morePages(){
  return ALL_PAGES.filter(function(p){ return p.hash !== "home" && navSlots.indexOf(p.hash) === -1; });
}

function navIcon(name){
  var p = {
    home:'<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/>',
    book:'<path d="M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5z"/><path d="M19 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
    leaf:'<path d="M5 19c8 1 13-4 14-13-9 0-14 5-14 13z"/><path d="M6 18c3-4 6-7 12-11"/>',
    paw:'<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="7" r="1.6"/><circle cx="17" cy="9" r="1.6"/><path d="M8 15c0-2 2-3 4-3s4 1 4 3-2 4-4 4-4-2-4-4z"/>',
    medal:'<circle cx="12" cy="14" r="5"/><path d="m9 9-2.5-5M15 9l2.5-5M8 10l-1.5 4M16 10l1.5 4"/>',
    more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    shop:'<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4.5 9.5h15v10h-15z"/><path d="M9 13v3M15 13v3"/>',
    map:'<path d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    trend:'<path d="M4 17 9 11l4 3 7-8"/><path d="M15 6h5v5"/>'
  }[name] || "";
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
}
// 本サイト js/icons.js と同じアイコン：★は線の星（ON/OFFで形は同じ・色だけ変わる）、認証は beginner.png（未認証）／master.png（認証マスター）の画像
function starIcon(on){ return '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.2 14 9l5.2.5-4 3.4 1.2 5.1L12 15.6l-4.4 2.4 1.2-5.1-4-3.4L9.9 9Z"/></svg>'; }
function medalIcon(on, size){ var sz = size || 16; return '<img class="icon" src="'+CUR_IMG[on ? "master" : "beginner"]+'" width="'+sz+'" height="'+sz+'" style="width:'+sz+'px;height:'+sz+'px;" alt="">'; }
function checkSquareIcon(on){ return '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(on ? '<path d="m5 12.5 4.5 4.5L19 7"/>' : '<rect x="4" y="4" width="16" height="16" rx="3.2"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>')+'</svg>'; }
function searchIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/></svg>'; }
function filterIcon(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>'; }
function featherIcon(){ return '<svg class="spark" viewBox="0 0 24 24" fill="currentColor"><path d="M19 5c-5 0-11 2-13 10-.4 1.6 1 3 2.6 2.6C16.5 15.6 19 10 19 5z"/><path d="M8 19 18 7" stroke="#fff" stroke-width="1" fill="none" opacity=".5"/></svg>'; }

/* ---------- ヘッダーnav・タブバー描画 ---------- */
function renderNav(){
  var current = routeKey();
  if(current === "events" || current === "codes" || current === "faq") current = "info";
  if(current === "foods" || current === "garden") current = "zukan";
  var inMore = morePages().some(function(p){ return p.hash === current; });
  document.getElementById("gnav").innerHTML = ALL_PAGES.map(function(n){
    return '<a href="#'+n.hash+'" class="'+(n.hash===current?"active":"")+'">'+n.label+'</a>';
  }).join("");
  document.getElementById("tabbar").innerHTML = currentNav().map(function(n){
    var isMoreTab = n.hash === "__more__";
    var isActive = isMoreTab ? inMore : (n.hash===current);
    var tag = isMoreTab ? "button" : "a";
    var hrefAttr = isMoreTab ? "" : ' href="#'+n.hash+'"';
    return '<'+tag+hrefAttr+' class="'+(isActive?"active":"")+'" data-more="'+(isMoreTab?"1":"0")+'" aria-current="'+(isActive&&!isMoreTab?"page":"false")+'">'+featherIcon()+n.icon+'<span>'+n.label+'</span></'+tag+'>';
  }).join("");
  var moreBtn = document.querySelector('.tabbar [data-more="1"]');
  if(moreBtn) moreBtn.addEventListener("click", openMoreSheet);
}

function navSlotEditorHTML(){
  return ('<div class="fgroup"><h3>'+T("nu_83654de599",'ナビの並び替え')+'</h3>')
    + ('<p style="font-size:12px;color:var(--ink2);margin:0 0 10px;">'+T("nu_847c128252",'ホームと「もっと」は固定です。残り4つの枠は好きなページに入れ替えられます。')+'</p>')
    + navSlots.map(function(h, i){
        return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">'
          + '<span style="width:20px;color:var(--ink2);font-size:12px;flex-shrink:0;">'+(i+1)+'</span>'
          + '<select data-slot-i="'+i+'" style="flex:1;height:40px;border-radius:10px;border:1.5px solid var(--card-b);background:var(--paper);color:var(--ink);padding:0 10px;font-family:inherit;font-size:13px;">'
            + NAV_POOL.map(function(p){ return '<option value="'+p.hash+'"'+(p.hash===h?" selected":"")+'>'+p.label+'</option>'; }).join("")
          + '</select>'
        + '</div>';
      }).join("")
    + '</div>';
}
/* 「もっと」のページアイコン：ホームの「図鑑と一覧」と同じ、ゲーム内アイテムの画像（無いものは線のアイコン） */
var MORE_MAP_IMG = "images/new-ui/more-map-img/415b6c3aa3.webp";
function morePageIcon(hash){
  var m = { achievements:TILE_IMG.achievements, shop:CUR_IMG.trendcoin, map:MORE_MAP_IMG, "order-trend":CUR_IMG.orderticket,
    videos:CUR_IMG.rainbow, art:CUR_IMG.senshokuzai, updates:CUR_IMG.shuribako, pet:TILE_IMG.pet, info:TILE_IMG.events, zukan:GENRE_IMG.fish, now:CUR_IMG.sunny };
  return m[hash] ? '<img'+(hash === "map" ? ' class="is-map"' : '')+' src="'+m[hash]+'" alt="">' : navIcon("book");
}
function openMoreSheet(){
  document.getElementById("moreBody").innerHTML =
    navSlotEditorHTML()
    + ('<div class="fgroup"><h3>'+T("nu_beb6eab428",'その他のページ')+'</h3><div class="list-stack">') + morePages().map(function(p){
      return '<a class="list-row" style="text-decoration:none;color:var(--ink);" href="#'+p.hash+'" data-more-link>'
        + '<span class="ico">'+morePageIcon(p.hash)+'</span>'
        + '<span class="main"><div class="t1">'+p.label+'</div></span>'
        + '<span style="color:var(--ink2);">›</span>'
        + '</a>';
    }).join("") + '</div></div>'
    + ('<div class="fgroup"><h3>'+T("nu_0a3a764ffc",'このサイトについて')+'</h3><div class="list-stack">')
    + SITE_LINKS.map(function(p){
        return '<a class="list-row" style="text-decoration:none;color:var(--ink);" href="#'+p[0]+'" data-more-link><span class="ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p[2]+'</svg></span><span class="main"><div class="t1">'+p[1]+'</div></span><span style="color:var(--ink2);">›</span></a>';
      }).join("")
    + '</div></div>';
  document.querySelectorAll('[data-more-link]').forEach(function(a){ a.addEventListener("click", function(){ setTimeout(closeSheet, 0); }); });
  document.querySelectorAll('[data-slot-i]').forEach(function(sel){
    sel.addEventListener("change", function(){
      navSlots[Number(sel.getAttribute("data-slot-i"))] = sel.value;
      saveNavSlots(navSlots);
      renderNav();
      openMoreSheet();
      toast(T("nu_2486092c61","ナビの並びを変更しました"));
    });
  });
  openSheet(document.getElementById("moreSheet"));
}

/* ---------- トースト ---------- */
var toastTimer=null;
function toast(msg){
  var t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 1800);
}

/* ---------- シート共通 ---------- */
var scrim = document.getElementById("scrim");
var openSheetEl = null;
var lastFocus = null;
function openSheet(el){
  closeSheet();
  openSheetEl = el;
  lastFocus = document.activeElement;
  el.hidden = false;
  scrim.classList.add("show");
  document.body.style.overflow = "hidden";
  el.scrollTop = 0;
  requestAnimationFrame(function(){ el.classList.add("show"); });
  // 閉じるボタンへ移す（キーボードで使う人のため）。いちばん下にある閉じるボタンまで
  // 中身がスクロールしてしまわないよう、スクロールはさせない（スマホでは上から見せる）
  var closeBtn = el.querySelector("[data-close-sheet]");
  if(closeBtn) closeBtn.focus({ preventScroll: true });
}
function closeSheet(){
  if(!openSheetEl) return;
  openSheetEl.classList.remove("show");
  scrim.classList.remove("show");
  document.body.style.overflow = "";
  var el = openSheetEl; openSheetEl = null;
  // 閉じた直後に同じシートを再度開いた場合、この遅延hiddenが新しい表示を
  // 巻き戻してしまわないよう、閉じたタイミングのままなら再チェックしてから隠す
  setTimeout(function(){ if(!el.classList.contains("show")) el.hidden = true; }, 450);
  if(lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
scrim.addEventListener("click", closeSheet);
document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeSheet(); });
document.querySelectorAll("[data-close-sheet]").forEach(function(b){ b.addEventListener("click", closeSheet); });
document.getElementById("filterSheet").hidden = true;
document.getElementById("detailSheet").hidden = true;

/* ---------- いまページ（今の天気・時間に合わせて出現中の生き物・彫刻をまとめて表示） ---------- */
/* いまページ：本サイト（はとぴ図鑑の図鑑ページ）と同じ「出現モード」「表示範囲」「並び替え」「レベル範囲」の絞り込み。
   未コンプ・未認証は並び替え（未コンプ順・未認証順）で扱う。かぼちゃは出現モードの影響を受けず常に表示する */
var NOW_MODES = [["current",T("nu_cfd93467d5","今出現するもの全て")],["only",T("nu_e5b5ed8a85","今の天気限定")],["hidden",T("nu_b42a98cc1f","今は出現しない")],["all",T("nu_d3a01580ea","すべて")]];
var NOW_SORTS = [["book",T("nu_2b343e1a1e","図鑑順")],["level",T("nu_e3953fdead","レベル順")],["uncomp",T("nu_96e2b0dc44","未コンプ順")],["unauth",T("nu_52a184aaf9","未認証順")],["priceDesc",T("nu_f03c563f05","売値が高い順")],["priceAsc",T("nu_4f02031ad8","売値が安い順")]];
var nowFilters = { cat: null, q: "", mode: "current", limited: false, sort: "book", lvMin: 0, lvMax: 0 };
function nowLevelBounds(){
  var lo = Infinity, hi = 0;
  NOW_CATEGORIES.forEach(function(k){ (CATALOG[k]||[]).forEach(function(it){ if(it.level){ lo = Math.min(lo, it.level); hi = Math.max(hi, it.level); } }); });
  return lo === Infinity ? [1, 1] : [lo, hi];
}
function nowModeMatch(k, item, cat, zone){
  if(item.ended) return false;
  if(k === "kabotya") return true;
  var mode = nowFilters.mode;
  if(mode === "all") return true;
  var isNow = catalogIsNow(k, item, cat, zone);
  if(mode === "current") return isNow;
  if(mode === "hidden") return !isNow;
  // 今の天気限定（本サイト js/main.js と同じ判定）
  if(item.weather.length === 3) return false;
  var timeMatch = item.time.length === 4 || item.time.indexOf(zone) !== -1;
  if(!timeMatch) return false;
  if(cat === "晴れ") return item.weather.length === 2 && item.weather.indexOf("晴れ") !== -1 && item.weather.indexOf("虹") !== -1;
  if(cat === "雨") return item.weather.length === 2 && item.weather.indexOf("雨") !== -1 && item.weather.indexOf("虹") !== -1;
  if(cat === "虹") return item.weather.length === 1 && item.weather[0] === "虹";
  return false;
}
function nowFilteredList(weatherName, zone){
  var cat = weatherCatForCheck(weatherName);
  var keys = nowFilters.cat ? [nowFilters.cat] : NOW_CATEGORIES;
  var order = {}; NOW_CATEGORIES.forEach(function(k, i){ order[k] = i; });
  var b = nowLevelBounds(), lvMin = nowFilters.lvMin || b[0], lvMax = nowFilters.lvMax || b[1];
  var out = [];
  keys.forEach(function(k){
    (CATALOG[k] || []).forEach(function(item){
      if(!nowModeMatch(k, item, cat, zone)) return;
      if(nowFilters.limited && !((item.season || item.fes) && !item.ended)) return;
      if(nowFilters.q && !nameHit(item, nowFilters.q)) return;
      if(item.level && (item.level < lvMin || item.level > lvMax)) return;
      out.push({ catKey:k, item:item });
    });
  });
  function base(a, b){ return (order[a.catKey] - order[b.catKey]) || ((a.item.bookIndex||0) - (b.item.bookIndex||0)); }
  var sort = nowFilters.sort;
  out.sort(function(a, b){
    var ra = records[a.item.id] || {}, rb = records[b.item.id] || {};
    if(sort === "level") return (order[a.catKey] - order[b.catKey]) || ((a.item.level||0) - (b.item.level||0)) || base(a, b);
    if(sort === "uncomp") return ((ra.comp?1:0) - (rb.comp?1:0)) || base(a, b);
    if(sort === "unauth"){ var ua = (a.item.auth === false || ra.auth) ? 1 : 0, ub = (b.item.auth === false || rb.auth) ? 1 : 0; return (ua - ub) || base(a, b); }
    if(sort === "priceDesc") return (catalogBasePrice(b.catKey, b.item) - catalogBasePrice(a.catKey, a.item)) || base(a, b);
    if(sort === "priceAsc") return (catalogBasePrice(a.catKey, a.item) - catalogBasePrice(b.catKey, b.item)) || base(a, b);
    return base(a, b);
  });
  return out;
}
function nowActiveFilterCount(){
  var b = nowLevelBounds();
  return (nowFilters.mode !== "current" ? 1 : 0) + (nowFilters.limited ? 1 : 0)
    + (((nowFilters.lvMin && nowFilters.lvMin !== b[0]) || (nowFilters.lvMax && nowFilters.lvMax !== b[1])) ? 1 : 0);
}
function nowActiveChipsHTML(){
  var b = nowLevelBounds(), chips = [];
  function chip(label, key){ return '<span class="chip">'+label+'<button aria-label="'+T("nu_9080c1b93d",'解除')+'" data-now-clear="'+key+'">✕</button></span>'; }
  if(nowFilters.mode !== "current") chips.push(chip(T("nu_ab669ed76c","出現モード：")+NOW_MODES.filter(function(m){ return m[0]===nowFilters.mode; })[0][1], "mode"));
  if(nowFilters.limited) chips.push(chip(T("nu_bf20b8fa84","シーズン・フェス限定のみ"), "limited"));
  var lo = nowFilters.lvMin || b[0], hi = nowFilters.lvMax || b[1];
  if(lo !== b[0] || hi !== b[1]) chips.push(chip("Lv."+lo+"〜"+hi, "level"));
  if(!chips.length) return "";
  return chips.join("") + ('<span class="chip reset" data-now-reset>'+T("nu_7aaa399679",'すべて解除')+'</span>');
}
function nowResetFilters(){ nowFilters.mode = "current"; nowFilters.limited = false; nowFilters.lvMin = 0; nowFilters.lvMax = 0; }
var nowCtx = { weather:"晴れ", zone:"" };
function renderNowFilterSheet(){
  var b = nowLevelBounds(), lo = nowFilters.lvMin || b[0], hi = nowFilters.lvMax || b[1];
  var lvOpts = function(sel){ var h = ""; for(var l = b[0]; l <= b[1]; l++) h += '<option value="'+l+'"'+(l===sel?" selected":"")+'>Lv.'+l+'</option>'; return h; };
  document.getElementById("nowFilterBody").innerHTML =
      ('<div class="fgroup"><h3>'+T("nu_c283503c4a",'出現モード')+'</h3><div class="fchips">')
    +   NOW_MODES.map(function(m){ return '<button class="fchip" data-now-mode="'+m[0]+'" aria-pressed="'+(nowFilters.mode===m[0])+'">'+m[1]+'</button>'; }).join("")
    + ('</div><p class="fnote">'+T("nu_cb20ee0d33",'今の天気（'))+escHTML(W(nowCtx.weather))+T("nu_f67ea207f6",'）・時間帯（')+escHTML(nowCtx.zone)+(T("nu_8dcff1a1e9",'）で判定します。「今の天気限定」は、ふだんは出ない、今の天気のときだけ出る生き物です。かぼちゃは、いつも表示します。')+'</p></div>')
    + ('<div class="fgroup"><h3>'+T("nu_664b0df4d1",'表示範囲')+'</h3><div class="fchips">')
    +   '<button class="fchip" data-now-flag="limited" aria-pressed="'+nowFilters.limited+(('">'+T("nu_2d4d77b74d",'シーズン・フェス限定のみ'))+'</button>')
    + '</div></div>'
    + ('<div class="fgroup"><h3>'+T("nu_85404a97f6",'レベル範囲')+'</h3><div class="lv-range">')
    +   ('<select id="nowLvMin" aria-label="'+T("nu_3e1a3d0a09",'レベルの下限')+'">')+lvOpts(lo)+('</select><span>〜</span><select id="nowLvMax" aria-label="'+T("nu_e420c065f6",'レベルの上限')+'">')+lvOpts(hi)+'</select>'
    + '</div></div>';
  document.querySelectorAll("[data-now-mode]").forEach(function(btn){ btn.addEventListener("click", function(){ nowFilters.mode = btn.getAttribute("data-now-mode"); renderNowFilterSheet(); }); });
  document.querySelectorAll("[data-now-flag]").forEach(function(btn){ btn.addEventListener("click", function(){ var k = btn.getAttribute("data-now-flag"); nowFilters[k] = !nowFilters[k]; renderNowFilterSheet(); }); });
  document.getElementById("nowLvMin").addEventListener("change", function(e){ var v = Number(e.target.value); nowFilters.lvMin = v; if((nowFilters.lvMax || b[1]) < v) nowFilters.lvMax = v; renderNowFilterSheet(); });
  document.getElementById("nowLvMax").addEventListener("change", function(e){ var v = Number(e.target.value); nowFilters.lvMax = v; if((nowFilters.lvMin || b[0]) > v) nowFilters.lvMin = v; renderNowFilterSheet(); });
  document.getElementById("nowFilterApply").textContent = T("nu_show_n", "{n}件を表示", {n: nowFilteredList(nowCtx.weather, nowCtx.zone).length});
}
document.getElementById("nowFilterReset").addEventListener("click", function(){ nowResetFilters(); renderNowFilterSheet(); });
document.getElementById("nowFilterApply").addEventListener("click", function(){ closeSheet(); renderNow(); });
function renderNow(){
  var jp = jstNowParts();
  var ny = jp.y, nm = jp.m, nd = jp.d, nh = jp.h;
  var curWin = nh < 6 ? 0 : nh < 12 ? 1 : nh < 18 ? 2 : 3;
  var curWeatherName = dayWindowWeatherName(ny, nm, nd, curWin);
  var zone = ZONE_BY_WINDOW[curWin];
  nowCtx.weather = curWeatherName; nowCtx.zone = zone;
  var cnt = nowActiveFilterCount();
  var html = ''
  + '<div class="ph"><div class="wrap ph-inner">'
  +   '<div class="ph-text">'
  +     '<div class="ph-eyebrow">Now</div>'
  +     ('<h1 class="ph-title">'+T("nu_b9a83adc46",'いま出現中')+'</h1>')
  +     ('<p class="ph-sub">'+T("nu_cb20ee0d33",'今の天気（'))+W(curWeatherName)+T("nu_f67ea207f6",'）・時間帯（')+srvZone(zone)+(T("nu_e324b20c88",'）に合わせて、今つかまえられる生き物や彫刻をまとめて確認できます。')+'</p>')+helpBtn()
  +   '</div>'
  +   '<div class="ph-deco">'+birdDecoSvg()+'</div>'
  + '</div></div>'
  + '<div class="wrap">'
  +   ('<div class="subcats" role="tablist" aria-label="'+T("nu_f8cee83c5f",'カテゴリ')+'">')
  +     '<button role="tab" aria-selected="'+(!nowFilters.cat)+(('" data-now-cat="">'+T("nu_97d7d22cfe",'すべて'))+'</button>')
  +     NOW_CATEGORIES.map(function(k){
          return '<button role="tab" aria-selected="'+(nowFilters.cat===k)+'" data-now-cat="'+k+'">'+gicon(CATALOG_META[k].genre)+' '+CATALOG_META[k].noun+'</button>';
        }).join("")
  +   '</div>'
  +   '<div class="toolbar"><div class="searchrow">'
  +     '<label class="searchbox">'+searchIcon()+'<input type="search" id="nowSearch" placeholder="'+T("nu_3ee7591b91",'名前で検索')+'" aria-label="'+T("nu_search",'検索')+'" value="'+escHTML(nowFilters.q)+'"></label>'
  +     '<button class="fbtn" id="openNowFilter">'+filterIcon()+('<span>'+T("nu_cb6066b7f0",'絞り込み')+'</span>')+(cnt?'<span class="fbadge">'+cnt+'</span>':'')+'</button>'
  +   '</div>'
  +   '<div class="factive" id="nowChips">'+nowActiveChipsHTML()+'</div>'
  +   ('<div class="metarow"><span><b class="num" id="nowCount">0</b> '+T("nu_64fdf039be",'件')+'</span>')
  +     ('<select aria-label="'+T("nu_61eaf6851d",'並び替え')+'" id="nowSort">')+NOW_SORTS.map(function(o){ return '<option value="'+o[0]+'">'+o[1]+'</option>'; }).join("")+'</select></div></div>'
  +   '<div class="tile-grid" id="nowGrid"></div>'
  + '</div>';
  document.getElementById("page").innerHTML = html;
  document.getElementById("nowSort").value = nowFilters.sort;
  // 虫のリポップタイマー：いまページでは、どのカテゴリを見ていても右下に出す
  renderBugTimerWidget(true);

  var grid = document.getElementById("nowGrid");
  function draw(){
    var results = nowFilteredList(curWeatherName, zone);
    document.getElementById("nowCount").textContent = results.length;
    grid.innerHTML = results.length ? results.map(function(r){ return catalogCardHTML(r.catKey, r.item); }).join("") : ('<p class="badge-note" style="grid-column:1/-1;text-align:center;">'+T("nu_639209a4db",'該当するものがありません')+'</p>');
    Array.prototype.forEach.call(grid.children, function(el, i){ el.style.animationDelay = (Math.min(i, 24)*24)+"ms"; el.classList.add("rv"); });
    bindCatalogGrid(grid);
  }
  draw();
  document.querySelectorAll('[data-now-cat]').forEach(function(b){
    b.addEventListener("click", function(){
      nowFilters.cat = b.getAttribute("data-now-cat") || null;
      document.querySelectorAll('[data-now-cat]').forEach(function(x){ x.setAttribute("aria-selected", x===b); });
      draw();
    });
  });
  document.getElementById("nowSearch").addEventListener("input", function(e){ nowFilters.q = e.target.value; draw(); });
  document.getElementById("nowSort").addEventListener("change", function(e){ nowFilters.sort = e.target.value; draw(); });
  document.getElementById("openNowFilter").addEventListener("click", function(){ renderNowFilterSheet(); openSheet(document.getElementById("nowFilterSheet")); });
  document.querySelectorAll("[data-now-clear]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var k = btn.getAttribute("data-now-clear");
      if(k === "mode") nowFilters.mode = "current"; else if(k === "level"){ nowFilters.lvMin = 0; nowFilters.lvMax = 0; } else nowFilters[k] = false;
      renderNow();
    });
  });
  var rs = document.querySelector("[data-now-reset]");
  if(rs) rs.addEventListener("click", function(){ nowResetFilters(); renderNow(); });
}

/* ---------- 情報ページ（イベント・ガチャ・コード・Q&Aをまとめて表示。すべて本サイトの実データ） ---------- */
var infoTab = "event";
function renderInfo(){
  var html = phBand("Info", T("nu_93411e3131","情報"), T("nu_d7530f75e2","イベント・ガチャ・ギフトコード・Q&Aをまとめて確認できます。"))
    + '<div class="wrap">'
    +   ('<div class="seg even" role="tablist" aria-label="'+T("nu_a8db67ffff",'情報カテゴリ')+'" style="margin:14px 0 10px;">')
    +     ["event","gacha","codes","faq"].map(function(t){
          var label = {event:T("nu_e282a76485","イベント"), gacha:T("nu_8d57f17f0f","ガチャ"), codes:T("nu_1ed7ecbb3a","コード"), faq:"Q&A"}[t];
          var ico = t === "event" ? evKindIcon("event", 18) : t === "gacha" ? evKindIcon("gacha", 18) : t === "codes" ? evKindIcon("code", 18) : "";
          return '<button role="tab" aria-selected="'+(infoTab===t)+'" data-info-tab="'+t+'">'+ico+label+'</button>';
        }).join("")
    +   '</div>'
    +   '<div id="infoPanel"></div>'
    + '</div>';
  document.getElementById("page").innerHTML = html;
  drawInfoPanel();
  document.querySelectorAll('[data-info-tab]').forEach(function(b){
    b.addEventListener("click", function(){ infoTab = b.getAttribute("data-info-tab"); syncInfoURL(infoTab); renderInfo(); });
  });
}
function drawInfoPanel(){
  var panel = document.getElementById("infoPanel");
  if(!panel) return;
  if(infoTab === "event" || infoTab === "gacha"){
    var cat = infoTab;
    panel.innerHTML = loadingHTML();
    needAsset("events", function(events){
      if(!document.getElementById("infoPanel") || infoTab !== cat) return;
      panel.innerHTML = events ? eventListHTML(events, cat) : ('<p class="badge-note">'+T("nu_2a5e712f43",'データを読み込めませんでした。')+'</p>');
      panel.querySelectorAll("[data-ev-status]").forEach(function(b){ b.addEventListener("click", function(){ eventStatusTab = b.getAttribute("data-ev-status"); drawInfoPanel(); }); });
    });
  } else if(infoTab === "codes"){
    panel.innerHTML = codesListHTML();
    bindCopyButtons(panel);
  } else if(infoTab === "faq"){
    panel.innerHTML = faqListHTML();
    panel.querySelectorAll("[data-faq-cat]").forEach(function(b){ b.addEventListener("click", function(){ faqCat = b.getAttribute("data-faq-cat"); drawInfoPanel(); }); });
    panel.querySelectorAll(".acc-q").forEach(function(btn){
      btn.addEventListener("click", function(){ btn.closest(".acc-item").classList.toggle("open"); });
    });
  }
}

/* ---------- 虫のリポップタイマー（いまページと、図鑑の「虫」タブ） ----------
   閉じているときは右下の小さなボタン。開くと画面下に大きなタイマーを出す（開いているかどうかは保存して、次に来たときも同じ状態にする）。
   ボタンを押した瞬間から1分のカウントダウン。押した分だけ別々に数え、0になったら知らせて一覧から消える */
var BT_DURATION = 60000;
var BT_OPEN_KEY = S.UI_KEYS.bugTimerOpen;
var bugTimerOpen = false;
var bugTimerActive = [];
var bugTimerCount = 0;
var bugTimerWake = null;
function loadBugTimerState(){
  try{
    var bt = S.bugTimer.load();
    bugTimerCount = bt.count;
    var saved = bt.active;
    bugTimerActive = Array.isArray(saved) ? saved.filter(function(t){ return t && typeof t.endAt === "number" && t.endAt > Date.now(); }) : [];
    bugTimerOpen = S.prefs.ui("bugTimerOpen", false) === true;
  }catch(e){ bugTimerActive = []; }
}
/* ページを閉じている間に時間がすぎたタイマーは、保存している記録からも取り除く（今のサイトの js/bug-timer.js と同じ） */
(function pruneBugTimer(){
  try{
    var saved = S.readJSON(S.KEYS.bugTimerActive, null);
    if(!Array.isArray(saved)) return;   // 記録が無いとき・形がちがうときは何もしない（勝手に消さない）
    var left = saved.filter(function(t){ return t && typeof t.endAt === "number" && t.endAt > Date.now(); });
    if(left.length !== saved.length) S.writeJSON(S.KEYS.bugTimerActive, left);   // 捕まえた数（hatopiBugTimerCount）はそのまま
  }catch(e){}
})();
function saveBugTimerState(){
  try{
    S.bugTimer.save(bugTimerCount, bugTimerActive);
    S.prefs.setUi("bugTimerOpen", !!bugTimerOpen);
  }catch(e){}
}
// タイマーを開いて数えている間は、スマホの画面が消えないようにする（対応している端末だけ）
function bugTimerKeepAwake(on){
  try{
    if(on && !bugTimerWake && navigator.wakeLock){
      navigator.wakeLock.request("screen").then(function(w){ bugTimerWake = w; w.addEventListener("release", function(){ bugTimerWake = null; }); }).catch(function(){});
    } else if(!on && bugTimerWake){ bugTimerWake.release().catch(function(){}); bugTimerWake = null; }
  }catch(e){}
}
function bugTimerBuzz(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms); }catch(e){} }
var bugTimerInterval = null;
function renderBugTimerWidget(show){
  var existing = document.getElementById("bugTimerWidget");
  if(!show){
    if(existing) existing.remove();
    document.body.classList.remove("has-bug-timer", "bug-timer-open");
    if(bugTimerInterval){ clearInterval(bugTimerInterval); bugTimerInterval = null; }
    bugTimerKeepAwake(false);
    return;
  }
  if(existing) return; // 既に表示中
  document.body.classList.add("has-bug-timer");
  loadBugTimerState();
  var el = document.createElement("div");
  el.id = "bugTimerWidget";
  var bugImg = GENRE_IMG.bug;
  // ボタンは最初に1回だけ作り、毎秒の更新は文字だけ書きかえる（押した瞬間に作り直されて、タップが空振りしないように）
  el.innerHTML =
      ('<button type="button" class="bt-fab" data-bt="fab" aria-label="'+T("nu_a66e3533d3",'虫リポップタイマーを開く')+'"><img src="')+bugImg+'" alt=""><span class="bt-fab-txt" data-bt="fabtxt"></span><span class="bt-fab-n" data-bt="fabn" hidden></span></button>'
    + ('<section class="bt-panel" data-bt="panel" aria-label="'+T("nu_fd03c93070",'虫リポップタイマー')+'" hidden>')
    +   '<div class="bt-head"><span class="ttl"><img src="'+bugImg+(('" alt="">'+T("nu_603c65312a",'虫リポップタイマー'))+'</span><span class="clock" data-bt="clock"></span><button type="button" class="x" data-bt="close" aria-label="'+T("nu_92d05cd9b6",'タイマーを小さくする')+'">▾</button></div>')
    +   '<div class="bt-stats">'
    +     ('<div class="bt-stat"><span class="lb">'+T("nu_76e5a0b541",'捕獲数')+'</span><span class="big" data-bt="count">0</span><span class="sub">'+T("nu_4eb6d615e8",'リセットするまで数えます')+'</span></div>')
    +     ('<div class="bt-stat next" data-bt="nextbox"><span class="lb">'+T("nu_f3fe2315aa",'次のリポップまで')+'</span><span class="big" data-bt="next"></span><div class="bar"><i data-bt="bar"></i></div></div>')
    +   '</div>'
    +   '<div class="bt-chips" data-bt="chips"></div>'
    +   '<div class="bt-gorow">'
    +     ('<button type="button" class="bt-go" data-bt="go" aria-label="'+T("nu_cb38490a34",'虫を1匹捕獲した（1分のリポップタイマーを開始・捕獲数+1）')+'"><img src="')+bugImg+('" alt=""><span>'+T("nu_a1c24c6854",'1分タイマー開始')+'<small>'+T("nu_8dece4812e",'捕獲した瞬間に（+1匹）')+'</small></span></button>')
    +     ('<button type="button" class="bt-go dbl" data-bt="go2" aria-label="'+T("nu_87d15a65fe",'ダブルバブルで2匹捕獲した（1分のリポップタイマーを開始・捕獲数+2）')+'"><span class="x2">×2</span>'+T("nu_8c50a486a2",'ダブルバブル')+'<small>'+T("nu_231d2237f3",'+2匹・タイマー1つ')+'</small></button>')
    +   '</div>'
    +   ('<div class="bt-tools"><button type="button" data-bt="undo">'+T("nu_801d08529a",'ひとつ取り消す')+'</button><button type="button" data-bt="reset">'+T("nu_26f9a735f3",'リセット')+'</button></div>')
    + '</section>';
  document.body.appendChild(el);
  function q(k){ return el.querySelector('[data-bt="'+k+'"]'); }
  var lastLen = -1;
  // 残り秒数は小数点以下1けたまで（0.1秒ごと）出す
  function fmtSec(ms){ return (Math.floor(Math.max(0, ms) / 100) / 10).toFixed(1); }
  function bigSec(ms){ var t = fmtSec(ms).split("."); return t[0]+'<span class="dec">.'+t[1]+'</span>'; }
  function draw(){
    var now = Date.now();
    var before = bugTimerActive.length;
    bugTimerActive = bugTimerActive.filter(function(t){ return t.endAt > now; });
    if(bugTimerActive.length < before){
      // リポップした（タイマーが0になった）ことを知らせる
      saveBugTimerState();
      bugTimerBuzz([120, 80, 120]);
      var pnl = q("panel"); pnl.classList.remove("flash"); void pnl.offsetWidth; pnl.classList.add("flash");
      if(!bugTimerOpen) toast(T("nu_408b2808f1","虫がリポップしました"));
    }
    document.body.classList.toggle("bug-timer-open", bugTimerOpen);
    q("panel").hidden = !bugTimerOpen;
    q("fab").hidden = bugTimerOpen;
    var n = bugTimerActive.length;
    var nextT = n ? Math.min.apply(null, bugTimerActive.map(function(t){ return t.endAt; })) : null;
    // 小さいボタン
    q("fabtxt").innerHTML = nextT ? '<span class="bt-fab-sec">'+T("nu_bt_sec", "{s}秒", {s: fmtSec(nextT - now)})+'</span><small>'+T("nu_bt_next", "次のリポップ")+'</small>' : T("nu_bt_fab1", "虫リポップ")+'<small>'+T("nu_bt_fab2", "タイマー")+'</small>';
    q("fabn").hidden = !n; q("fabn").textContent = n;
    // 大きいタイマー
    q("clock").textContent = serverClockText(now);
    q("count").textContent = bugTimerCount;
    var box = q("nextbox");
    box.classList.toggle("live", !!nextT); box.classList.toggle("ready", !nextT);
    q("next").innerHTML = nextT ? bigSec(nextT - now)+'<small>'+T("nu_sec_unit", "秒")+'</small>' : T("nu_bt_idle", "待機中");
    q("bar").style.width = nextT ? Math.round((1 - (nextT - now) / BT_DURATION) * 100)+'%' : '0%';
    var chips = q("chips");
    if(n !== lastLen){
      chips.innerHTML = n
        ? bugTimerActive.map(function(){ return '<span class="bt-chip"></span>'; }).join("")
        : ('<span class="hint">'+T("nu_c32d0caf55",'虫を捕獲した瞬間に下のボタンを押すと、また出てくるまでの1分を数えます。何回押しても別々に数えます。ダブルバブルで2匹とれたときは右のボタン（タイマーは1つ、捕獲数は+2）。')+'</span>');
      lastLen = n;
    }
    var cs = chips.querySelectorAll(".bt-chip");
    bugTimerActive.slice().sort(function(a, b){ return a.endAt - b.endAt; }).forEach(function(t, i){ if(cs[i]) cs[i].innerHTML = T("nu_22f6866620","あと")+fmtSec(t.endAt - now)+T("nu_6c7254bd6e","秒")+((t.n||1) > 1 ? '<span class="x2">×2</span>' : ''); });
    q("undo").disabled = !n;
    bugTimerKeepAwake(bugTimerOpen && n > 0);
  }
  function setOpen(v){ bugTimerOpen = v; saveBugTimerState(); draw(); }
  q("fab").addEventListener("click", function(){ setOpen(true); });
  q("close").addEventListener("click", function(){ setOpen(false); });
  // ダブルバブル：虫が2匹とれるが、リポップは1匹分。タイマーは1つだけ始め、捕獲数は2つ増やす
  function capture(btnKey, n){
    bugTimerCount += n;
    bugTimerActive.push({ id: Date.now()+Math.random(), endAt: Date.now() + BT_DURATION, n: n });
    saveBugTimerState();
    bugTimerBuzz(30);
    var g = q(btnKey); g.classList.add("hit"); setTimeout(function(){ g.classList.remove("hit"); }, 120);
    draw();
  }
  q("go").addEventListener("click", function(){ capture("go", 1); });
  q("go2").addEventListener("click", function(){ capture("go2", 2); });
  q("undo").addEventListener("click", function(){
    if(!bugTimerActive.length) return;
    // いちばん最後に押した分を取り消す（押しまちがい用）
    var last = bugTimerActive.reduce(function(a, b){ return a.endAt > b.endAt ? a : b; });
    bugTimerActive = bugTimerActive.filter(function(t){ return t !== last; });
    bugTimerCount = Math.max(0, bugTimerCount - (last.n || 1));
    saveBugTimerState(); draw();
  });
  // リセットは押しまちがいを防ぐため、2回押しで確定する
  var resetArm = null;
  q("reset").addEventListener("click", function(){
    var r = q("reset");
    if(!resetArm){
      r.textContent = T("nu_78f4151afc","もう一度押すとリセット");
      resetArm = setTimeout(function(){ resetArm = null; r.textContent = T("nu_1fb4501ddd","リセット"); }, 3000);
      return;
    }
    clearTimeout(resetArm); resetArm = null; r.textContent = T("nu_d3cde30281","リセット");
    bugTimerCount = 0; bugTimerActive = []; saveBugTimerState(); draw();
  });
  draw();
  bugTimerInterval = setInterval(draw, 100);
}

/* ---------- 認証マスター計算（本サイト js/food-auth-calc.js と foods.html の「認証マスター計算」と同じ） ----------
   計算のしかた・保存名・保存の形は今と同じなので、今のページで入れた所持数や作成済み数がそのまま出る。
   food_material_inventory：{ 素材の文字列: 所持数 }（どの料理でも共通）
   food_auth_calc_state：{ foodName, madeCount }
   food_auth_calc_breakdown：{ 料理名::素材の文字列: true/false }（分解して計算）
   food_auth_calc_freeform：{ 料理名::素材の文字列: [{ name, qty, have }] }（「〜ならなんでもOK」を分解したときの手入力） */
var FOOD_INVENTORY_KEY  = "food_material_inventory";
var FOOD_CALC_STATE_KEY = "food_auth_calc_state";
var FOOD_BREAKDOWN_KEY  = "food_auth_calc_breakdown";
var FOOD_FREEFORM_KEY   = "food_auth_calc_freeform";
function facRead(k){ try{ var v = JSON.parse(localStorage.getItem(k) || "{}"); return (v && typeof v === "object") ? v : {}; }catch(e){ return {}; } }
function facWrite(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
// "コーヒー豆×2(@50×2)" → { key: 元の文字列, name: "コーヒー豆(@50×2)", qty: 2 }／"" → null
function parseMaterialEntry(raw){
  if(!raw) return null;
  var m = raw.match(/^(.*?)×(\d+)(\(.*\))?$/);
  if(m) return { key: raw, name: m[1] + (m[3] || ""), qty: parseInt(m[2], 10) };
  return { key: raw, name: raw, qty: 1 };
}
// 同じ素材が2つの枠にあるときは数を足す
function getAggregatedMaterials(food){
  var agg = {}, order = [];
  (food.materials || []).forEach(function(raw){
    var x = parseMaterialEntry(raw); if(!x) return;
    if(!agg[x.key]){ agg[x.key] = { name: x.name, qty: 0 }; order.push(x.key); }
    agg[x.key].qty += x.qty;
  });
  return { agg: agg, order: order };
}
function facMatImages(food){
  var map = {};
  (food.materials || []).forEach(function(raw, i){ if(!raw) return; var im = food.materials_image && food.materials_image[i]; if(im) map[raw] = imgSrc(im) || null; });
  return map;
}
function getInventoryQty(key){ var inv = facRead(FOOD_INVENTORY_KEY); return inv[key] != null ? inv[key] : 0; }
function setInventoryQty(key, qty){ var inv = facRead(FOOD_INVENTORY_KEY); inv[key] = Math.max(0, Math.floor(qty) || 0); facWrite(FOOD_INVENTORY_KEY, inv); }
function isBreakdownOn(foodName, key){ return !!facRead(FOOD_BREAKDOWN_KEY)[foodName + "::" + key]; }
function setBreakdownOn(foodName, key, on){ var st = facRead(FOOD_BREAKDOWN_KEY); st[foodName + "::" + key] = !!on; facWrite(FOOD_BREAKDOWN_KEY, st); }
function getFreeformParts(foodName, key){ return facRead(FOOD_FREEFORM_KEY)[foodName + "::" + key] || []; }
function setFreeformParts(foodName, key, parts){ var st = facRead(FOOD_FREEFORM_KEY); st[foodName + "::" + key] = parts; facWrite(FOOD_FREEFORM_KEY, st); }
function isFreeCategoryMaterial(name){ return typeof name === "string" && name.indexOf("なんでもOK") !== -1; }
// 素材の名前が別の料理の名前と同じなら、その料理のレシピで分解できる（括弧の価格の書き方は外して、完全一致で探す）
function findRecipeForMaterial(name){
  if(!name) return null;
  var bare = name.replace(/[（(].*?[）)]/g, "").trim(), foods = CATALOG.food || [];
  return foods.filter(function(f){ return f.name === name; })[0] || foods.filter(function(f){ return f.name === bare; })[0] || null;
}
function getAuthTargetFoods(){ return (CATALOG.food || []).filter(function(f){ return typeof f.authTarget === "number" && f.authTarget > 0; }); }
function calcBreakdownForMaterial(foodName, key, name, need){
  if(isFreeCategoryMaterial(name)){
    return { isFreeform: true, recipe: null, parts: getFreeformParts(foodName, key).map(function(x, i){
      return { index: i, name: x.name || "", qty: Math.max(0, Math.floor(x.qty) || 0), have: Math.max(0, Math.floor(x.have) || 0) };
    }) };
  }
  var recipe = findRecipeForMaterial(name);
  if(!recipe) return { isFreeform: false, parts: [], recipe: null };
  var a = getAggregatedMaterials(recipe), imgs = facMatImages(recipe);
  return { isFreeform: false, recipe: recipe, parts: a.order.map(function(k){
    var partNeed = need * a.agg[k].qty, have = getInventoryQty(k);
    return { key: k, name: a.agg[k].name, image: imgs[k] || null, perDish: a.agg[k].qty, need: partNeed, have: have, short: Math.max(0, partNeed - have) };
  }) };
}
function calcAuthProgress(food, madeCount){
  var target = food.authTarget || 0, made = Math.max(0, Math.floor(madeCount) || 0), remaining = Math.max(0, target - made);
  var a = getAggregatedMaterials(food), imgs = facMatImages(food);
  return { target: target, made: made, remaining: remaining, materials: a.order.map(function(k){
    var name = a.agg[k].name, qty = a.agg[k].qty, need = remaining * qty, have = getInventoryQty(k), short = Math.max(0, need - have);
    var free = isFreeCategoryMaterial(name), recipe = free ? null : findRecipeForMaterial(name);
    var avail = free || !!recipe, on = avail && isBreakdownOn(food.name, k);
    return { key: k, name: name, image: imgs[k] || null, perDish: qty, need: need, have: have, short: short,
      breakdownAvailable: avail, breakdownOn: on, breakdown: on ? calcBreakdownForMaterial(food.name, k, name, short) : null };
  }) };
}
// ── 画面 ──
function facImg(src, cls){ return src ? '<img class="'+cls+'" src="'+src+'" alt="" onerror="this.style.visibility=\'hidden\'">' : '<span class="'+cls+'"></span>'; }
function facNum(n){ return Number(n || 0).toLocaleString(); }
function facShortTag(short){
  return short <= 0 ? '<span class="fac-tag ok">'+T("food_calc_enough_label", "充足")+'</span>' : '<span class="fac-tag short">'+T("food_calc_short_label", "あと")+facNum(short)+'</span>';
}
function openAuthCalc(){
  document.getElementById("infoHeadLabel").textContent = T("food_calc_title", "認証マスター計算");
  renderAuthCalc();
  openSheet(document.getElementById("infoSheet"));
}
function renderAuthCalc(){
  var body = document.getElementById("infoBody");
  var targets = getAuthTargetFoods(), state = facRead(FOOD_CALC_STATE_KEY);
  if(!targets.length){ body.innerHTML = '<p class="badge-note">'+T("food_calc_no_target", "現在、認証マスターの目標数が設定されている料理がありません。")+'</p>'; return; }
  var food = targets.filter(function(f){ return f.name === state.foodName; })[0] || targets[0];
  var made = (state.foodName === food.name && state.madeCount != null) ? state.madeCount : 0;
  body.innerHTML =
      '<label class="fac-label" for="facFood">'+T("food_calc_select_label", "料理")+'</label>'
    + '<select class="fac-select" id="facFood">'+targets.map(function(f){ return '<option value="'+escHTML(f.name)+'"'+(f.id === food.id ? " selected" : "")+'>'+escHTML(NM(f))+'</option>'; }).join("")+'</select>'
    + '<label class="fac-label" for="facMade">'+T("food_calc_made_label", "現在作成済み")+'</label>'
    + '<input class="fac-input" id="facMade" type="number" min="0" inputmode="numeric" value="'+made+'">'
    + '<div id="facResult"></div>';
  document.getElementById("facFood").addEventListener("change", function(e){ facWrite(FOOD_CALC_STATE_KEY, { foodName: e.target.value, madeCount: 0 }); renderAuthCalc(); });
  document.getElementById("facMade").addEventListener("input", function(e){
    var v = parseInt(e.target.value, 10) || 0;
    facWrite(FOOD_CALC_STATE_KEY, { foodName: food.name, madeCount: v });
    renderAuthCalcResult(food, v);
  });
  renderAuthCalcResult(food, made);
}
function renderAuthCalcResult(food, made){
  var area = document.getElementById("facResult"); if(!area) return;
  var r = calcAuthProgress(food, made);
  var prog = '<div class="fac-progress">'
    + '<div><span class="fac-plabel">'+T("food_calc_target_label", "認証マスター")+'</span><b class="num">'+facNum(r.target)+'</b><small>'+T("food_calc_dish_unit", "個")+'</small></div>'
    + '<div class="rem"><span class="fac-plabel">'+T("food_calc_remaining_label", "残り")+'</span><b class="num">'+facNum(r.remaining)+'</b><small>'+T("food_calc_dish_unit", "個")+'</small></div>'
    + '</div>';
  if(!r.materials.length){ area.innerHTML = prog + '<p class="badge-note">'+T("food_calc_no_materials", "この料理には計算対象の素材がありません。")+'</p>'; return; }
  area.innerHTML = prog
    + '<div class="fac-sec">'+T("food_calc_inventory_title", "所持素材数")+'</div>'
    + r.materials.map(function(m){
        return '<div class="fac-row">'+facImg(m.image, "fac-img")+'<span class="fac-name">'+escHTML(m.name)+'</span>'
          + '<input class="fac-input fac-have" type="number" min="0" inputmode="numeric" data-mat="'+encodeURIComponent(m.key)+'" value="'+m.have+'" aria-label="'+escHTML(m.name)+' '+T("food_calc_have_label", "所持")+'"></div>';
      }).join("")
    + '<div class="fac-sec">'+T("food_calc_shortage_title", "不足素材")+'</div>'
    + '<div id="facShort"></div>';
  area.querySelectorAll(".fac-have").forEach(function(inp){
    inp.addEventListener("input", function(e){ setInventoryQty(decodeURIComponent(e.target.getAttribute("data-mat")), parseInt(e.target.value, 10) || 0); refreshAuthCalcShort(food); });
  });
  refreshAuthCalcShort(food);
}
function refreshAuthCalcShort(food){
  var list = document.getElementById("facShort"); if(!list) return;
  var mi = document.getElementById("facMade"), made = mi ? (parseInt(mi.value, 10) || 0) : 0;
  var r = calcAuthProgress(food, made);
  list.innerHTML = r.materials.map(function(m){
    var bd = "";
    if(m.breakdownOn && m.breakdown){
      if(m.breakdown.isFreeform){
        bd = '<div class="fac-bd">' + m.breakdown.parts.map(function(x){
          var mk = encodeURIComponent(m.key);
          return '<div class="fac-free" data-idx="'+x.index+'">'
            + '<input class="fac-input" type="text" data-mat="'+mk+'" data-field="name" placeholder="'+T("food_calc_freeform_name_placeholder", "素材名")+'" value="'+escHTML(x.name)+'">'
            + '<input class="fac-input" type="number" min="0" inputmode="numeric" data-mat="'+mk+'" data-field="qty" placeholder="'+T("food_calc_freeform_qty_placeholder", "個数/1個")+'" value="'+x.qty+'">'
            + '<input class="fac-input" type="number" min="0" inputmode="numeric" data-mat="'+mk+'" data-field="have" placeholder="'+T("food_calc_freeform_have_placeholder", "所持")+'" value="'+x.have+'">'
            + '<button type="button" class="fac-del" data-mat="'+mk+'" data-del="'+x.index+'" aria-label="'+T("nu_b473ce38df", "閉じる")+'">✕</button></div>';
        }).join("") + '<button type="button" class="fac-add" data-mat="'+encodeURIComponent(m.key)+'">＋ '+T("food_calc_freeform_add", "素材を追加")+'</button></div>';
      } else if(m.breakdown.parts.length){
        bd = '<div class="fac-bd">' + m.breakdown.parts.map(function(x){
          return '<div class="fac-srow'+(x.short <= 0 ? " ok" : "")+'">'+facImg(x.image, "fac-img sm")+'<span class="fac-name">'+escHTML(x.name)
            + '<small>'+T("food_calc_need_label", "必要")+facNum(x.need)+'　'+T("food_calc_have_label", "所持")+facNum(x.have)+'</small></span>'+facShortTag(x.short)+'</div>';
        }).join("") + '</div>';
      } else bd = '<div class="fac-bd"><p class="badge-note">'+T("food_calc_breakdown_no_recipe", "レシピが見つかりませんでした")+'</p></div>';
    }
    return '<div class="fac-item">'
      + '<div class="fac-srow'+(m.short <= 0 ? " ok" : "")+'">'+facImg(m.image, "fac-img")+'<span class="fac-name">'+escHTML(m.name)
      +   '<small>'+T("food_calc_need_label", "必要")+facNum(m.need)+'　'+T("food_calc_have_label", "所持")+facNum(m.have)+'</small></span>'+facShortTag(m.short)+'</div>'
      + (m.breakdownAvailable ? '<label class="fac-toggle"><input type="checkbox" data-bd="'+encodeURIComponent(m.key)+'"'+(m.breakdownOn ? " checked" : "")+'><span>'+T("food_calc_breakdown_label", "分解して計算")+'</span></label>' : '')
      + bd + '</div>';
  }).join("");
  list.querySelectorAll("[data-bd]").forEach(function(cb){ cb.addEventListener("change", function(e){ setBreakdownOn(food.name, decodeURIComponent(e.target.getAttribute("data-bd")), e.target.checked); refreshAuthCalcShort(food); }); });
  list.querySelectorAll(".fac-free [data-field]").forEach(function(inp){
    inp.addEventListener("input", function(e){
      var key = decodeURIComponent(e.target.getAttribute("data-mat")), field = e.target.getAttribute("data-field");
      var idx = parseInt(e.target.closest(".fac-free").getAttribute("data-idx"), 10);
      var parts = getFreeformParts(food.name, key);
      if(!parts[idx]) parts[idx] = { name: "", qty: 0, have: 0 };
      if(field === "name") parts[idx].name = e.target.value; else parts[idx][field] = parseInt(e.target.value, 10) || 0;
      setFreeformParts(food.name, key, parts);
      // 名前の入力中は書きなおさない（入力の場所がずれないように。今のページと同じ）
      if(field !== "name") refreshAuthCalcShort(food);
    });
  });
  list.querySelectorAll(".fac-add").forEach(function(b){ b.addEventListener("click", function(){ var key = decodeURIComponent(b.getAttribute("data-mat")), parts = getFreeformParts(food.name, key); parts.push({ name: "", qty: 0, have: 0 }); setFreeformParts(food.name, key, parts); refreshAuthCalcShort(food); }); });
  list.querySelectorAll(".fac-del").forEach(function(b){ b.addEventListener("click", function(){ var key = decodeURIComponent(b.getAttribute("data-mat")), parts = getFreeformParts(food.name, key); parts.splice(parseInt(b.getAttribute("data-del"), 10), 1); setFreeformParts(food.name, key, parts); refreshAuthCalcShort(food); }); });
}

/* ---------- 図鑑ページ（生き物＋料理・園芸・雪像・砂像・かぼちゃ・貝殻を統一） ---------- */
var zukanCat = "fish";
var filters = { location: null, q: "", uncomp: false, unauth: false, sort: "book" };

function zukanTabLabel(k){ return CATALOG_META[k].noun; }
function zukanHasLocation(k){ return k !== "food" && k !== "crop" && k !== "flower"; }
function zukanActiveFilterCount(){ return (filters.location ? 1 : 0) + (filters.uncomp ? 1 : 0) + (filters.unauth ? 1 : 0); }
function zukanFilteredList(){
  var list = (CATALOG[zukanCat] || []).slice();
  if(zukanHasLocation(zukanCat) && filters.location) list = list.filter(function(x){ return x.location === filters.location; });
  if(filters.q) list = list.filter(function(x){ return nameHit(x, filters.q); });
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
  +     ('<h1 class="ph-title">'+T("nu_433459b7e6",'はとぴ図鑑')+'</h1>')
  +     ('<p class="ph-sub">'+T("nu_35dc55b047",'生き物・料理・園芸・雪像・砂像・かぼちゃ・貝殻をまとめて検索、絞り込みできます。')+'</p>')+helpBtn()
  +   '</div>'
  +   '<div class="ph-deco">'+birdDecoSvg()+'</div>'
  + '</div></div>'
  + '<div class="wrap">'
  +   ('<div class="subcats" role="tablist" aria-label="'+T("nu_f8cee83c5f",'カテゴリ')+'">')
  +     CATALOG_ORDER.map(function(k){
          return '<button role="tab" aria-selected="'+(zukanCat===k)+'" data-zukan-cat="'+k+'">'+gicon(CATALOG_META[k].genre)+' '+zukanTabLabel(k)+'</button>';
        }).join("")
  +   '</div>'
  +   '<div class="toolbar">'
  +     '<div class="searchrow">'
  +       '<label class="searchbox">'+searchIcon()+'<input type="search" id="zukanSearch" placeholder="'+CATALOG_META[zukanCat].search+('" aria-label="'+T("nu_search",'検索')+'" value="')+filters.q+'"></label>'
  +       '<button class="fbtn" id="openFilter">'+filterIcon()+('<span>'+T("nu_c32b481d2a",'絞り込み')+'</span>')+(zukanActiveFilterCount()?'<span class="fbadge">'+zukanActiveFilterCount()+'</span>':'')+'</button>'
  +     '</div>'
  +     (zukanCat === "food" ? '<button type="button" class="fac-open" id="openAuthCalc">'+trophyIcon()+'<span>'+T("food_calc_open", "認証マスター計算")+'</span></button>' : '')
  +     '<div class="factive" id="zukanChips">'+renderActiveChips()+'</div>'
  +     ('<div class="metarow"><span><b class="num" id="zukanCount">0</b> '+T("nu_fed3e1986a",'件')+'</span>')
  +       ('<select aria-label="'+T("nu_a4d05dbf9f",'並び替え')+'" id="zukanSort"><option value="book">'+T("nu_c69c79ad18",'図鑑番号順')+'</option><option value="level">'+T("nu_97d1f07185",'レベル順')+'</option><option value="price">'+T("nu_46c9c59f48",'売値順')+'</option></select></div>')
  +   '</div>'
  +   '<div class="tile-grid" id="fishGrid"></div>'
  +   '<div id="zukanEnded"></div>'
  + '</div>';
  document.getElementById("page").innerHTML = html;
  document.getElementById("zukanSort").value = filters.sort;
  var facBtn = document.getElementById("openAuthCalc"); if(facBtn) facBtn.addEventListener("click", openAuthCalc);

  var grid = document.getElementById("fishGrid");
  var endedBox = document.getElementById("zukanEnded");
  function draw(){
    var filtered = zukanFilteredList();
    var active = filtered.filter(function(x){ return !x.ended; });
    var ended = filtered.filter(function(x){ return x.ended; });
    document.getElementById("zukanCount").textContent = filtered.length;
    grid.innerHTML = active.length ? tilesHTML(zukanCat, active) : (ended.length ? "" : ('<p class="badge-note" style="grid-column:1/-1;text-align:center;">'+T("nu_639209a4db",'該当するものがありません')+'</p>'));
    animateTiles(grid);
    bindCatalogGrid(grid);
    endedBox.innerHTML = ended.length
      ? ('<div class="zukan-sec">'+T("nu_051c7206cf",'終了したシーズン・フェス限定')+'</div><p class="zukan-sec-note">'+T("nu_072e60f210",'現在このシーズン・フェスは終了しています')+'</p><div class="tile-grid" id="zukanEndedGrid">')+tilesHTML(zukanCat, ended)+'</div>'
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
}

function renderActiveChips(){
  var chips = [];
  if(filters.location) chips.push(('<span class="chip">'+T("nu_9a6508a498",'出現場所：'))+escHTML(LOC(filters.location))+('<button aria-label="'+T("nu_d7cb8c3703",'解除')+'" data-clear="location">✕</button></span>'));
  if(filters.uncomp) chips.push(('<span class="chip">'+T("nu_390e311bf9",'未コンプのみ')+'<button aria-label="'+T("nu_5614809c35",'解除')+'" data-clear="uncomp">✕</button></span>'));
  if(filters.unauth) chips.push(('<span class="chip">'+T("nu_9aaf45cafe",'未認証のみ')+'<button aria-label="'+T("nu_e5e42b80e6",'解除')+'" data-clear="unauth">✕</button></span>'));
  if(!chips.length) return "";
  return chips.join("") + ('<span class="chip reset">'+T("nu_7aaa399679",'すべて解除')+'</span>');
}


function toggleRecord(id, kind){
  records[id] = records[id] || {};
  records[id][kind] = !records[id][kind];
  saveRecord(id);
  var justSet = records[id][kind];
  var sel = '.rec[data-id="'+id+'"][data-kind="'+kind+'"], .rec-vert[data-id="'+id+'"][data-kind="'+kind+'"], .check-btn[data-id="'+id+'"][data-kind="'+kind+'"], .auth-btn[data-id="'+id+'"][data-kind="'+kind+'"]';
  document.querySelectorAll(sel).forEach(function(btn){
    btn.setAttribute("aria-pressed", justSet);
    btn.classList.toggle("checked", justSet);
    if(btn.classList.contains("auth-btn")) btn.innerHTML = medalIcon(justSet);
    else if(btn.classList.contains("check-btn")) btn.innerHTML = starIcon(justSet);
    else if(btn.classList.contains("rec-auth")) btn.innerHTML = medalIcon(justSet, 18)+('<span>'+T("nu_7a7c57b2f3",'認証マスター')+'</span>');
    var card = btn.closest(".card, .titem");
    if(card){
      card.classList.toggle("is-comp", !!records[id].comp);
      card.classList.toggle("is-auth", !!records[id].auth);
    }
  });
  if(justSet){
    requestAnimationFrame(function(){
      document.querySelectorAll(sel).forEach(function(btn){
        btn.classList.add("just-set"); setTimeout(function(){ btn.classList.remove("just-set"); }, 550);
      });
    });
    toast(T("nu_toast_marked", "{what}にしました", {what: (kind==="comp"?T("nu_949154bb05","コンプ済み"):T("nu_7a7c57b2f3","認証マスター"))}));
  }
  if(document.getElementById("detailSheet").classList.contains("show")) renderDetailRecordButtons(id);
}

function renderFilterSheet(){
  var locs = zukanHasLocation(zukanCat) ? Array.from(new Set((CATALOG[zukanCat]||[]).map(function(f){ return f.location; }))) : [];
  document.getElementById("filterBody").innerHTML =
    ('<div class="fgroup"><h3>'+T("nu_0336f3dc9c",'記録')+'</h3><div class="fchips">')
      + '<button class="fchip" data-flag="uncomp" aria-pressed="'+filters.uncomp+(('">'+T("nu_cffa14b431",'未コンプのみ'))+'</button>')
      + '<button class="fchip" data-flag="unauth" aria-pressed="'+filters.unauth+(('">'+T("nu_de2801627f",'未認証のみ'))+'</button>')
    + '</div></div>'
    + (locs.length ? ('<div class="fgroup"><h3>'+T("nu_288bddffcf",'出現場所')+'</h3><div class="fchips">')
      + locs.map(function(l){ return '<button class="fchip" data-loc="'+l+'" aria-pressed="'+(filters.location===l)+'">'+escHTML(LOC(l))+'</button>'; }).join("")
    + '</div></div>' : '');
  document.querySelectorAll('[data-loc]').forEach(function(b){
    b.addEventListener("click", function(){
      filters.location = (filters.location === b.getAttribute("data-loc")) ? null : b.getAttribute("data-loc");
      renderFilterSheet();
    });
  });
  document.querySelectorAll('[data-flag]').forEach(function(b){
    b.addEventListener("click", function(){ var k = b.getAttribute("data-flag"); filters[k] = !filters[k]; renderFilterSheet(); });
  });
  document.getElementById("filterApply").textContent = T("nu_show_n", "{n}件を表示", {n: zukanFilteredList().length});
}
document.getElementById("filterReset").addEventListener("click", function(){ filters.location = null; filters.uncomp = false; filters.unauth = false; renderFilterSheet(); });
document.getElementById("filterApply").addEventListener("click", function(){ closeSheet(); renderZukan(); });

function renderDetailRecordButtons(id){
  var rec = records[id] || {};
  var el = document.getElementById("detailRecs");
  if(!el) return;
  el.innerHTML =
    '<button class="rec lg rec-comp" data-id="'+id+'" data-kind="comp" aria-pressed="'+(!!rec.comp)+'">'+starIcon(rec.comp)+('<span>'+T("nu_9fd0492b12",'コンプ')+'</span></button>')
    + '<button class="rec lg rec-auth" data-id="'+id+'" data-kind="auth" aria-pressed="'+(!!rec.auth)+'">'+medalIcon(rec.auth, 18)+('<span>'+T("nu_7a7c57b2f3",'認証マスター')+'</span></button>');
  el.querySelectorAll(".rec").forEach(function(btn){
    btn.addEventListener("click", function(){ toggleRecord(btn.getAttribute("data-id"), btn.getAttribute("data-kind")); });
  });
}

/* ---------- ホーム ---------- */
function birdDecoSvg(){
  return '<img src="'+BRAND_ICON+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;border:3px solid color-mix(in srgb, var(--on-sky) 55%, transparent);box-shadow:0 6px 16px rgba(0,0,0,.18);">';
}
function homeHero(){
  return '<div class="hero"><img class="hero-bgicon" src="'+BRAND_ICON+'" alt="">'
    + '<div class="wrap hero-inner">'
    +   '<p class="eyebrow">Hatopi Dex</p>'
    +   ('<h1>'+T("nu_433459b7e6",'はとぴ図鑑')+'</h1>')
    +   ('<span class="sec-ribbon">'+T("nu_65f2660cae",'今日出会える生き物を見つけよう')+'</span>')
    +   helpBtn()
    + '</div></div>';
}
function featherIconStatic(){ return '<svg viewBox="0 0 24 24" fill="currentColor" style="width:12px;height:12px;display:inline;vertical-align:-1px;"><path d="M19 5c-5 0-11 2-13 10-.4 1.6 1 3 2.6 2.6C16.5 15.6 19 10 19 5z"/></svg>'; }
function renderHome(){
  var jp = jstNowParts();
  var ny = jp.y, nm = jp.m, nd = jp.d, nh = jp.h;
  var todayKey = dateKeyOf(ny, nm, nd);
  var curWin = nh < 6 ? 0 : nh < 12 ? 1 : nh < 18 ? 2 : 3;
  var curWeatherName = dayWindowWeatherName(ny, nm, nd, curWin);
  var nextWin = (curWin + 1) % 4;
  var nextDate = curWin === 3 ? new Date(Date.UTC(ny, nm, nd + 1)) : new Date(Date.UTC(ny, nm, nd));
  var nextWeatherName = dayWindowWeatherName(nextDate.getUTCFullYear(), nextDate.getUTCMonth(), nextDate.getUTCDate(), nextWin);
  var html = homeHero()
  + '<div class="wrap">'
  +   ('<div class="sectitle"><h2>'+T("nu_d3ed7312f0",'今日の天気と場所')+'</h2></div>')
  +   '<div class="today-card rv">'
  +     '<div class="srv-row"><span class="srv-clock" id="srvClock">'+serverClockText()+'</span>'+serverSelectHTML("srvSel")+'</div>'
  +     '<div class="weather-compact">'
  +       ('<div class="wc-col"><span class="wc-label">'+T("nu_2f6d0df025",'今の天気')+'</span><span class="wc-val">')+weatherIconHTMLByName(curWeatherName,18,nh)+W(curWeatherName)+'</span></div>'
  +       ('<div class="wc-col"><span class="wc-label">'+T("nu_d0c1eeccb5",'次の天気')+'</span><span class="wc-val">')+weatherIconHTMLByName(nextWeatherName,18,WINDOW_REP_HOUR[nextWin])+W(nextWeatherName)+'</span></div>'
  +     '</div>'
  +     '<div class="today-hourstrip">'+todayHourChipsHTML(jp)+'</div>'
  +     '<div class="spot-cols">'
  +       '<div class="spot-col"><div class="spot-circle">'+weatherImg("hotaruishi",56)+'</div><div class="spot-addr">'+escHTML(SPOT(realSpotLabel("hotaru",todayKey)))+'</div></div>'
  +       '<div class="spot-col"><div class="spot-circle">'+weatherImg("oku",56)+'</div><div class="spot-addr">'+escHTML(SPOT(realSpotLabel("oak",todayKey)))+'</div></div>'
  +     '</div>'
  +     '<div class="today-actions">'
  +       ('<button class="spot-btn" id="openTasksBtn">'+T("nu_0bd262a660",'今日やること')+'<wbr>'+T("nu_675b43f53e",'リスト')+'</button>')
  +       ('<button class="spot-btn" id="openUpcomingBtn">'+T("nu_62f43bcc0b",'もうすぐ')+'<wbr>'+T("nu_9162449ace",'始まるもの')+'</button>')
  +       ('<button class="spot-btn" id="openExpiringBtn">'+T("nu_e33c214f17",'終了が')+'<wbr>'+T("nu_d8a46f41f7",'近いもの')+'</button>')
  +     '</div>'
  +   '</div>'
  +   homeGardenHTML()
  +   ('<div class="sectitle"><h2>'+T("nu_340ba3962c",'カレンダー')+'</h2></div>')
  +   '<div class="cal-card rv" id="calCard"></div>'
  +   ('<div class="sectitle"><h2>'+T("nu_3be156a58a",'いま出現中（'))+W(curWeatherName)+T("nu_6ddb737e5e",'・')+srvZone(ZONE_BY_WINDOW[curWin])+(T("nu_76f984e78f",'）')+'</h2><a class="now-more" href="#zukan">'+T("nu_55675569a2",'もっと見る →')+'</a></div>')
  +   '<div class="now-strip rv" id="nowStrip"></div>'
  +   ('<div class="sectitle"><h2>'+T("nu_22ae3de486",'記録の進み具合')+'</h2></div>')
  +   homeProgressHTML()
  +   ('<div class="sectitle"><h2>'+T("nu_7c390bbfed",'お知らせ')+'</h2></div>')
  +   homeNoticesHTML()
  +   ('<div class="sectitle"><h2>'+T("nu_158c0fdd23",'図鑑と一覧')+'</h2></div>')
  +   '<div class="tiles rv">'
  +     tile(GENRE_IMG.fish,T("nu_4d972db7f0","図鑑"),"var(--acc)","zukan") + tile(GENRE_IMG.food,T("nu_ec1a0f3ce2","料理"),"var(--acc2)","foods") + tile(GENRE_IMG.crop,T("nu_2f4222a97b","園芸"),"var(--gold-fill)","garden") + tile(TILE_IMG.pet,T("nu_36833e1cd9","ペット"),"var(--acc)","pet")
  +     tile(TILE_IMG.achievements,T("nu_a6b66452a3","実績"),"var(--gold-fill)","achievements") + tile(TILE_IMG.shop,T("nu_e85e1ca1a5","商店"),"var(--acc2)","shop") + tile(TILE_IMG.codes,T("nu_fde3d2cc2b","コード"),"var(--acc)","codes") + tile(TILE_IMG.events,T("nu_23a5204972","イベント"),"var(--acc2)","events")
  +   '</div>'
  + '</div>';
  document.getElementById("page").innerHTML = html;
  Array.prototype.forEach.call(document.querySelectorAll(".wrap > .rv"), function(el,i){ el.style.animationDelay=(i*40)+"ms"; });
  document.getElementById("openTasksBtn").addEventListener("click", openTasksSheet);
  document.getElementById("openExpiringBtn").addEventListener("click", openExpiringSheet);
  document.getElementById("openUpcomingBtn").addEventListener("click", openUpcomingSheet);
  document.getElementById("srvSel").addEventListener("change", function(e){ setServer(e.target.value); });
  renderCalendar();
  var nowResults = nowAppearingAll(curWeatherName, ZONE_BY_WINDOW[curWin]).slice(0, 12);
  var strip = document.getElementById("nowStrip");
  strip.innerHTML = nowResults.map(function(r){ return catalogCardHTML(r.catKey, r.item); }).join("");
  bindCatalogGrid(strip);
}
// 実サイトの出現判定（js/main.js のrender()）と同じ考え方：天気を粗いカテゴリ（晴れ/雨/虹）に
// 丸めて、出現時間帯（0-6/6-12/12-18/18-0）と合わせて絞り込む。デモの生き物データは全件が
// 全天気・終日のため今は常に全件ヒットするが、本サイト反映時にそのまま使えるようにしてある
var WEATHER_DEX_CATEGORY = {
  "晴れ":"晴れ", "雨":"雨", "くもり":"晴れ", "小雨":"雨", "大雨":"雨", "豪雨":"雨", "天気雨":"雨", "月雨":"雨",
  "虹":"虹", "月虹":"虹",
  "流星雨":"晴れ", "流星雨1":"晴れ", "流星雨2":"晴れ", "流星雨3":"晴れ",
  "オーロラ":"晴れ", "オーロラ1":"晴れ", "オーロラ2":"晴れ", "オーロラ3":"晴れ",
  "弱い雪":"雨", "大雪":"雨", "豪雪":"雨", "猛暑":"晴れ", "花吹雪":"晴れ", "雪":"雨"
};
var ZONE_BY_WINDOW = ["0-6","6-12","12-18","18-0"];
function weatherImg(key, size){
  return '<img src="'+TODAY_IMG[key]+'" alt="" style="width:'+size+'px;height:'+size+'px;vertical-align:middle;">';
}
function gicon(key, size){
  return '<img class="gico" src="'+GENRE_IMG[key]+'" alt=""'+(size?' style="width:'+size+'px;height:'+size+'px;"':'')+'>';
}
var TODAY_HOUR_LABELS = [T("nu_4c49a5ba25","今"),T("nu_f2494c5cfd","1時間後"),T("nu_68808ec7db","2時間後"),T("nu_916d7e3c8d","3時間後"),T("nu_7023cf2be0","4時間後"),T("nu_4b4299d3b2","5時間後")];
function todayHourChipsHTML(jp){
  var html = "";
  for(var i=0;i<6;i++){
    var dt = new Date(Date.UTC(jp.y, jp.m, jp.d, jp.h+i));
    var wname = dayHourWeatherName(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), dt.getUTCHours());
    html += '<div class="today-hourchip">'+weatherIconHTMLByName(wname,20,dt.getUTCHours())+'<span>'+TODAY_HOUR_LABELS[i]+'</span><span>'+W(wname)+'</span></div>';
  }
  return html;
}
// 「図鑑と一覧」のタイル用アイコン（ゲーム内の画像。図鑑・料理・園芸はジャンルアイコンと同じもの）
var TILE_IMG = {"pet":"images/new-ui/tile-img/pet.webp","achievements":"images/new-ui/tile-img/achievements.webp","shop":"images/new-ui/tile-img/shop.webp","codes":"images/new-ui/tile-img/codes.webp","events":"images/new-ui/tile-img/events.webp","gacha":"images/new-ui/tile-img/gacha.webp"};
// ギフトコード＝ゲーム内のイベント画面のギフトボタン、イベント＝右上アイコン群の星（右から6番目）、ガチャ＝右上アイコン群のギフトハウス（右から3番目）。いずれもゲーム画面から切り抜いたもの
function evKindIcon(kind, size){ var s = size || 20; var src = kind === "gacha" ? TILE_IMG.gacha : kind === "code" ? TILE_IMG.codes : TILE_IMG.events; return '<img class="ev-kind-ico" src="'+src+'" alt="" style="width:'+s+'px;height:'+s+'px;object-fit:contain;">'; }
function tile(img, label, color, hash){
  return '<a class="tile" href="#'+hash+'"><span class="orb" style="background:'+color+'"></span><img class="tile-ico" src="'+img+'" alt="">'+label+'</a>';
}

/* ---------- 今日やることリスト（実データ：js/data-daily-tasks.js から転記） ----------
   本サイトの renderDailyTasks() と同じ考え方：時刻はすべてJST基準。
   毎日更新系は6:00〜翌5:59を1日として曜日を判定し、チェックはその更新サイクル中だけ有効 */
var DAILY_QUESTS = (HD && HD.dailyQuests) || [];
var DAILY_UPDATES = (HD && HD.dailyUpdates) || [];
/* ---------- 終了が近いもの（実データ：js/data-events.js・js/data-codes.js から転記） ----------
   本サイトの getEndingSoonItems() と同じく、イベント終了日・アイテム交換期限・ギフトコード期限を集める。
   試作では終了1週間前（7日以内）になったものだけを表示し、3日以内のものは色を変えて強調する */
var REAL_EVENTS = (HD && HD.realEvents) || [];
var REAL_CODES = (HD && HD.codes) || [];
function parseJstStr(str){
  if(!str) return null;
  var parts = str.split(" "), ymd = parts[0].split("-").map(Number), hm = parts[1] ? parts[1].split(":").map(Number) : [0,0];
  return new Date(Date.UTC(ymd[0], ymd[1]-1, ymd[2], hm[0]-9, hm[1]));
}
// ホーム「記録の進み具合」：保存されている記録（records）と実カタログ件数から計算
/* 記録の進み具合：★5（コンプ）と認証マスターをタブで切りかえ、カテゴリ（魚・虫・野鳥・砂像・雪像・貝殻・かぼちゃ・料理・作物・花）ごとに出す。
   認証マスターは、認証の無い品目（auth:false）を数に入れない */
var PROG_KIND_KEY = S.UI_KEYS.homeProgKind;
function progStat(keys, kind){
  var done = 0, total = 0;
  keys.forEach(function(k){ (CATALOG[k]||[]).forEach(function(it){
    if(kind === "auth" && it.auth === false) return;
    total++; if(records[it.id] && records[it.id][kind]) done++;
  }); });
  return { done:done, total:total, pct: total ? Math.round(done * 100 / total) : 0 };
}
function homeProgressHTML(){
  var kind = lsGet(PROG_KIND_KEY, "comp") === "auth" ? "auth" : "comp";
  var all = progStat(CATALOG_ORDER, kind);
  var rows = CATALOG_ORDER.map(function(k){ return [CATALOG_META[k].noun, k, progStat([k], kind)]; }).filter(function(r){ return r[2].total > 0; });
  return '<div class="progress-card rv" id="homeProg">'
    + ('<div class="seg even sub" role="tablist" aria-label="'+T("nu_ca2680b191",'記録の種類')+'">')
    +   '<button role="tab" data-prog-kind="comp" aria-selected="'+(kind==="comp")+(('">'+T("nu_9fe8e93228",'★5（コンプ）'))+'</button>')
    +   '<button role="tab" data-prog-kind="auth" aria-selected="'+(kind==="auth")+'">'+medalIcon(true, 16)+(T("nu_7a7c57b2f3",'認証マスター')+'</button>')
    + '</div>'
    + '<div class="progress-row">'
    +   '<div class="ring'+(kind==="auth"?" is-auth":"")+'" style="--pct:'+all.pct+'"><div class="ring-in"><b>'+all.pct+'%</b><span>'+all.done+' / '+all.total+'</span></div></div>'
    +   '<div class="meters">'
    +   rows.map(function(r){
          return '<a class="meter-row" href="#zukan" data-prog-cat="'+r[1]+'"><span class="label">'+gicon(CATALOG_META[r[1]].genre)+r[0]+'</span><div class="meter'+(kind==="auth"?" is-auth":"")+'"><i style="width:'+r[2].pct+'%"></i></div><span class="val">'+r[2].done+'<small>/'+r[2].total+'</small></span></a>';
        }).join("")
    +   '</div>'
    + '</div>'
    + '<p class="badge-note" style="padding-top:8px;">'+(kind==="comp" ? T("nu_03274f75eb","図鑑で★（★5・コンプ）を付けた数です。") : T("nu_7fd7a2c880","図鑑でメダル（認証マスター）を付けた数です。認証の無いものは数に入れていません。"))+'</p>'
  + '</div>';
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-prog-kind]");
  if(b){
    lsSet(PROG_KIND_KEY, b.getAttribute("data-prog-kind"));
    var box = document.getElementById("homeProg");
    if(box){ var t = document.createElement("div"); t.innerHTML = homeProgressHTML(); var n = t.firstChild; n.classList.add("in"); box.replaceWith(n); }
    return;
  }
  var c = e.target.closest && e.target.closest("[data-prog-cat]");
  if(c){
    var k = c.getAttribute("data-prog-cat");
    e.preventDefault();
    if(k === "food") goRoute("foods");
    else if(k === "crop" || k === "flower"){ zukanCat = k; if(routeKey() === "zukan") renderZukan(); else goRoute("zukan"); }
    else { zukanCat = k; if(routeKey() === "zukan") renderZukan(); else goRoute("zukan"); }
  }
});
// ホーム「お知らせ」：有効なギフトコードと開催中のイベント・ガチャから生成
function homeNoticesHTML(){
  var now = Date.now(), rows = [];
  function leftPill(d){
    if(!d) return ('<span class="pill">'+T("nu_7e29fad566",'期限なし')+'</span>');
    var left = Math.ceil((d.getTime() - now) / 86400000);
    return '<span class="pill'+(left <= 7 ? " warn" : "")+('">'+T("nu_62c7c92ef4",'あと'))+left+(T("nu_107db4fcf4",'日')+'</span>');
  }
  REAL_CODES.filter(function(c){
    if(c.active === false) return false;
    var ex = parseJstStr(c.expiry);
    return !ex || ex.getTime() > now;
  }).slice(-2).reverse().forEach(function(c){
    rows.push('<a class="notice" href="#codes" style="text-decoration:none;color:inherit;"><span class="dot code-ico">'+giftIcon(20)+('</span><div><div class="t1">'+T("nu_f893b4e3a8",'ギフトコード')+' ')+escHTML(c.code)+'</div><div class="t2">'+codeReward(c.reward)+'</div></div>'+leftPill(parseJstStr(c.expiry))+'</a>');
  });
  REAL_EVENTS.filter(function(ev){
    var st = parseJstStr(ev.start), en = parseJstStr(ev.end);
    return st && st.getTime() <= now && (!en || en.getTime() > now);
  }).sort(function(a, b){ return (parseJstStr(a.end)||Infinity) - (parseJstStr(b.end)||Infinity); }).slice(0, 3).forEach(function(ev){
    var gacha = ev.category === "gacha";
    rows.push('<a class="notice" href="#events" style="text-decoration:none;color:inherit;"><span class="dot">'+evKindIcon(gacha ? "gacha" : "event", 22)+'</span><div><div class="t1">'+escHTML(ev.name)+('</div><div class="t2">'+T("nu_bd5f0b0529",'開催中の'))+(gacha?T("nu_7832d92747","ガチャ"):T("nu_068045853c","イベント"))+'</div></div>'+leftPill(parseJstStr(ev.end))+'</a>');
  });
  if(!rows.length) return ('<p class="badge-note rv">'+T("nu_06dcb9b687",'現在のお知らせはありません。')+'</p>');
  return '<div class="notice-row rv">'+rows.join("")+('<a class="now-more" href="#events" style="align-self:flex-end;">'+T("nu_0e43f09971",'イベント・コードをすべて見る →')+'</a></div>');
}
function endingItems(withinDays){
  var now = Date.now(), out = [];
  function push(type, name, sub, str){
    var d = parseJstStr(str);
    if(!d) return;
    var left = (d.getTime() - now) / 86400000;
    if(left > 0 && left <= withinDays) out.push({ type:type, name:name, sub:sub, deadline:d, raw:str, daysLeft:Math.ceil(left) });
  }
  REAL_EVENTS.forEach(function(ev){
    var st = parseJstStr(ev.start);
    if(st && st.getTime() > now) return; // まだ始まっていないイベントは「終了が近い」に含めない
    var kind = ev.category === "gacha" ? T("nu_90944ca037","ガチャ") : T("nu_c1afe62772","イベント");
    push(ev.category, ev.name, kind+T("nu_977ffeaa58","終了"), ev.end);
    push(ev.category, ev.name, T("nu_aae809a89a","交換期限"), ev.exchangeEnd);
  });
  REAL_CODES.forEach(function(c){
    if(c.active === false) return;
    push("code", T("nu_f893b4e3a8x","ギフトコード ")+c.code, T("nu_f1b91f7645","コード期限（")+codeReward(c.reward)+T("nu_14c5b307f1","）"), c.expiry);
  });
  return out.sort(function(a,b){ return a.deadline - b.deadline; });
}
function endingRowHTML(it){
  var icon = it.type === "code" ? '<span class="code-ico">'+giftIcon(20)+'</span>' : it.type === "gacha" ? evKindIcon("gacha", 22) : evKindIcon("event", 22);
  var md = it.raw.split(" ")[0].split("-"), tm = it.raw.split(" ")[1];
  var when = Number(md[1])+"/"+Number(md[2])+(tm ? " "+tm : "")+T("nu_83a5a94e7d"," まで");
  var warn = it.daysLeft <= 3;
  return '<div class="list-row">'
    + '<span class="ico">'+icon+'</span>'
    + '<span class="main"><div class="t1">'+it.name+'</div><div class="t2">'+it.sub+T("nu_9d8b58f7a8",' ・ ')+when+'</div></span>'
    + '<span class="pill" style="flex-shrink:0;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;background:'+(warn?'color-mix(in srgb, var(--acc2) 18%, var(--paper2))':'var(--paper2)')+';color:'+(warn?'var(--acc2)':'var(--ink2)')+(';">'+T("nu_e1872cc23b",'あと'))+it.daysLeft+(T("nu_77ed8406a2",'日')+'</span>')
  + '</div>';
}
function openExpiringSheet(){
  var soon = endingItems(7);
  document.getElementById("infoHeadLabel").textContent = T("nu_440aaea5e9","終了が近いもの");
  document.getElementById("infoBody").innerHTML =
    ('<div class="tsec-title"><span>'+T("nu_8f0fb04ed9",'もうすぐ終わるもの')+'</span><span class="tsec-right">'+T("nu_956cf99a9b",'終了1週間前から表示')+'</span></div>')
    + (soon.length ? '<div class="list-stack">'+soon.map(endingRowHTML).join("")+'</div>' : ('<p class="badge-note" style="padding-top:8px;">'+T("nu_9ef2708752",'1週間以内に終わるものはありません。')+'</p>'));
  openSheet(document.getElementById("infoSheet"));
}
/* もうすぐ始まるもの：開始前のイベント・ガチャ（本サイト events.html の「近日開催」と同じ判定＝開始日時が今より後）を、始まる順に並べる */
function upcomingItems(){
  var now = Date.now();
  return REAL_EVENTS.map(function(ev){ return { ev:ev, st:parseJstStr(ev.start) }; })
    .filter(function(x){ return x.st && x.st.getTime() > now; })
    .sort(function(a, b){ return a.st - b.st; });
}
function upcomingRowHTML(x){
  var ev = x.ev, gacha = ev.category === "gacha";
  var ms = x.st.getTime() - Date.now(), left;
  if(ms < 3600000) left = T("nu_47bb3ba048","まもなく開始");
  else if(ms < 86400000) left = T("nu_4b7acb9928","あと")+Math.floor(ms / 3600000)+T("nu_de808b3e38","時間で開始");
  else left = T("nu_5884be4db9","あと")+Math.ceil(ms / 86400000)+T("nu_c335c763a0","日で開始");
  var soon = ms < 86400000 * 3;
  var md = ev.start.split(" ")[0].split("-"), tm = ev.start.split(" ")[1];
  var when = Number(md[1])+"/"+Number(md[2])+(tm ? " "+tm : "")+T("nu_6cd720f326"," から");
  if(ev.end){ var me = ev.end.split(" ")[0].split("-"); when += T("nu_df4c774536","（")+Number(me[1])+"/"+Number(me[2])+T("nu_8c7715fff4","まで）"); }
  return '<a class="list-row" href="#events" data-ev-upcoming style="text-decoration:none;color:inherit;">'
    + '<span class="ico">'+evKindIcon(gacha ? "gacha" : "event", 22)+'</span>'
    + '<span class="main"><div class="t1">'+escHTML(ev.name)+'</div><div class="t2">'+(gacha ? T("nu_fcfdcd47e7","ガチャ") : T("nu_530501e969","イベント"))+T("nu_b379bb0e4d",' ・ ')+when+'</div></span>'
    + '<span class="pill" style="flex-shrink:0;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;background:'+(soon?'color-mix(in srgb, var(--acc) 16%, var(--paper2))':'var(--paper2)')+';color:'+(soon?'var(--acc)':'var(--ink2)')+';">'+left+'</span>'
  + '</a>';
}
function openUpcomingSheet(){
  var list = upcomingItems();
  document.getElementById("infoHeadLabel").textContent = T("nu_6c22228763","もうすぐ始まるもの");
  document.getElementById("infoBody").innerHTML =
    ('<div class="tsec-title"><span>'+T("nu_3bdbe71d72",'これから始まるイベント・ガチャ')+'</span><span class="tsec-right">'+T("nu_2a0662a210",'始まる順')+'</span></div>')
    + (list.length ? '<div class="list-stack">'+list.map(upcomingRowHTML).join("")+'</div>' : ('<p class="badge-note" style="padding-top:8px;">'+T("nu_b88c579fb0",'いま発表されている、これから始まるイベント・ガチャはありません。')+'</p>'))
    + ('<p style="text-align:right;margin:10px 0 0;"><a class="now-more" href="#events" data-ev-upcoming>'+T("nu_93e96bd762",'近日開催のイベント・ガチャを見る →')+'</a></p>');
  openSheet(document.getElementById("infoSheet"));
}
// もうすぐ始まるものから開いたときは、イベントページの「近日開催」タブを表示する
document.addEventListener("click", function(e){
  var a = e.target.closest && e.target.closest("[data-ev-upcoming]");
  if(!a) return;
  eventStatusTab = "upcoming";
  if(routeKey() === "events"){ e.preventDefault(); closeSheet(); ROUTES.events(); window.scrollTo(0,0); }
}, true);
function jstNowDate(){ return new Date(Date.now() + 9 * 3600000); }
/* ---------- サーバーの選択（本サイト js/main.js の SERVERS / setServer と同じ） ----------
   天気・出現の判定は常にJST（UTC+9）。サーバーを選ぶと、時計と時刻の「表示」だけがそのサーバーの時間になる。
   保存名は本サイトと同じ gameServer */
var SERVERS = {
  asia:     { label:"Asia",     offset: 9  },
  tw_hk_mo: { label:"TW/HK/MO", offset: 8  },
  sea:      { label:"SEA",      offset: 7  },
  global:   { label:"Global",   offset: 1  },
  america:  { label:"America",  offset: -5 }
};
var SERVER_ORDER = ["asia","tw_hk_mo","sea","global","america"];
var currentServer = S.prefs.server();
if(!SERVERS[currentServer]) currentServer = "asia";
function serverOffset(){ return (SERVERS[currentServer] || SERVERS.asia).offset; }
function serverOptionLabel(k){ var o = SERVERS[k].offset; return SERVERS[k].label+" (UTC"+(o >= 0 ? "+" : "")+o+")"; }
function setServer(k){
  if(!SERVERS[k]) return;
  currentServer = k;
  S.prefs.setServer(k);
  route();
}
// 今のJSTの年・月(0-11)・日・時（天気・出現・カレンダーの「今日」の判定用）
function jstNowParts(){ var d = jstNowDate(); return { y:d.getUTCFullYear(), m:d.getUTCMonth(), d:d.getUTCDate(), h:d.getUTCHours() }; }
// JSTの時(0-23)を、選んだサーバーの時に（表示専用）
function srvHour(h){ return ((h + serverOffset() - 9) % 24 + 24) % 24; }
// "HH:MM"（JST）を表示用の "H:MM" に（本サイトの jstTimeStrToServerDisplay と同じ）
function srvTimeStr(hhmm){ var hm = hhmm.split(":").map(Number); return srvHour(hm[0])+":"+String(hm[1]).padStart(2, "0"); }
// 時間帯 "0-6" などを表示用に（Asia はそのまま）
function srvZone(z){
  if(serverOffset() === 9) return z;
  var p = z.split("-").map(Number), a = srvHour(p[0]), b = srvHour(p[1] % 24);
  return a+"-"+(b === 0 ? 24 : b);
}
// サーバーの時計 "HH:MM:SS"
function serverClockText(ts){
  var d = new Date((ts == null ? Date.now() : ts) + serverOffset() * 3600000);
  return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map(function(n){ return String(n).padStart(2, "0"); }).join(":");
}
function serverSelectHTML(id){
  return '<select class="srv-sel" id="'+id+'" aria-label="'+T("nu_srv_label", "サーバー")+'">'
    + SERVER_ORDER.map(function(k){ return '<option value="'+k+'"'+(k === currentServer ? " selected" : "")+'>'+serverOptionLabel(k)+'</option>'; }).join("")
    + '</select>';
}
// ホームの時計を1秒ごとに進める
setInterval(function(){ var el = document.getElementById("srvClock"); if(el) el.textContent = serverClockText(); }, 1000);
function jstTodayAt(hhmm, offsetDays){
  var hm = hhmm.split(":").map(Number);
  var d = jstNowDate();
  d.setUTCHours(hm[0], hm[1], 0, 0);
  d.setUTCDate(d.getUTCDate() + (offsetDays || 0));
  return d;
}
function minutesUntilNextQuest(q){
  var now = jstNowDate().getTime(), best = null;
  for(var off = 0; off <= 7; off++){
    q.times.forEach(function(t){
      var d = jstTodayAt(t, off);
      if(q.weekdays && q.weekdays.indexOf(d.getUTCDay()) === -1) return;
      if(d.getTime() > now && (best === null || d.getTime() < best)) best = d.getTime();
    });
  }
  return best === null ? null : Math.round((best - now) / 60000);
}
function minutesUntilNextUpdate(u){
  var now = jstNowDate().getTime();
  for(var off = 0; off <= 7; off++){
    var d = jstTodayAt(u.resetTime || "06:00", off);
    if(u.weekdays && u.weekdays.indexOf(d.getUTCDay()) === -1) continue;
    if(d.getTime() > now) return Math.round((d.getTime() - now) / 60000);
  }
  return null;
}
function fmtMinutesUntil(m){
  if(m < 60) return m + T("nu_56f15698f4","分後");
  if(m < 1440){ var h = Math.floor(m/60), mm = m % 60; return mm === 0 ? T("nu_in_h", "{h}時間後", {h: h}) : T("nu_in_hm", "{h}時間{m}分後", {h: h, m: mm}); }
  var d = Math.floor(m/1440), hh = Math.floor((m % 1440)/60);
  return hh === 0 ? T("nu_in_d", "{d}日後", {d: d}) : T("nu_in_dh", "{d}日{h}時間後", {d: d, h: hh});
}
// 更新サイクルのキー（更新時刻より前なら前日扱い）。チェックはこのキーが一致する間だけ有効
function updateCycleKey(resetTime){
  var hm = (resetTime || "06:00").split(":").map(Number);
  var now = jstNowDate(), base = new Date(now);
  base.setUTCHours(hm[0], hm[1], 0, 0);
  var d = new Date(now);
  if(now.getTime() < base.getTime()) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
var TASK_CHECKS_KEY = S.KEYS.dailyUpdateChecks;
function loadTaskChecks(){ try{ return JSON.parse(localStorage.getItem(TASK_CHECKS_KEY)) || {}; }catch(e){ return {}; } }
function saveTaskChecks(c){ try{ localStorage.setItem(TASK_CHECKS_KEY, JSON.stringify(c)); }catch(e){} }

// 定時クエストのアイコン（マップのイベントアイコンと同じゲーム内画像。海洋清掃はマップに無いため、貝殻のジャンルアイコン）
var QUEST_IMG = {"insect":"images/new-ui/quest-img/insect.webp","fishing":"images/new-ui/quest-img/fishing.webp","duck":"images/new-ui/quest-img/duck.webp","bubble":"images/new-ui/quest-img/bubble.webp","balloon":"images/new-ui/quest-img/balloon.webp","nest":"images/new-ui/quest-img/nest.webp"};
// 海洋清掃クエストのアイコン（ゲーム内のクエストアイコンを切り抜いたもの）と、毎日更新系の「デイリー任務」に付ける住民依頼のカレンダーアイコン
QUEST_IMG.cleanup = "images/new-ui/quest-img/a02617b795.webp";
var TASK_ICON = [["デイリー任務", "images/new-ui/task-icon/63ae0d3406.webp"]];
function taskIconSrc(text){
  for(var i = 0; i < TASK_ICON.length; i++){ if(text.indexOf(TASK_ICON[i][0]) !== -1) return TASK_ICON[i][1]; }
  return null;
}
function questIconSrc(name){
  if(name.indexOf("虫コイコイ") !== -1) return QUEST_IMG.insect;
  if(name.indexOf("海釣り") !== -1) return QUEST_IMG.fishing;
  if(name.indexOf("アヒル") !== -1) return QUEST_IMG.duck;
  if(name.indexOf("シャボン玉") !== -1) return QUEST_IMG.bubble;
  if(name.indexOf("熱気球") !== -1) return QUEST_IMG.balloon;
  if(name.indexOf("巣ごもり") !== -1) return QUEST_IMG.nest;
  if(name.indexOf("海洋清掃") !== -1) return QUEST_IMG.cleanup;
  return null;
}
// 毎日更新系の項目に付けるNPCの顔（マップのNPCアイコンと同じ画像）。項目名にNPCの名前が入っていれば、その人の画像を出す
var NPC_FACES = [["遠くを眺める少年","images/new-ui/npc-faces/df3df54b2e.webp"],["アルバート二世","images/new-ui/npc-faces/9962e0a20e.webp"],["ボブおじさん","images/new-ui/npc-faces/81b61e1f9b.webp"],["アンドリュー","images/new-ui/npc-faces/3397aa3525.webp"],["ジョーンさん","images/new-ui/npc-faces/b95a91bc5a.webp"],["カー・チン","images/new-ui/npc-faces/30f1cdb308.webp"],["ヴァンニア","images/new-ui/npc-faces/ab7dff317a.webp"],["ドロシー","images/new-ui/npc-faces/473835614c.webp"],["マッシモ","images/new-ui/npc-faces/5bfd78537d.webp"],["エリック","images/new-ui/npc-faces/d84b725f41.webp"],["バーニー","images/new-ui/npc-faces/5d36cd0a03.webp"],["ベイリー","images/new-ui/npc-faces/7c149c05e5.webp"],["ブランク","images/new-ui/npc-faces/931a793722.webp"],["アズール","images/new-ui/npc-faces/6f353b3596.webp"],["アタラ","images/new-ui/npc-faces/4933ecbb11.webp"],["収集家","images/new-ui/npc-faces/c6f9bb261d.webp"],["ウィル","images/new-ui/npc-faces/e20e84e329.webp"],["パティ","images/new-ui/npc-faces/23ae6e643f.webp"],["アニー","images/new-ui/npc-faces/9d812666c1.webp"],["ドリス","images/new-ui/npc-faces/21feab8b87.webp"],["浪花","images/new-ui/npc-faces/681f4b0b6b.webp"],["ビル","images/new-ui/npc-faces/1643b6c4aa.webp"]];
function npcFaceSrc(text){
  for(var i = 0; i < NPC_FACES.length; i++){ if(text.indexOf(NPC_FACES[i][0]) !== -1) return NPC_FACES[i][1]; }
  return null;
}
function openTasksSheet(){
  document.getElementById("infoHeadLabel").textContent = T("nu_746d0ce78c","今日やることリスト");
  renderTasksBody();
  openSheet(document.getElementById("infoSheet"));
}
function renderTasksBody(){
  var now = jstNowDate();
  var todayWeekday = now.getUTCDay();
  var resetDayWeekday = new Date(now.getTime() - 6 * 3600000).getUTCDay();
  var checks = loadTaskChecks();

  var updates = DAILY_UPDATES.filter(function(u){ return !u.weekdays || u.weekdays.indexOf(resetDayWeekday) !== -1; });
  var nextMins = updates.map(minutesUntilNextUpdate).filter(function(m){ return m !== null; }).sort(function(a,b){ return a-b; });
  var doneCount = updates.filter(function(u){ return checks[u.name] === updateCycleKey(u.resetTime); }).length;
  var updateRows = updates.map(function(u){
    var done = checks[u.name] === updateCycleKey(u.resetTime);
    return '<div class="task-row'+(done?" done":"")+'">'
      + '<button class="task-check" data-task="'+u.name+'" aria-pressed="'+done+'" aria-label="'+escHTML(T("nu_task_done", "{name}を完了にする", {name: TJ(u.name)}))+'">'+checkIcon()+'</button>'
      + ((npcFaceSrc(u.name) || taskIconSrc(u.name)) ? '<img class="task-face'+(npcFaceSrc(u.name) ? '' : ' is-item')+'" src="'+(npcFaceSrc(u.name) || taskIconSrc(u.name))+'" alt="">' : '<span class="task-face"></span>')
      + '<span class="task-label">'+escHTML(TJ(u.name))+(u.weekdays?'<span class="task-tag">'+T("nu_wd_only", "{d}曜限定", {d: WD(u.weekdays[0])})+'</span>':'')+'</span>'
    + '</div>';
  }).join("");

  var questRows = DAILY_QUESTS.filter(function(q){ return !q.weekdays || q.weekdays.indexOf(todayWeekday) !== -1; }).map(function(q){
    var m = minutesUntilNextQuest(q);
    var nameHtml = escHTML(TJ(q.name)).replace(/(.+?)([（(][^（()）]*[）)])$/, '$1<span class="task-sub">$2</span>');
    var soon = m !== null && m <= 60;
    var qsrc = questIconSrc(q.name);
    return '<div class="quest-row">'
      + '<span class="quest-time">'+q.times.map(srvTimeStr).join(" / ")+'</span>'
      + '<span class="quest-name">'+(qsrc ? '<img class="quest-ico" src="'+qsrc+'" alt="">' : '')+'<span>'+nameHtml+'</span></span>'
      + '<span class="quest-left'+(soon?" soon":"")+'">'+(m === null ? "-" : fmtMinutesUntil(m))+'</span>'
    + '</div>';
  }).join("");

  document.getElementById("infoBody").innerHTML =
    ('<div class="tsec-title"><span>'+T("nu_2750b41779",'毎日更新系')+' <b class="tsec-count">')+doneCount+' / '+updates.length+('</b></span><span class="tsec-right">'+T("nu_997686e5a5",'次の更新まで')+' ')+(nextMins.length ? fmtMinutesUntil(nextMins[0]) : "-")+'</span></div>'
    + updateRows
    + ('<div class="tsec-title"><span>'+T("nu_61abf905a4",'定時クエスト')+'</span><span class="tsec-right">'+T("nu_srv_time_of", "{s}の時刻", {s: SERVERS[currentServer].label})+'</span></div>')
    + questRows;

  document.querySelectorAll("#infoBody .task-check").forEach(function(btn){
    btn.addEventListener("click", function(){
      var name = btn.getAttribute("data-task");
      var u = DAILY_UPDATES.filter(function(x){ return x.name === name; })[0];
      var c = loadTaskChecks();
      if(c[name] === updateCycleKey(u.resetTime)) delete c[name]; else c[name] = updateCycleKey(u.resetTime);
      saveTaskChecks(c);
      renderTasksBody();
    });
  });
}

/* ---------- 実データ（js/data-weather.js・js/data-daily-spots.js から転記） ----------
   天気は js/data-weather.js の収集済みの日だけ（データの無い日は天気を出さない）。
   蛍石・オークの木は50日周期の実データで、過去・未来どの日付でも正しく算出できる */
var REAL_WEATHER_DATA = (HD && HD.weather) || {};
var REAL_DAILY_SPOTS = (HD && HD.dailySpots) || {};

/* ---------- 月間カレンダー ---------- */
// 天気・蛍石・オークの木は実データ（天気のデータが無い日は「準備中」）
var calViewYear, calViewMonth; // calViewMonth: 0-11
(function initCalendarState(){
  var jp = jstNowParts();
  calViewYear = jp.y;
  calViewMonth = jp.m;
})();
var WEEKDAY_LABELS_JA = ["日","月","火","水","木","金","土"];
var WINDOW_KEYS = ["00-06","06-12","12-18","18-24"];
var WINDOW_REP_HOUR = [3, 9, 15, 21]; // 6時間ごとの天気のアイコンを、昼・夜どちらの絵にするかを決める代表の時刻
var COMMON_WEATHER_JA = { "晴れ":1, "雨":1, "くもり":1, "小雨":1 };
// 天気名→アイコン（実際にサイトで使っているアイコン画像のクラス名）。専用アイコンが無いものは絵文字にフォールバックする
// ゲーム内では小雨・大雨・天気雨・月雨なども区別せず、すべて「雨」の1種類のアイコンで表示される。
// 雪（弱い雪/大雪/豪雪）も本来は雨と同じ扱いだが、このカレンダーでは分かりやすさのため
// 専用の雪アイコン（絵文字❄️、WEATHER_EMOJI_FALLBACK側）を使う
var WEATHER_ICON_CLASS = {"晴れ": "weatherSun", "雨": "weatherRain", "くもり": "weatherCloudy", "小雨": "weatherLightRain", "大雨": "weatherHeavyRain", "豪雨": "weatherStorm", "天気雨": "weatherSunShower", "月雨": "weatherMoonRain", "虹": "weatherRainbow", "月虹": "weatherMoonRainbow", "流星雨": "weatherMeteor", "流星雨1": "weatherMeteor1", "流星雨2": "weatherMeteor2", "流星雨3": "weatherMeteor3", "オーロラ": "weatherAurora1", "オーロラ1": "weatherAurora1", "オーロラ2": "weatherAurora2", "オーロラ3": "weatherAurora3", "弱い雪": "weatherLightSnow", "大雪": "weatherHeavySnow", "豪雪": "weatherBlizzard", "猛暑": "weatherHeatwave", "花吹雪": "weatherSakura", "雪": "weatherRain"};
var WEATHER_ICON_IMG_SCALE = 1.4;
var WEATHER_EMOJI_FALLBACK = {
  "オーロラ":"🌌", "オーロラ1":"🌌", "オーロラ2":"🌌", "オーロラ3":"🌌",
  "弱い雪":"❄️", "大雪":"❄️", "豪雪":"❄️", "猛暑":"🔥", "花吹雪":"🌸"
};

function dateKeyOf(y, m, d){ return y + "-" + String(m + 1).padStart(2,"0") + "-" + String(d).padStart(2,"0"); }
function daysBetweenDates(a, b){ return Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000); }

// 蛍石・オークの木の場所（実データ。50日周期なので過去・未来どの日付でも正しく算出できる）
function realSpotLabel(key, dateKey){
  var spot = REAL_DAILY_SPOTS[key];
  var diff = daysBetweenDates(spot.BASE_DATE, dateKey);
  var len = spot.LOCATIONS.length;
  var idx = ((diff % len) + len) % len;
  return spot.LOCATIONS[idx];
}
// カレンダーの一覧（グリッド）表示だけで使う短縮名。詳細シートでは正式名称のまま表示する
var SPOT_LABEL_ABBR = { "温泉山-遺跡":"遺跡", "不思議な松林":"松林" };
function realSpotLabelShort(key, dateKey){
  var label = realSpotLabel(key, dateKey);
  return SPOT_LABEL_ABBR[label] || label;
}
// 天気は js/data-weather.js の実データだけを使う（2026-09-01〜2027-12-31）。
// データの無い日は天気を作らず null（画面では「不明」・カレンダーでは「準備中」）。今のサイトと同じ
function realWeatherKey(y, m, d){ return dateKeyOf(y, m, d); }
function isRealWeatherDay(y, m, d){ return !!REAL_WEATHER_DATA[realWeatherKey(y, m, d)]; }

// 1時間ごとの天気名（日本語の生データ名）。データが無いときは null
function dayHourWeatherName(y, m, d, hour){
  var real = REAL_WEATHER_DATA[realWeatherKey(y, m, d)];
  return (real && real.hourly && real.hourly[String(hour).padStart(2,"0")]) || null;
}
// 6時間ごとの天気名。データが無いときは null
function dayWindowWeatherName(y, m, d, w){
  var real = REAL_WEATHER_DATA[realWeatherKey(y, m, d)];
  return (real && real.windows && real.windows[WINDOW_KEYS[w]]) || null;
}
// 天気名→アイコンHTML（本サイト js/weather-master.js の weatherIconHTML と同じ仕様）。
// size は「絵文字として見えるサイズ」。アイコンは箱を WEATHER_ICON_IMG_SCALE 倍にして描き、
// 絵柄の見え方の大きさは各アイコンのCSS（背景サイズ）で雨アイコン基準にそろえている。
// 「晴れ」は夜間(18時〜6時)だけ夜用アイコンに差し替える
function weatherIconHTMLByName(name, size, hour){
  if(!name) return "";   // 天気が分からないとき（データの無い日）はアイコンを出さない
  var key = WEATHER_ICON_CLASS[name];
  if(name === "晴れ" && hour != null && (hour < 6 || hour >= 18)) key = "weatherSunNight";
  if(key){
    var box = Math.round(size * WEATHER_ICON_IMG_SCALE);
    return '<span class="wi wi-'+key+'" style="width:'+box+'px;height:'+box+'px;"></span>';
  }
  var emo = WEATHER_EMOJI_FALLBACK[name] || "❔";
  return '<span style="font-size:'+Math.round(size*0.85)+'px;line-height:1;">'+emo+'</span>';
}
// カレンダーの6時間ごとの要約アイコン（本サイト js/weather-master.js の weatherWindowIcons と同じ規則）。
// 優先順位: 流星雨 > オーロラ（オーロラ1のアイコン） > 虹 > 雨（雪も雨アイコン） > 晴れ。
// 雨と流星雨が両方ある時間帯だけは両方を出す
function weatherWindowIconNames(hourlyNames){
  var hasRain = false, hasRainbow = false, hasMeteor = false, hasAurora = false;
  hourlyNames.forEach(function(n){
    if(!n) return;
    if(n.indexOf("流星雨") === 0) hasMeteor = true;
    else if(n.indexOf("オーロラ") === 0) hasAurora = true;
    else if(n === "虹" || n === "月虹") hasRainbow = true;
    else if(WEATHER_DEX_CATEGORY[n] === "雨") hasRain = true;
  });
  if(hasMeteor) return hasRain ? ["雨", "流星雨"] : ["流星雨"];
  if(hasAurora) return ["オーロラ1"];
  if(hasRainbow) return ["虹"];
  if(hasRain) return ["雨"];
  return ["晴れ"];
}
function dayWindowSummaryIconsHTML(y, m, d, w, size){
  var start = w * 6, names = [];
  for(var h = start; h < start + 6; h++) names.push(dayHourWeatherName(y, m, d, h));
  return weatherWindowIconNames(names).map(function(n){ return weatherIconHTMLByName(n, size, start); }).join("");
}
// その日がイベント・ガチャの開始日／終了日かどうか（REAL_EVENTS・REAL_CODES の日時（日本時間）の日付で判定）
function jstDatePart(str){ return str ? str.split(" ")[0] : ""; }
function dayEventFlags(y, m, d){
  var key = y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
  var flags = [];
  REAL_EVENTS.forEach(function(ev){
    var label = (ev.category === "gacha" ? T("nu_f8baa18256","ガチャ ") : "") + ev.name;
    if(jstDatePart(ev.start) === key) flags.push({ type:"start", name: label });
    if(jstDatePart(ev.end) === key) flags.push({ type:"end", name: label });
    if(jstDatePart(ev.exchangeEnd) === key) flags.push({ type:"end", name: label + T("nu_187c49ea74","（交換期限）") });
  });
  REAL_CODES.forEach(function(c){
    if(jstDatePart(c.expiry) === key) flags.push({ type:"end", name: T("nu_f893b4e3a8x","ギフトコード ")+c.code+T("nu_e41d67d68d"," の期限") });
  });
  return flags;
}
function dayBadgeHTML(y, m, d){
  var evening = dayWindowWeatherName(y, m, d, 3); // 18-24
  if(COMMON_WEATHER_JA[evening]) return "";
  return '<span class="cal-badge">'+weatherIconHTMLByName(evening, 10, 20)+'</span>';
}

// カレンダーでめくれる月のはば：天気のデータがある最初の月〜最後の月（今月はいつでも見られる）。
// 今のサイト（js/main.js）と同じく、データの無い月を延々とめくれないようにし、データの無い日の天気は作らない
function calMonthRange(){
  var ks = Object.keys(REAL_WEATHER_DATA).filter(function(k){ return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort();
  var jp = jstNowParts(), now = jp.y * 12 + jp.m;
  var lo = now, hi = now;
  if(ks.length){
    var f = ks[0].split("-").map(Number), l = ks[ks.length - 1].split("-").map(Number);
    lo = Math.min(now, f[0] * 12 + f[1] - 1); hi = Math.max(now, l[0] * 12 + l[1] - 1);
  }
  return { lo: lo, hi: hi };
}
function renderCalendar(){
  var card = document.getElementById("calCard");
  var range = calMonthRange(), cur = calViewYear * 12 + calViewMonth;
  if(cur < range.lo || cur > range.hi){ cur = Math.min(range.hi, Math.max(range.lo, cur)); calViewYear = Math.floor(cur / 12); calViewMonth = cur % 12; }
  var y = calViewYear, m = calViewMonth;
  var first = new Date(y, m, 1);
  var startWeekday = first.getDay();
  var totalDays = new Date(y, m + 1, 0).getDate();
  var prevLen = new Date(y, m, 0).getDate();
  var cells = [];
  for(var i = startWeekday - 1; i >= 0; i--){
    cells.push({ y: m === 0 ? y - 1 : y, m: (m + 11) % 12, d: prevLen - i, other: true });
  }
  for(var d = 1; d <= totalDays; d++){ cells.push({ y: y, m: m, d: d, other: false }); }
  var rem = cells.length % 7;
  if(rem){
    var nextCount = 7 - rem;
    for(var d2 = 1; d2 <= nextCount; d2++){ cells.push({ y: m === 11 ? y + 1 : y, m: (m + 1) % 12, d: d2, other: true }); }
  }
  var jpToday = jstNowParts();

  var weekHeader = WEEKDAY_LABELS_JA.map(function(wd, i){
    var cls = i === 0 ? "sun" : (i === 6 ? "sat" : "weekday");
    return '<div class="cal-wd '+cls+'">'+WD(i)+'</div>';
  }).join("");

  var dayCells = cells.map(function(c){
    var isToday = !c.other && c.y === jpToday.y && c.m === jpToday.m && c.d === jpToday.d;
    var dk = dateKeyOf(c.y, c.m, c.d);
    var hasWx = isRealWeatherDay(c.y, c.m, c.d);   // 天気のデータが無い日（前の月・次の月のはしなど）は天気を出さない
    var hours = hasWx ? [0,1,2,3].map(function(w){ return dayWindowSummaryIconsHTML(c.y, c.m, c.d, w, 8); }).join("") : "";
    return '<button type="button" class="cal-day'+(isToday?" today":"")+(c.other?" other-month":"")+'" data-y="'+c.y+'" data-m="'+c.m+'" data-d="'+c.d+'">'
      + '<div class="cal-day-num">'+c.d+(c.other || !hasWx?"":dayBadgeHTML(c.y,c.m,c.d))+(dayEventFlags(c.y,c.m,c.d).length?('<span class="cal-ev-dot" title="'+T("nu_3dc8ecc3c7",'イベントの開始・終了日')+'"></span>'):'')+'</div>'
      + '<div class="cal-spots">'
      +   '<div class="cal-spot"><span class="wi wi-hotaruishi"></span><span>'+escHTML(SPOT(realSpotLabelShort("hotaru",dk)))+'</span></div>'
      +   '<div class="cal-spot"><span class="wi wi-oku"></span><span>'+escHTML(SPOT(realSpotLabelShort("oak",dk)))+'</span></div>'
      + '</div>'
      + '<div class="cal-hours">'+hours+'</div>'
    + '</button>';
  }).join("");

  card.innerHTML =
    '<div class="cal-nav">'
    +   ('<button type="button" id="calPrev" aria-label="'+T("nu_fad03053d0",'前の月')+'"'+(cur <= range.lo ? ' disabled' : '')+'>‹</button>')
    +   '<span class="label">'+y+T("nu_a2f349d481",'年')+(m+1)+(T("nu_e445cbd336",'月')+'</span>')
    +   ('<button type="button" id="calNext" aria-label="'+T("nu_f3f9ddd6d7",'次の月')+'"'+(cur >= range.hi ? ' disabled' : '')+'>›</button>')
    + '</div>'
    + '<div class="cal-weekrow">'+weekHeader+'</div>'
    + '<div class="cal-grid">'+dayCells+'</div>'
    + ('<p class="badge-note" style="padding-top:0;margin-top:6px;">'+T("nu_f5ac0c909e",'蛍石・オークの木の場所は常に実データです。●はイベント・ガチャ・コードの開始／終了日です。日付をタップすると詳細を確認できます。')+'</p>');

  document.getElementById("calPrev").addEventListener("click", function(){
    calViewMonth--; if(calViewMonth < 0){ calViewMonth = 11; calViewYear--; }
    renderCalendar();
  });
  document.getElementById("calNext").addEventListener("click", function(){
    calViewMonth++; if(calViewMonth > 11){ calViewMonth = 0; calViewYear++; }
    renderCalendar();
  });
  card.querySelectorAll(".cal-day").forEach(function(btn){
    btn.addEventListener("click", function(){
      openDayDetail(Number(btn.getAttribute("data-y")), Number(btn.getAttribute("data-m")), Number(btn.getAttribute("data-d")));
    });
  });
}

function openDayDetail(y, m, d){
  var dk = dateKeyOf(y, m, d);
  var hotaru = realSpotLabel("hotaru", dk);
  var oak = realSpotLabel("oak", dk);
  var flags = dayEventFlags(y, m, d);
  var isReal = isRealWeatherDay(y, m, d);
  var hourRows = [];
  for(var h = 0; isReal && h < 24; h++){
    var name = dayHourWeatherName(y, m, d, h);
    hourRows.push('<div class="cal-detail-row">'+weatherIconHTMLByName(name, 20, h)+'<span>'+String(srvHour(h)).padStart(2,"0")+':00</span><span>'+W(name)+'</span></div>');
  }
  document.getElementById("infoHeadLabel").textContent = (m+1)+T("nu_cc80b2f742","月")+d+T("nu_91f4d6ad91","日の詳細");
  document.getElementById("infoBody").innerHTML =
    flags.map(function(f){
      return '<div class="day-flag '+f.type+'">'+(f.type==="start"?T("nu_899ad78a29","🎉 開始："):T("nu_f515a435ae","⏰ 終了："))+f.name+'</div>';
    }).join("")
    + '<div class="cal-detail-spots">'
    +   ('<div class="cal-spot" style="gap:4px;"><span class="wi wi-hotaruishi" style="width:40px;height:40px;"></span><span style="font-size:12.5px;color:var(--ink);">'+T("nu_0ff88ce48d",'蛍石：'))+escHTML(SPOT(hotaru))+'</span></div>'
    +   ('<div class="cal-spot" style="gap:4px;"><span class="wi wi-oku" style="width:40px;height:40px;"></span><span style="font-size:12.5px;color:var(--ink);">'+T("nu_70df7340b4",'オーク：'))+escHTML(SPOT(oak))+'</span></div>'
    + '</div>'
    + ('<p class="badge-note" style="margin:10px 0 0;">'+T("nu_ef8110e03d",'1時間ごとの天気'))+(isReal?T("nu_930a5591e6","（実データ）"):"")+(serverOffset() === 9 ? '' : '<br>'+T("forecast_server_time_note", "時刻は選択中のサーバー時間で表示しています"))+'</p>'
    + (isReal ? '<div class="hourly-scroll">'+hourRows.join("")+'</div>' : '<p class="badge-note" style="margin:6px 0 0;">'+T("nu_6fa31efbfe",'この日の天気は、まだ準備中です。')+'</p>');
  openSheet(document.getElementById("infoSheet"));
}

/* ---------- 共通：ページ見出し帯 ---------- */
function phBand(eyebrow, title, sub){
  return '<div class="ph"><div class="wrap ph-inner"><div class="ph-text">'
    + '<div class="ph-eyebrow">'+eyebrow+'</div><h1 class="ph-title'+(String(title).length >= 9 ? " long" : "")+'">'+title+'</h1><p class="ph-sub">'+sub+'</p>'+helpBtn()
    + '</div><div class="ph-deco">'+birdDecoSvg()+'</div></div></div>';
}

/* ---------- 料理（foods）・園芸（garden）：図鑑ページの該当タブで表示する ---------- */
function renderFoods(){ zukanCat = "food"; renderZukan(); }
function renderGarden(){ zukanCat = "crop"; renderZukan(); }

/* ---------- 共通：ローカル保存のヘルパー ---------- */
function lsGet(key, def){ try{ var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; }catch(e){ return def; } }
function lsSet(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){} }
function escHTML(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
function withAsset(name, title, sub, render){
  document.getElementById("page").innerHTML = phBand(title[0], title[1], sub) + '<div class="wrap" id="pageBody">'+loadingHTML()+'</div>';
  var token = location.href;
  needAsset(name, function(data){
    if(location.href !== token) return;
    if(!data){ document.getElementById("pageBody").innerHTML = ('<p class="badge-note">'+T("nu_2a5e712f43",'データを読み込めませんでした。')+'</p>'); return; }
    render(data);
  });
}

/* ---------- ペット（js/data-cats.js・js/data-dogs.js。本サイトpet.htmlと同じく、ペットごとに
   あげた（画像タップ）／好き／嫌い を記録する。好き→嫌い→未記録→あげた済み の順に並ぶ） ---------- */
var PETS_KEY = S.KEYS.pets;
function loadPetList(){
  var pets = lsGet(PETS_KEY, null);
  if(!Array.isArray(pets) || !pets.length){ pets = [{ id: Date.now(), name: T("nu_d7762c57f2","ペット1"), type: "dog" }]; lsSet(PETS_KEY, pets); }
  return pets;
}
var currentPetId = null, petQuery = "";
function petStateKey(pet, foodId){ return S.pets.foodKey(pet.id, pet.type, foodId); }
function renderPet(){
  withAsset("pets", ["Pet Food",T("nu_5fee991de8","ペットのエサ")], T("nu_05518541ab","ペットごとに、あげたエサ・好き・嫌いを記録できます。エサの画像をタップすると「あげた」になります。"), function(data){
    // 本サイト pet.html と同じく、昔のエサの記録（並び順のキー）を id のキーへ移してから読む
    S.pets.migrateLegacyFoodKeys(function(p){ return p.type === "dog" ? data.dogs : data.cats; });
    var pets = loadPetList();
    if(!pets.some(function(p){ return p.id === currentPetId; })) currentPetId = pets[0].id;
    var pet = pets.filter(function(p){ return p.id === currentPetId; })[0];
    var foods = pet.type === "dog" ? data.dogs : data.cats;
    function PFN(f){ return TD((pet.type === "dog" ? "dogFoods" : "catFoods") + ".name", f.id, f.name); }
    var wrap = document.getElementById("pageBody");
    wrap.innerHTML =
      '<div class="pet-bar">'
      +   ('<div class="seg" role="tablist" aria-label="'+T("nu_b43e0556e1",'ペット')+'">') + pets.map(function(p){
            return '<button role="tab" aria-selected="'+(p.id===currentPetId)+'" data-pet-id="'+p.id+'">'+(p.type==="dog"?"🐶":"🐱")+' '+escHTML(p.name)+'</button>';
          }).join("") + '</div>'
      + '</div>'
      + '<div class="pet-tools">'
      +   ('<select id="petNewType" aria-label="'+T("nu_f545c86712",'追加するペットの種類')+'"><option value="dog">'+T("nu_8f712e0ac4",'イヌ')+'</option><option value="cat">'+T("nu_901a12c30a",'ネコ')+'</option></select>')
      +   ('<button class="pet-tool" id="petAdd">'+T("nu_40f70334bd",'＋ 追加')+'</button>')
      +   ('<button class="pet-tool" id="petRename">'+T("nu_43332aa080",'名前変更')+'</button>')
      +   ('<button class="pet-tool" id="petDelete">'+T("nu_46921a5156",'削除')+'</button>')
      + '</div>'
      + '<div class="pet-progress"><span id="petProgLabel"></span><div class="meter"><i id="petProgFill"></i></div></div>'
      + '<div class="toolbar"><div class="searchrow"><label class="searchbox">'+searchIcon()+'<input type="search" id="petSearch" placeholder="'+T("nu_a003015c1a",'エサの名前で検索')+'" aria-label="'+T("nu_search",'検索')+'" value="'+escHTML(petQuery)+'"></label>'
      +   ('<button class="fbtn" id="petReset">'+T("nu_1f5bf3e1b7",'リセット')+'</button></div></div>')
      + '<div class="tile-grid" id="petGrid"></div>';
    function stateOf(f){ return lsGet(petStateKey(pet, f.id), { like:false, dislike:false, given:false }); }
    function prio(s){ return s.like ? 1 : s.dislike ? 2 : !s.given ? 3 : 4; }
    function draw(){
      var list = foods.map(function(f, i){ return { f:f, s:stateOf(f), i:i }; });
      var done = list.filter(function(x){ return x.s.like || x.s.dislike || x.s.given; }).length;
      document.getElementById("petProgLabel").textContent = T("nu_c8d2ab97ef","エサリスト ")+done+" / "+foods.length;
      document.getElementById("petProgFill").style.width = (foods.length ? done/foods.length*100 : 0)+"%";
      list.sort(function(a,b){ return prio(a.s) - prio(b.s) || a.i - b.i; });
      if(petQuery) list = list.filter(function(x){ return x.f.name.indexOf(petQuery) !== -1 || PFN(x.f).toLowerCase().indexOf(String(petQuery).toLowerCase()) !== -1; });
      var grid = document.getElementById("petGrid");
      grid.innerHTML = list.map(function(x){
        var s = x.s;
        return '<div class="titem pet-food'+(s.like?" like":s.dislike?" dislike":s.given?" given":"")+'">'
          + '<button class="pet-img" data-food="'+x.f.id+'" aria-label="'+escHTML(PFN(x.f))+(T("nu_262b1339b7",'をあげた')+'"><img src="')+imgSrc(x.f.img)+'" alt=""></button>'
          + '<div class="item-name">'+escHTML(PFN(x.f))+'</div>'
          + '<div class="pet-btns"><button data-like="'+x.f.id+'" aria-pressed="'+s.like+(('">'+T("nu_e045a79d78",'好き'))+'</button><button data-dislike="')+x.f.id+'" aria-pressed="'+s.dislike+(('">'+T("nu_e7210aa510",'嫌い'))+'</button></div>')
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
      if(pets.length >= 13){ toast(T("nu_71e096ceaf","ペットは最大13匹までです")); return; }
      var id = Date.now();
      pets.push({ id:id, name:T("nu_28f967c3bf","ペット")+(pets.length+1), type:document.getElementById("petNewType").value });
      lsSet(PETS_KEY, pets); currentPetId = id; renderPet();
    });
    document.getElementById("petRename").addEventListener("click", function(){
      var n = prompt(T("nu_b5bd89faa1","名前変更"), pet.name);
      if(n){ pet.name = n.slice(0, 12); lsSet(PETS_KEY, pets); renderPet(); }
    });
    document.getElementById("petDelete").addEventListener("click", function(){
      if(!confirm(T("nu_pet_del", "「{name}」を削除しますか？", {name: pet.name}))) return;
      foods.forEach(function(f){ try{ localStorage.removeItem(petStateKey(pet, f.id)); }catch(e){} });
      try{ localStorage.removeItem(S.pets.migratedKey(pet.id, pet.type)); }catch(e){}
      pets = pets.filter(function(p){ return p.id !== pet.id; });
      lsSet(PETS_KEY, pets); currentPetId = null; renderPet();
    });
    document.getElementById("petReset").addEventListener("click", function(){
      if(!confirm(T("nu_80d97e567f","このペットの記録をリセットしますか？"))) return;
      foods.forEach(function(f){ try{ localStorage.removeItem(petStateKey(pet, f.id)); }catch(e){} });
      draw();
    });
  });
}

/* ---------- 実績（js/data-achievements.js。バッジをタップして詳細を開き、獲得済みを記録できる。
   隠し実績は獲得するまで名前を「？？？」にして、ヒント文だけを見せる） ---------- */
var ACH_KEY = S.KEYS.achievements;
var achFilter = "all";
function renderAchievements(){
  withAsset("achievements", ["Achievements",T("nu_2f332a502c","実績")], T("nu_79d071ebc3","実績バッジの一覧です。タップすると達成条件を確認でき、獲得済みとして記録できます。"), function(list){
    var wrap = document.getElementById("pageBody");
    function draw(){
      var got = lsGet(ACH_KEY, {});
      var done = list.filter(function(a){ return got[a.id]; }).length;
      var shown = list.filter(function(a){ return achFilter === "all" || (achFilter === "got" ? got[a.id] : !got[a.id]); });
      wrap.innerHTML =
        ('<div class="pet-progress"><span>'+T("nu_0838c72110",'達成数：')+'<b>')+done+'</b> / '+list.length+'</span><div class="meter"><i style="width:'+(done/list.length*100)+'%"></i></div></div>'
        + '<div class="seg even" role="tablist" style="margin:4px 0 0;">'
        +   [["all",T("nu_4e969e1162","すべて")],["not",T("nu_e859facdb3","未達成")],["got",T("nu_9cc0770cc0","達成済み")]].map(function(t){ return '<button role="tab" aria-selected="'+(achFilter===t[0])+'" data-ach-f="'+t[0]+'">'+t[1]+'</button>'; }).join("")
        + '</div>'
        // 本サイト achievements.html と同じカード：右上の★で達成済みを記録、カードタップで詳細。
        // 未達成は、未達成専用画像（imgLocked・隠し実績の共通画像）があればそれを、無ければ実物をグレースケールで表示
        + '<div class="tile-grid" id="achGrid">' + shown.map(function(a){
            var isGot = !!got[a.id];
            var lockedStyle = !isGot && !!(a.hidden || a.imgLocked);
            var src = imgSrc((a.hidden && !isGot) ? "images/achievements/hidden.png" : (!isGot && a.imgLocked ? a.imgLocked : a.img));
            var label = (a.hidden && !isGot) ? "???" : a.name;
            return '<div class="titem ach-item">'
              + '<button class="hit" data-ach="'+a.id+'" aria-label="'+escHTML(label)+((T("nu_15b697f42e",'の詳細を見る')+'">')+'</button>')
              + '<div class="img-wrap">'
              +   '<button class="check-btn'+(isGot?" checked":"")+'" data-ach-check="'+a.id+'" aria-pressed="'+isGot+'" aria-label="'+escHTML(label)+(T("nu_e4f021e95e",'を達成済みにする')+'">')+starIcon(isGot)+'</button>'
              +   '<div class="ach-icon-wrap'+(isGot?"":" ach-icon-locked")+'">'+(src ? '<img src="'+src+'" alt=""'+(!isGot && !lockedStyle ? ' class="ach-icon-fallback-gray"' : '')+'>' : '<span class="lock">🔒</span>')+'</div>'
              + '</div>'
              + '<div class="item-name">'+escHTML(label)+'</div>'
            + '</div>';
          }).join("") + '</div>';
      wrap.querySelectorAll("[data-ach-f]").forEach(function(b){ b.addEventListener("click", function(){ achFilter = b.getAttribute("data-ach-f"); draw(); }); });
      wrap.querySelectorAll("[data-ach]").forEach(function(b){ b.addEventListener("click", function(){ openAch(Number(b.getAttribute("data-ach"))); }); });
      wrap.querySelectorAll("[data-ach-check]").forEach(function(b){ b.addEventListener("click", function(e){
        e.stopPropagation();
        var id = Number(b.getAttribute("data-ach-check")), g = lsGet(ACH_KEY, {});
        if(g[id]) delete g[id]; else g[id] = true; lsSet(ACH_KEY, g);
        draw(); toast(g[id] ? T("nu_9c70ced42d","達成済みにしました") : T("nu_3ec91ae89b","未達成に戻しました"));
      }); });
    }
    function openAch(id){
      var a = list.filter(function(x){ return x.id === id; })[0];
      var got = lsGet(ACH_KEY, {});
      var isGot = !!got[id];
      var src = isGot ? imgSrc(a.img) : imgSrc(a.hidden ? "images/achievements/hidden.png" : (a.imgLocked || a.img));
      document.getElementById("catModalBox").innerHTML =
        '<h3 class="cm-name">'+escHTML((a.hidden && !isGot) ? "???" : a.name)+'</h3>'
        + '<div class="cm-img">'+(src ? '<img src="'+src+'" alt="">' : '<div class="emoji-fallback">🔒</div>')+'</div>'
        + '<div class="cm-info">'
        +   (a.hidden && !isGot ? ('<div class="cm-row"><span class="cm-label">'+T("nu_111301abf3",'ヒント')+'</span><span class="cm-value">')+escHTML(a.flavorText||"")+'</span></div>' : '')
        +   ('<div class="cm-row"><span class="cm-label">'+T("nu_3e02c8aa26",'達成条件')+'</span><span class="cm-value">')+escHTML(a.condition)+'</span></div>'
        +   ('<div class="cm-row"><span class="cm-label">'+T("nu_abba6a1e3e",'獲得称号')+'</span><span class="cm-value">')+escHTML(a.rewardTitle||"-")+'</span></div>'
        + '</div>'
        + (a.conditionNotes ? '<ul class="cm-notes">'+a.conditionNotes.map(function(n){ return '<li>'+escHTML(n)+'</li>'; }).join("")+'</ul>' : '')
        + '<button type="button" class="cm-toggle'+(isGot?" on":"")+'" id="achToggle">'+(isGot?T("nu_cc136a0eb5","達成済み（タップで取り消し）"):T("nu_1b1c40a29a","達成済みにする"))+'</button>'
        + ('<button type="button" class="cm-close" data-close-sheet>'+T("nu_70e7a05886",'閉じる')+'</button>');
      var modal = document.getElementById("catModal");
      modal.querySelector(".cm-close").addEventListener("click", closeSheet);
      document.getElementById("achToggle").addEventListener("click", function(){
        var g = lsGet(ACH_KEY, {}); if(g[id]) delete g[id]; else g[id] = true; lsSet(ACH_KEY, g);
        closeSheet(); draw(); toast(g[id] ? T("nu_9c70ced42d","達成済みにしました") : T("nu_3ec91ae89b","未達成に戻しました"));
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
  if(!str) return T("nu_8f9ebb16ef","未定");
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
  var seg = ('<div class="seg even sub" role="tablist" aria-label="'+T("nu_e9510f4eee",'開催状況')+'" style="margin:0 0 6px;">')
    + [["active",T("nu_bd94e69215","開催中")],["upcoming",T("nu_147466d73d","近日開催")],["ended",T("nu_10060da44d","終了")]].map(function(t){ return '<button role="tab" aria-selected="'+(eventStatusTab===t[0])+'" data-ev-status="'+t[0]+'">'+t[1]+'</button>'; }).join("")
    + '</div>';
  if(!list.length) return seg + ('<p class="badge-note">'+T("nu_27c8b769d4",'該当する'))+(cat==="gacha"?T("nu_016e05e9ce","ガチャ"):T("nu_54eab1c086","イベント"))+(T("nu_f3a828f35d",'はありません。')+'</p>');
  return seg + '<div class="list-stack">' + list.map(function(e){
    var left = "";
    if(eventStatusTab === "active" && e.end){ var dl = Math.ceil((parseJstStr(e.end).getTime() - now)/86400000); left = '<span class="ev-left'+(dl<=7?" warn":"")+('">'+T("nu_6b536edf06",'あと'))+dl+(T("nu_0e9cc6c9bb",'日')+'</span>'); }
    if(eventStatusTab === "upcoming" && e.start){ var ds = Math.ceil((parseJstStr(e.start).getTime() - now)/86400000); left = '<span class="ev-left">'+ds+(T("nu_44486d3699",'日後に開始')+'</span>'); }
    return '<div class="ev-card2">'
      + (e.img ? '<img class="ev-banner" src="'+imgSrc(e.img)+'" alt="" loading="lazy">' : '')
      + '<div class="ev-body">'
      +   '<div class="ev-top"><span class="ev-cat '+e.category+'">'+(e.category==="gacha"?T("nu_80dcdc1ac1","ガチャ"):T("nu_1fb5790557","イベント"))+'</span>'+left+'</div>'
      +   '<div class="ev-name">'+escHTML(e.name)+'</div>'
      +   '<div class="ev-period">'+fmtJstShort(e.start)+' 〜 '+fmtJstShort(e.end)+(e.exchangeEnd ? ('<br>'+T("nu_65853525bc",'交換期限：'))+fmtJstShort(e.exchangeEnd) : '')+'</div>'
      +   (e.detail ? '<div class="ev-detail">'+injectCurrencyIcons(escHTML(e.detail))+'</div>' : '')
      +   (e.link ? '<a class="ev-link" href="'+escHTML(e.link)+'" target="_blank" rel="noopener">'+T("nu_ev_link", "公式のお知らせを見る")+' ›</a>' : '')
      + '</div>'
    + '</div>';
  }).join("") + '</div>';
}
// 受け取り済みチェック（本サイト codes.html と同じ receivedCodes に保存）
var RECEIVED_KEY = S.KEYS.receivedCodes;
function receivedCodes(){ try{ return JSON.parse(localStorage.getItem(RECEIVED_KEY) || "{}") || {}; }catch(e){ return {}; } }
function codesListHTML(){
  var now = Date.now(), rec = receivedCodes();
  var active = [], ended = [];
  REAL_CODES.slice().reverse().forEach(function(c){
    var exp = parseJstStr(c.expiry);
    var expired = exp && exp.getTime() <= now;
    if(c.active === false || expired) ended.push(c); else active.push(c);
  });
  // 未受取を上に（実サイトと同じ並び）
  active.sort(function(a, b){ return (rec[a.code]?1:0) - (rec[b.code]?1:0); });
  ended.sort(function(a, b){ return (rec[a.code]?1:0) - (rec[b.code]?1:0); });
  var order = {};
  REAL_CODES.slice().reverse().forEach(function(c, i){ order[c.code] = i; });
  function row(c, isActive){
    var exp = parseJstStr(c.expiry);
    var dl = exp ? Math.ceil((exp.getTime() - now)/86400000) : null;
    var got = !!rec[c.code];
    return '<div class="list-row code-row'+(isActive?"":" ended")+(got?" received":"")+'" data-order="'+order[c.code]+'">'
      + '<span class="ico code-ico">'+giftIcon(22)+'</span>'
      + '<span class="main">'
      +   '<div class="code-top"><span class="t1">'+escHTML(c.code)+'</span>'
      +     (isActive ? '<span class="ev-left'+(dl!=null&&dl<=7?" warn":"")+'">'+(dl!=null?T("nu_days_left", "あと{n}日", {n:dl}):T("nu_e93523c166",'有効'))+'</span>' : ('<span class="ev-left">'+T("nu_40aba193fc",'期限切れ')+'</span>'))
      +   '</div>'
      +   '<div class="t2 code-reward">'+codeReward(c.reward)+'</div>'
      +   ('<div class="t2">'+T("nu_29d3191d43",'期限：'))+(c.expiry ? fmtJstShort(c.expiry) : T("nu_5efc591e88",'なし'))+'</div>'
      +   '<div class="code-actions">'
      +     '<button type="button" class="recv-btn'+(got?" on":"")+'" data-recv="'+escHTML(c.code)+'" aria-pressed="'+got+'">'+(got?T("nu_ae06b52017",'✓ 受取済'):T("nu_88f12f0930",'○ 未受取'))+'</button>'
      +     (isActive ? '<button type="button" class="copy-btn" data-code="'+escHTML(c.code)+'">'+copyIcon()+'<span>'+T("nu_copy", "コピー")+'</span></button>' : '')
      +   '</div>'
      + '</span>'
    + '</div>';
  }
  return ('<div class="tsec-title"><span>'+T("nu_b7c9ccdea2",'有効なコード')+' <b class="tsec-count">')+active.length+('</b></span><span class="tsec-right">'+T("nu_558e1b0ecd",'未受取が上')+'</span></div>')
    + '<div class="list-stack">'+(active.length ? active.map(function(c){ return row(c, true); }).join("") : ('<p class="badge-note">'+T("nu_700e44dae4",'現在有効なコードはありません。')+'</p>'))+'</div>'
    + ('<details class="ended-box"><summary>'+T("nu_0dd49a5c2e",'配布終了したコード（'))+ended.length+(T("nu_c32e5a891a",'件）')+'</summary><div class="list-stack">')+ended.map(function(c){ return row(c, false); }).join("")+'</div></details>';
}
// 文字をコピーする。使えないとき・ことわられたときは、今のサイト（codes.html の copyCode）と同じく
// 見えない入力欄を使うやりかたでコピーする（iPhone の Safari でも選べるように setSelectionRange も使う）
function copyText(text){
  return new Promise(function(resolve, reject){
    function legacy(){
      try{
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;";
        document.body.appendChild(ta);
        ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, text.length);
        var ok = document.execCommand("copy");
        ta.remove();
        if(ok) resolve(); else reject(new Error("copy"));
      }catch(e){ reject(e); }
    }
    try{
      if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(resolve, legacy);
      else legacy();
    }catch(e){ legacy(); }
  });
}
function bindCopyButtons(root){
  root.querySelectorAll(".copy-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var code = btn.getAttribute("data-code");
      copyText(code).then(function(){
        btn.classList.add("done"); toast(T("nu_4773671744", "「{code}」をコピーしました", {code: code}));
        setTimeout(function(){ btn.classList.remove("done"); }, 1200);
      }, function(){ toast(T("nu_2b0e66c982", "コピーできませんでした。コードを長おしして選んでください")); });
    });
  });
  root.querySelectorAll(".recv-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      var code = btn.getAttribute("data-recv"), rec = receivedCodes();
      if(rec[code]) delete rec[code]; else rec[code] = true;
      try{ localStorage.setItem(RECEIVED_KEY, JSON.stringify(rec)); }catch(e){}
      var on = !!rec[code];
      btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on);
      btn.textContent = on ? T("nu_ae06b52017","✓ 受取済") : T("nu_88f12f0930","○ 未受取");
      var rowEl = btn.closest(".code-row");
      if(rowEl){
        rowEl.classList.toggle("received", on);
        // 未受取を上・受取済を下へ並べ替え（同じ状態の中は新しい順のまま）
        var list = rowEl.parentNode;
        var rows = Array.prototype.slice.call(list.querySelectorAll(":scope > .code-row"));
        rows.sort(function(a, b){
          var ra = a.classList.contains("received") ? 1 : 0, rb = b.classList.contains("received") ? 1 : 0;
          return ra - rb || Number(a.getAttribute("data-order")) - Number(b.getAttribute("data-order"));
        });
        rows.forEach(function(r){ list.appendChild(r); });
        rowEl.classList.add("moved");
        setTimeout(function(){ rowEl.classList.remove("moved"); }, 700);
      }
      toast(on ? T("nu_275ac1aec4","受け取り済みにしました") : T("nu_23ee9fe63b","未受取に戻しました"));
    });
  });
}
function renderCodes(){ infoTab = "codes"; renderInfo(); }
function renderEvents(){ infoTab = "event"; renderInfo(); }
function renderFaq(){ infoTab = "faq"; renderInfo(); }

/* ---------- Q&A（js/data-faq.js：質問・要望・不具合と、その対応状況） ---------- */
var faqCat = "all";
var FAQ_CAT_LABEL = { question:T("nu_d22bda0a67","質問"), request:T("nu_222697e53d","要望"), bug:T("nu_9863aa269b","不具合") };
var FAQ_STATUS_LABEL = { fixed:T("nu_bf201ca41c","修正済み"), progress:T("nu_907aff49fe","対応中"), considering:T("nu_a1cc90cf6b","検討中"), wontfix:T("nu_a3c5df081d","対応見送り") };
function faqListHTML(){
  var list = FAQ_DATA.slice().reverse().filter(function(f){ return faqCat === "all" || f.category === faqCat; });
  return '<div class="seg even sub" role="tablist" style="margin:0 0 4px;">'
    + [["all",T("nu_271d1ff5e9","すべて")],["question",T("nu_dfeb7e1b47","質問")],["request",T("nu_efd86ca4e9","要望")],["bug",T("nu_6f2a029e4f","不具合")]].map(function(t){ return '<button role="tab" aria-selected="'+(faqCat===t[0])+'" data-faq-cat="'+t[0]+'">'+t[1]+'</button>'; }).join("")
    + '</div><div class="accordion">' + list.map(function(f){
      return '<div class="acc-item">'
        + '<button class="acc-q"><span><span class="faq-tag '+f.category+'">'+FAQ_CAT_LABEL[f.category]+'</span>'+(f.status ? '<span class="faq-status '+f.status+'">'+(FAQ_STATUS_LABEL[f.status]||f.status)+'</span>' : '')+'<span class="faq-q">'+escHTML(TD("faqData.question", f.id, f.question))+'</span></span>'+chevIcon()+'</button>'
        + '<div class="acc-a"><div class="acc-a-in">'+escHTML(TD("faqData.answer", f.id, f.answer)).replace(/\n/g,"<br>")+'</div></div>'
      + '</div>';
    }).join("") + '</div>';
}

/* ---------- 商店（トレンド商店：js/data-shop.js。シーズンごとに、ファッション・家具・その他に分けて表示し、
   購入済みをチェックできる。終了したシーズンは畳んでおく） ---------- */
var SHOP_KEY = S.KEYS.shopChecked;
var shopRevealed = {};
var SHOP_CATS = [
  { category:"fashion", label:T("nu_fde5cffeef","ファッション"), subs:[["hat",T("nu_a6c2e55531","帽子系")],["top",T("nu_bbec9317fd","トップス系")],["bottom",T("nu_c057b0760a","ボトムス系")],["setup",T("nu_ffe8086194","セットアップ系")],["shoes",T("nu_6e0cf5e05a","靴系")],["accessory",T("nu_c989edea74","装飾系")],["petCostume",T("nu_2876db03a6","ペット衣装系")]] },
  { category:"furniture", label:T("nu_402edb35d5","家具") },
  { category:"other", label:T("nu_38d0f6eaf2","その他") }
];
function renderShop(){
  withAsset("shop", ["Trend Shop",T("nu_db46e5bcbe","トレンド商店")], T("nu_1688f444f3","シーズンごとのトレンド商店の商品と価格です。買ったものにチェックを付けて管理できます。"), function(data){
    var wrap = document.getElementById("pageBody");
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
        var head = '<div class="shop-season'+(ended?" ended":"")+'"><div class="shop-season-name">'+(ended?"⚠️ ":"📍 ")+escHTML(s.label)+(ended?T("nu_314c2d6a72"," は終了しています"):T("nu_83498f39d0"," 開催中"))+'</div>'
          + '<div class="shop-season-period">'+s.start.split(" ")[0]+' 〜 '+s.end.split(" ")[0]+'</div>'
          + '<div class="pet-progress" style="margin:8px 0 0;"><span>'+done+' / '+items.length+'</span><div class="meter"><i style="width:'+(done/items.length*100)+'%"></i></div></div></div>';
        if(ended && !shopRevealed[k]) return head + '<button class="more-btn" data-reveal="'+k+(('" style="margin:10px auto 18px;display:block;">'+T("nu_3b112cedf5",'アイテム一覧を表示'))+'</button>');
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
    + '<div class="img-wrap"><button class="check-btn'+(on?" checked":"")+'" data-shop-check="'+it.id+'" aria-pressed="'+on+'" aria-label="'+escHTML(it.name)+(T("nu_2931d03f75",'を購入済みにする')+'">')+checkSquareIcon(on)+'</button><img src="'+imgSrc(it.img)+'" alt=""></div>'
    + '<div class="item-name">'+escHTML(it.name)+'</div>'
    + '<div class="tile-price">'+curIcon(CUR_IMG[cur] ? cur : "fescoin", 14)+it.price.toLocaleString()+'</div>'
    + (it.limit != null ? '<div class="tile-sub">'+T("nu_limit_n", "上限{n}個", {n: it.limit})+'</div>' : '')
  + '</div>';
}

/* ---------- オーダートレンド（商品注文＝オーダーチケットで過去に入荷したトレンドアイテム：
   js/data-order-trend*.js。入手済みにチェックしたものは各シーズンの一番下へ移動する） ---------- */
var OT_KEY = S.KEYS.orderTrendOwned;
var otState = { season:"all", category:"all", currency:"all", q:"" };
var OT_CAT_ORDER = { clothing:0, furniture:1, other:2 };
function renderOrderTrend(){
  withAsset("ordertrend", ["Order Trend",T("nu_4d8aa6643b","オーダートレンド")], T("nu_6c128905e4","商品注文（オーダーチケット）で過去に入荷したトレンドアイテムの一覧です。入手したものにチェックできます。"), function(data){
    var wrap = document.getElementById("pageBody");
    var seasonKeys = Object.keys(data.seasons).sort(function(a,b){ return data.seasons[a].order - data.seasons[b].order; });
    wrap.innerHTML =
      ('<div class="subcats" role="tablist" aria-label="'+T("nu_bdc83104c6",'シーズン')+'"><button role="tab" data-ot-season="all">'+T("nu_38bc9cc97f",'すべて')+'</button>')
      + seasonKeys.map(function(k){ return '<button role="tab" data-ot-season="'+k+'">'+escHTML(data.seasons[k].label)+'</button>'; }).join("") + '</div>'
      + ('<div class="ot-filters"><div class="seg" role="tablist" aria-label="'+T("nu_0bdcdab946",'カテゴリ')+'">')
      +   [["all",T("nu_772e68aba9","すべて")],["clothing",T("nu_4c51d42f65","服")],["furniture",T("nu_fdee7964ef","家具")],["other",T("nu_606e2a5acf","その他")]].map(function(t){ return '<button role="tab" data-ot-cat="'+t[0]+'">'+t[1]+'</button>'; }).join("")
      + ('</div><div class="seg" role="tablist" aria-label="'+T("nu_af986a9d67",'必要アイテム')+'">')
      +   [["all",T("nu_79f347c376","すべて")],["coin",curIcon("coin",16)],["heart_ishi",curIcon("heart_ishi",16)],["negaiboshi",curIcon("negaiboshi",16)]].map(function(t){ return '<button role="tab" data-ot-cur="'+t[0]+'">'+t[1]+'</button>'; }).join("")
      + '</div></div>'
      + '<div class="toolbar"><div class="searchrow"><label class="searchbox">'+searchIcon()+'<input type="search" id="otSearch" placeholder="'+T("nu_7781fc5175",'アイテム名で検索')+'" aria-label="'+T("nu_search",'検索')+'" value="'+escHTML(otState.q)+'"></label></div>'
      + ('<div class="metarow"><span><b class="num" id="otCount">0</b> '+T("nu_90c6614d11",'件')+'</span><span id="otOwnedCount"></span></div></div>')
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
      document.getElementById("otOwnedCount").textContent = T("nu_4a4e26f0ec","入手済み ")+items.filter(function(it){ return owned[it.id]; }).length;
      var content = document.getElementById("otContent");
      if(!items.length){ content.innerHTML = ('<p class="badge-note">'+T("nu_9d4cb36797",'該当するアイテムがありません')+'</p>'); return; }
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
        return '<div class="ot-season-title">'+escHTML(s.label)+(s.packImg ? '<span class="ot-pack"><img src="'+imgSrc(s.packImg)+'" alt="">'+T("nu_ot_pack", "一部建材に{pack}材料パックを使用", {pack: escHTML(s.packName)})+'</span>' : '')+'</div>'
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
  if(it.stampsRequired != null) sub.push(curIcon("orderticket",13)+T("nu_583d7fcd20","必要チケット:")+it.stampsRequired);
  if(it.arrivalDays != null) sub.push(T("nu_50456653a7","入荷まで:")+it.arrivalDays+T("nu_f8caa46bf1","日"));
  if(it.packCount != null) sub.push(it.packCount === 0 ? T("nu_aeb0927d67","製作パック不要") : T("nu_098f6f724c","1個分の材料パック:")+it.packCount);
  return '<div class="titem'+(on?" is-comp ot-owned":"")+'">'
    + '<div class="img-wrap"><button class="check-btn'+(on?" checked":"")+'" data-ot-check="'+it.id+'" aria-pressed="'+on+('" aria-label="'+T("nu_a20334bdbb",'入手済みにする')+'">')+checkSquareIcon(on)+'</button>'+(imgSrc(it.img) ? '<img src="'+imgSrc(it.img)+'" alt="">' : '<div class="emoji-fallback">📦</div>')+'</div>'
    + '<div class="item-name'+(it.name?"":" unconfirmed")+'">'+escHTML(it.name || it.note || T("nu_7c4a4818d0","？"))+'</div>'
    + '<div class="tile-price">'+curIcon(it.currency, 14)+it.price.toLocaleString()+(it.originalPrice != null ? ' <s>'+it.originalPrice.toLocaleString()+'</s>' : '')+(it.discountPercent != null ? ' <span class="ot-off">'+it.discountPercent+'%OFF</span>' : '')+'</div>'
    + (sub.length ? '<div class="tile-sub">'+sub.join("<br>")+'</div>' : '')
  + '</div>';
}

/* ---------- 場所動画（本サイト videos.html と同じ表示：タブ＋日付の開閉カード。開くとその日の動画（縦長）を埋め込みで再生） ----------
   ・並びは新しい順（同じ日付なら、メモの時刻から読み取った開始時刻が新しいものを上）
   ・タブを開いたとき、直近の動画は最初から開いておく（流星雨＝開始から24時間、虹の日＝開始から6時間、ピンクバブル＝その週の間） */
var videoCat = "pink_bubble";
var videoOpenIds = null;
var VIDEO_CATS = { pink_bubble:{ label:T("nu_d61c93d289","ピンクバブル") }, rainbow_day:{ label:T("nu_c4d354ad5b","虹の日") }, meteor_shower:{ label:T("nu_7ac2eff02e","流星雨") } };
var VIDEO_SVG = {
  bubbles:'<circle cx="10" cy="13" r="6"/><circle cx="17" cy="7.5" r="3"/><circle cx="8" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="6.5" r="0.6" fill="currentColor" stroke="none"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v3.6M16 3v3.6"/>'
};
function videoSvg(name, size){ return '<svg class="icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+VIDEO_SVG[name]+'</svg>'; }
function videoTabIcon(cat){
  if(cat === "pink_bubble") return videoSvg("bubbles", 14);
  return weatherIconHTMLByName(cat === "rainbow_day" ? "虹" : "流星雨", 14);
}
function videoFormatDate(str){ var d = str.split("-"); return Number(d[0])+"/"+Number(d[1])+"/"+Number(d[2]); }
function videoJstMidnight(dateStr){ var t = Date.parse(dateStr + "T00:00:00Z"); return isNaN(t) ? NaN : t - 9 * 3600000; }
function videoEventInfo(v){
  var base = videoJstMidnight(v.date);
  if(isNaN(base)) return null;
  var HOUR = 3600000;
  if(v.category === "pink_bubble"){ var st = base + 6 * HOUR; return { start:st, end:st + 7 * 24 * HOUR, windowMs:0 }; }
  var m = /^(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})/.exec(v.note || "");
  var start = m ? base + (parseInt(m[1],10) * 60 + parseInt(m[2],10)) * 60000 : base;
  var end = m ? base + (parseInt(m[3],10) * 60 + parseInt(m[4],10)) * 60000 : base + 24 * HOUR;
  return { start:start, end:end, windowMs: v.category === "meteor_shower" ? 24 * HOUR : 6 * HOUR };
}
function videoSortedList(cat){
  return VIDEO_DATA.filter(function(v){ return v.category === cat; }).slice().sort(function(a, b){
    var sa = (videoEventInfo(a) || {}).start || 0, sb = (videoEventInfo(b) || {}).start || 0;
    return sb - sa;
  });
}
function videoIdOf(v, i){ return v.category + "_" + v.date + "_" + i; }
function videoDefaultOpenIds(cat){
  var now = Date.now(), ids = {};
  videoSortedList(cat).forEach(function(v, i){
    var info = videoEventInfo(v); if(!info) return;
    var open = info.windowMs === 0 ? (now >= info.start && now < info.end) : (now >= info.start && now < info.start + info.windowMs);
    if(open) ids[videoIdOf(v, i)] = true;
  });
  return ids;
}
function setVideoCat(cat){ videoCat = cat; videoOpenIds = videoDefaultOpenIds(cat); renderVideos(); }
function renderVideos(){
  if(!videoOpenIds) videoOpenIds = videoDefaultOpenIds(videoCat);
  var list = videoSortedList(videoCat);
  document.getElementById("page").innerHTML =
    phBand("Spot Videos", T("nu_45da2a0af4","場所動画"), T("nu_833809f167","ピンクバブル・虹の日・流星雨の発生記録動画"))
    + '<div class="wrap">'
    +   '<div class="seg even" role="tablist" style="margin:14px 0 0;">'+Object.keys(VIDEO_CATS).map(function(c){ return '<button role="tab" aria-selected="'+(videoCat===c)+'" data-video-cat="'+c+'"><span class="video-tab-ico">'+videoTabIcon(c)+'</span>'+VIDEO_CATS[c].label+'</button>'; }).join("")+'</div>'
    +   '<div class="video-list">' + (list.length ? list.map(function(v, i){
          var id = videoIdOf(v, i), isOpen = !!videoOpenIds[id];
          return '<div class="video-card'+(isOpen?" open":"")+'">'
            + '<button type="button" class="video-question" data-video-toggle="'+id+'" aria-expanded="'+isOpen+'">'
            +   '<span class="video-icon">'+videoSvg("calendar", 15)+'</span>'
            +   '<span class="video-title">'+videoFormatDate(v.date)+'</span>'
            +   '<span class="video-arrow">▼</span>'
            + '</button>'
            + '<div class="video-answer"><div class="video-answer-inner">'
            +   (isOpen
                  ? '<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.videoId)+'" title="'+videoFormatDate(v.date)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
                    + (v.note ? '<div class="video-note">'+escHTML(v.note)+'</div>' : '')
                    + '<a class="video-yt" href="https://www.youtube.com/watch?v='+encodeURIComponent(v.videoId)+(('" target="_blank" rel="noopener">'+T("nu_f06b4c848a",'再生できないときはYouTubeで開く'))+'</a>')
                  : '')
            + '</div></div>'
          + '</div>';
        }).join("") : ('<div class="video-empty">'+T("nu_d35c3b4051",'まだ動画がありません')+'</div>')) + '</div>'
    + '</div>';
  document.querySelectorAll("[data-video-cat]").forEach(function(b){ b.addEventListener("click", function(){ setVideoCat(b.getAttribute("data-video-cat")); }); });
  document.querySelectorAll("[data-video-toggle]").forEach(function(b){ b.addEventListener("click", function(){
    var id = b.getAttribute("data-video-toggle");
    if(videoOpenIds[id]) delete videoOpenIds[id]; else videoOpenIds[id] = true;
    var y = window.scrollY; renderVideos(); window.scrollTo(0, y);
  }); });
}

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

var MAP_CAT_TABS = [["npc","NPC"],["shop",T("nu_6da91a079f","ショップ")],["busstop",T("nu_2a44390543","バス停")],["animal",T("nu_a899a6edb8","動物")],["event",T("nu_ea94e6b3d2","イベント")]];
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
var MAP_CREATURE_LABELS = { fish:T("nu_0c32938f7a","魚"), bug:T("nu_ab05c87fbb","虫"), bird:T("nu_382663dca3","野鳥") };
var mapInstanceSeq = 0;
var MAP_LINK_LOCATIONS = (HD && HD.mapLinkLocations) || {};

// 図鑑詳細の「地図で見る」を出すかどうか（本サイト js/main.js の hasMapLink と同じ条件）。
// マップのデータ本体は遅延読み込みのため、リンク対象の場所名だけはページ内に持っておく
function hasMapLink(location){ return !!(location && MAP_LINK_LOCATIONS[location]); }

function createMapView(host, opts){
  opts = opts || {};
  var M = (HD && HD.map) || HATOPI_ASSET.map.data;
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
    +     ('<button type="button" class="map-zoom-btn" data-zoom="in" aria-label="'+T("nu_13f39a8d26",'拡大')+'">'+T("nu_1cf4fe3cbc",'＋')+'</button>')
    +     ('<button type="button" class="map-zoom-btn" data-zoom="out" aria-label="'+T("nu_84aece1b9b",'縮小')+'">'+T("nu_f9e55ea11e",'－')+'</button>')
    +   '</div>'
    + '</div>'
    + '<div class="map-info-card">'
    +   '<div class="map-info-card-body"><div class="map-info-card-cat"></div><div class="map-info-card-name"></div></div>'
    +   ('<button type="button" class="map-info-card-zoom" style="display:none;" aria-label="'+T("nu_079729a1e6",'ここを拡大表示')+'"></button>')
    +   '<button type="button" class="map-info-card-action" style="display:none;"></button>'
    +   ('<button type="button" class="map-info-card-close" aria-label="'+T("nu_da8ceaeb3b",'閉じる')+'">')+mapIcon("close",14)+'</button>'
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
    M.mapBusStops.forEach(function(p){ list.push({ cat:"busstop", img:imgSrc("map:bus-stop"), icon:"🚌", name:T("nu_5830cd7245","バス停"), x:p.x, y:p.y }); });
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
        ? '<div class="map-pin-label">'+escHTML(TD("ja.name", p.name, p.name))+'</div>'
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
    var jp = jstNowParts(), h = jp.h;
    var win = h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3;
    var name = dayWindowWeatherName(jp.y, jp.m, jp.d, win);
    return { zone: ZONE_BY_WINDOW[win], weather: name ? (WEATHER_DEX_CATEGORY[name] || name) : W(null), cat: weatherCatForCheck(name) };
  }

  function renderDetailModal(catLabel, name, groups, onZoom){
    var modal = ensureAreaDetailModal();
    modal.querySelector(".area-detail-cat").textContent = catLabel;
    modal.querySelector(".area-detail-name").textContent = name;
    var zoomBtn = modal.querySelector(".area-detail-zoom-btn");
    zoomBtn.innerHTML = mapIcon("search",13)+('<span>'+T("nu_079729a1e6",'ここを拡大表示')+'</span>');
    zoomBtn.onclick = function(){ onZoom(); closeAreaDetailModal(); infoCard.classList.remove("show"); };
    var wz = currentWeatherAndZone();
    modal.querySelector(".area-detail-now-context").textContent = T("nu_bd4f4442d1","現在の判定：") + wz.weather + T("nu_4dd7f73d50","・") + (MAP_ZONE_LABELS[wz.zone] || wz.zone);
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
      list.innerHTML = ('<div class="area-detail-empty">'+T("nu_418d3b8f3b",'まだ情報がありません')+'</div>');
    }else{
      var nowHtml = groupsHtml(nowBy), notNowHtml = groupsHtml(notNowBy);
      list.innerHTML =
        (nowHtml ? '<div class="area-detail-availability-title is-now">'+mapIcon("check",13)+('<span>'+T("nu_886338d4e0",'今出現中')+'</span></div>')+nowHtml
                 : ('<div class="area-detail-empty">'+T("nu_1a1d89f90f",'今は出現しているものがありません')+'</div>'))
        + (notNowHtml ? '<div class="area-detail-availability-title is-not-now">'+mapIcon("close",11)+('<span>'+T("nu_ef022df329",'今は出現していない')+'</span></div><div class="area-detail-notnow">')+notNowHtml+'</div>' : '');
    }
    modal.style.display = "block";
    modal.scrollTop = 0;
  }
  function openAreaDetail(area, kind){
    renderDetailModal(kind === "big" ? T("nu_334b9f6257","大エリア") : T("nu_2632c372f9","エリア"), area.name ? area.name : area.key + T("nu_b13e171ff7","？"), getCreaturesForLocations(locationsByAreaKey[area.key] || {}), function(){ zoomToArea(area); });
  }

  // ── 情報カード ──
  var CAT_LABEL = { landmark:T("nu_feb2608bc6","地名"), poi:T("nu_25ff4eac2f","地名"), npc:"NPC", shop:T("nu_8b2acffe10","ショップ"), busstop:T("nu_90c5b474f8","バス停"), animal:T("nu_0964cb0d0b","動物"), event:T("nu_0093dd11e2","イベント") };
  function showPinInfo(p){
    infoName.textContent = p.name;
    infoCat.textContent = CAT_LABEL[p.cat] || "";
    infoCat.classList.remove("is-area");
    infoZoom.style.display = "none";
    var eventGroups = p.cat === "event" && p.key ? getCreaturesForEventKey(p.key) : null;
    if(eventGroups){
      var pins = M.mapEvents.filter(function(e){ return e.key === p.key; });
      infoAction.style.display = "";
      infoAction.innerHTML = ('<span>'+T("nu_382be66510",'くわしく見る')+'</span>');
      infoAction.onclick = function(){ renderDetailModal(T("nu_1c83a8079d","イベント"), p.name, eventGroups, function(){ zoomToEventPins(pins); }); };
    }else{
      infoAction.style.display = "none";
    }
    infoCard.classList.add("show");
    selectedArea = null; selectedAreaMultiKeys = null;
    applyAreaSelection();
  }
  function showAreaInfo(area, kind){
    infoCat.textContent = kind === "big" ? T("nu_b8cf573ed8","大エリア") : T("nu_7b34370731","エリア");
    infoCat.classList.add("is-area");
    infoName.textContent = area.name ? area.name : area.key + T("nu_53a73c72b2","？");
    infoZoom.style.display = "";
    infoZoom.innerHTML = mapIcon("search",15);
    infoZoom.onclick = function(){ zoomToArea(area); };
    infoAction.style.display = "";
    infoAction.innerHTML = ('<span>'+T("nu_382be66510",'くわしく見る')+'</span>');
    infoAction.onclick = function(){ openAreaDetail(area, kind); };
    infoCard.classList.add("show");
    selectedArea = { area:area, kind:kind }; selectedAreaMultiKeys = null;
    applyAreaSelection();
  }
  function showMultiAreaInfo(areas){
    infoCat.textContent = T("nu_7f62c0edc2","登場エリア");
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
    + ('<div class="area-detail-section-title">'+T("nu_aed837c203",'ここで見つかる生き物')+'</div>')
    + '<div class="area-detail-now-context"></div>'
    + '<div class="area-detail-list"></div>'
    + ('<div style="text-align:center;margin-top:20px;"><button type="button" class="area-detail-close">'+T("nu_f348ad5339",'閉じる')+'</button></div>')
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
  withAsset("map", ["World Map",T("nu_e2a586d3ae","マップ")], T("nu_a7a172ba0f","ドラッグで移動・ピンチ／ホイールで拡大縮小できます"), function(){
    var q = REAL_URLS ? new URLSearchParams(location.search) : null;
    if(q && q.get("embed") === "1") document.body.classList.add("embed-mode");
    createMapView(document.getElementById("pageBody"), q && q.get("loc") ? { loc: q.get("loc") } : undefined);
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
    modal.innerHTML = ('<div class="map-embed-box"><button type="button" class="map-embed-close" aria-label="'+T("nu_b473ce38df",'閉じる')+'">')+mapIcon("close",14)+'</button><div class="map-embed-body"></div></div>';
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

/* ---------- アート（しょうかい。ツールは本サイトの art-create.html などの専用ページ） ---------- */
function renderArt(){
  // 本サイトでは同じサイトの art-create.html へ。試作（アーティファクト）では公開中の本サイトのページを別のタブで開く
  var artHref = REAL_URLS ? "art-create.html" : "https://ram1x7.github.io/heartopilist/art-create.html";
  document.getElementById("page").innerHTML =
    phBand("Art Tools", T("nu_61d8b1d90e","アート作成ツール"), T("nu_166a6bbad2","マイデザイン用のドット絵を作成できるツールです。"))
    + '<div class="wrap"><div class="feature-card rv"><div class="ico">🎨</div>'
    +   ('<h2 style="margin-bottom:8px;">'+T("nu_eb11d46688",'ドット絵エディタ')+'</h2>')
    +   ('<p style="color:var(--ink2);font-size:13.5px;max-width:48ch;margin:0 auto 16px;">'+T("nu_8e18cf39e8",'画像の読み込み・ドット変換・3Dプレビューなど、実際のツールは別画面の専用エディタです。')+'</p>')
    +   ('<a class="btn solid" href="'+artHref+'"'+(REAL_URLS ? '' : ' target="_blank" rel="noopener"')+' style="display:inline-flex;align-items:center;justify-content:center;width:auto;padding:0 24px;text-decoration:none;">'+T("nu_552d9347e5",'エディタを開く')+'</a>')
    + '</div></div>';
}

/* ---------- アプデ履歴（js/data-updates.js：過去のアップデート後ポップアップの記録。新しい順） ---------- */
function renderUpdates(){
  document.getElementById("page").innerHTML =
    phBand("Updates", T("nu_05ae27cd45","アップデート履歴"), T("nu_9c13e37cfc","サイトの更新履歴です。"))
    + '<div class="wrap"><div class="timeline" id="tl"></div></div>';
  document.getElementById("tl").innerHTML = UPDATES_DATA.slice().reverse().map(function(u){
    return '<div class="tl-item">'
      + '<div class="tl-date num">'+escHTML(u.date)+(u.version ? '　ver.'+escHTML(u.version) : '')+'</div>'
      + '<div class="tl-title">'+escHTML(u.title)+'</div>'
      + '<div class="tl-body">'+updateBodyHTML(u.body)+'</div>'
    + '</div>';
  }).join("");
}

/* ---------- アップデートのお知らせ（本サイト js/update-popup.js と同じ決まり） ----------
   最新のお知らせ（UPDATES_DATA の最後）をまだ見ていないときだけ、ページを開いたときに1回出す。
   見たかどうかは lastSeenUpdateId（今と同じ保存名）。アプデ履歴のページでは出さない。
   はじめて来た人（図鑑に何も記録していない）には出さず、今の分を見たことにする */
// お知らせの本文（js/data-updates.js）：本サイトと同じく <br>・<strong>・強調の <span> だけを生かし、ほかはそのまま文字として出す
function updateBodyHTML(raw){
  var h = String(raw || "").replace(/<br>\s*/g, "\n").replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }).replace(/\n\s*/g, "<br>");
  h = h.replace(/&lt;(\/?)strong&gt;/g, "<$1strong>");
  var SPAN = /&lt;span style=&quot;color:#b1503b; font-weight:700;&quot;&gt;/g;
  var open = (h.match(SPAN) || []).length, close = (h.match(/&lt;\/span&gt;/g) || []).length;
  if(open && open === close) h = h.replace(SPAN, '<span class="tl-em">').replace(/&lt;\/span&gt;/g, "</span>");
  return h;
}
var updatePopupDone = false;
function maybeShowUpdatePopup(){
  if(updatePopupDone) return;
  updatePopupDone = true;
  if(routeKey() === "updates" || !UPDATES_DATA.length) return;
  var latest = UPDATES_DATA[UPDATES_DATA.length - 1];
  var KEY = S.KEYS.lastSeenUpdateId, seen = null;
  try{ var raw = localStorage.getItem(KEY); seen = raw === null ? null : Number(raw); }catch(e){}
  var setSeen = function(){ try{ localStorage.setItem(KEY, String(latest.id)); }catch(e){} };
  if(seen === null){
    var engaged = false;
    try{ var cd = JSON.parse(localStorage.getItem(S.KEYS.creatureComp) || "null"); engaged = !!(cd && Object.keys(cd).length); }catch(e){}
    if(!engaged){ setSeen(); return; }
    seen = 0;
  }
  if(seen >= latest.id) return;
  var body = updateBodyHTML(latest.body);
  var ov = document.createElement("div");
  ov.className = "up-overlay";
  ov.innerHTML = '<div class="up-box" role="dialog" aria-modal="true" aria-labelledby="upTitle">'
    + '<div class="up-head"><span class="up-icon">'+bellIcon()+'</span><div><div class="up-date num">'+escHTML(latest.date)+'</div><div class="up-title" id="upTitle">'+escHTML(latest.title)+'</div></div></div>'
    + '<div class="up-body">'+body+'</div>'
    + '<a class="up-link" href="#updates">'+T("update_popup_history_link", "アプデ履歴ページで過去の更新も見られます")+' →</a>'
    + '<button type="button" class="btn solid up-close">'+T("update_popup_close", "閉じる")+'</button>'
    + '</div>';
  var close = function(){ setSeen(); ov.remove(); };
  ov.addEventListener("click", function(e){ if(e.target === ov) close(); });
  ov.querySelector(".up-close").addEventListener("click", close);
  ov.querySelector(".up-link").addEventListener("click", function(){ setSeen(); ov.remove(); });
  document.body.appendChild(ov);
  ov.querySelector(".up-close").focus({ preventScroll: true });
}

/* ---------- このページの見かた（ぷちぷら図鑑と同じ形：ページ見出しの「？このページの見かた」から開く。
   まだ開いていないページのボタンには赤い点を付け、開いたページは hatopiUi_helpSeen に記録する） ---------- */
var HELP = {
  home:[[T("nu_fec4c454dd","このページで分かること"),T("nu_565bd87925","今日の天気、蛍石・オークの木の場所、今日やること、お知らせ、カレンダーなど、毎日見たい情報をまとめています。")],
    [T("nu_de234f7934","使い方"),T("nu_4d2784451b","「今日やることリスト」で、定時クエストや毎日更新系の作業にチェックを付けられます。カレンダーの日付をおすと、その日の6時間ごとの天気が見られます。「図鑑と一覧」から、それぞれのページへ進めます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_be92564591","毎日更新系は、朝6:00から次の日の5:59までを1日として切りかわります。カレンダーの●は、イベント・ガチャ・ギフトコードがはじまる日やおわる日です。")],
    [T("nu_srv_label","サーバー"),T("nu_srv_help","時計の横のサーバー選択で表示時刻を切り替えられます。出現判定自体は常に日本時間（JST）基準で、表示のみ選んだサーバーの時間帯に変換されます。")]],
  now:[[T("nu_fec4c454dd","このページで分かること"),T("nu_499a4dced4","今の天気と時間帯に合わせて、今つかまえられる生き物や、作れる彫刻をまとめてのせています。")],
    [T("nu_5f5e16ca0b","使い方"),T("nu_59f7f45d23","上のボタンで、魚・虫・鳥などに分けて見られます。名前で検索もできます。右下の「虫リポップ」をおすと、虫のリポップタイマーが大きく開きます。虫を捕まえた瞬間に「1分タイマー開始」をおすと、また出てくるまでの1分をはかります。ダブルバブルで2匹とれたときは「ダブルバブル」をおすと、タイマーは1つのまま捕獲数が2つふえます。「▾」で小さくもどせます。検索のらんの横の「絞り込み」で、出現モード（今出現するもの全て・今の天気限定・今は出現しない・すべて）や、シーズン・フェス限定のみ、レベルのはんいをえらべます。右の並べかえで、レベル順・未コンプ順・未認証順・売値順にできます。カードをおすと、くわしい情報が出ます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_3a4f333ec9","天気と時間帯がかわると、出てくるものもかわります。「今の天気限定」は、ふだんは出ない、今の天気のときだけ出る生き物です。かぼちゃは、出現モードに関係なくいつも出ます。")]],
  zukan:[[T("nu_fec4c454dd","このページで分かること"),T("nu_a211982ae6","生き物・料理・園芸・雪像・砂像・かぼちゃ・貝殻をのせています。いる場所や時間帯・天気、売ったときの値段などが分かります。")],
    [T("nu_acb8443f58","使い方"),T("nu_7fc71f9794","カードをおすと、くわしい情報が出ます。カードの★でコンプ、メダルで認証（認証マスター）を記録できます。検索のらんの横の「絞り込み」で、まだコンプしていないものや、出現場所などにしぼりこめます。図鑑番号順・レベル順・売値順に並べかえもできます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_cd9867c35a","くわしい情報の「地図で見る」をおすと、ページを移らずにマップでその場所を見られます。「作物」のくわしい情報では、収穫通知（通常モード・草抜きモード）をセットでき、カードとホームに残りの時間が出ます。おわったシーズン・フェスの限定のものは、下にまとめています。")]],
  pet:[[T("nu_fec4c454dd","このページで分かること"),T("nu_a5659c377f","ペットごとに、あげたエサと、好きなもの・きらいなものを記録できます。")],
    [T("nu_4973cb7bc0","使い方"),T("nu_ac9f44e99d","イヌかネコをえらんで、ペットを追加します（13匹まで）。エサの画像をおすと「あげた」になります。好き・きらいのボタンでも記録できます。名前の変更・記録のリセット・削除もできます。")]],
  "info/event":[[T("nu_fec4c454dd","このページで分かること"),T("nu_618e49ccc6","今やっているイベントと、これからはじまるイベント、おわったイベントが分かります。")],
    [T("nu_6f7acce541","使い方"),T("nu_89f63c646d","上のボタンで「開催中」「近日開催」「終了」に分けて見られます。それぞれの期間が見られます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_1dd34a2d88","時間は、とくに書いていなければ日本時間です。")]],
  "info/gacha":[[T("nu_fec4c454dd","このページで分かること"),T("nu_357d01c855","今出ているガチャと、これから出るガチャが分かります。")],
    [T("nu_6f7acce541","使い方"),T("nu_89f63c646d","上のボタンで「開催中」「近日開催」「終了」に分けて見られます。それぞれの期間が見られます。")]],
  "info/codes":[[T("nu_fec4c454dd","このページで分かること"),T("nu_47912b121f","今使えるギフトコードと、もらえるものが分かります。")],
    [T("nu_6021c80892","使い方"),T("nu_ad757bfecb","「コピー」をおして、ゲームの中で入力します。受け取ったら「受取済」をおすと、そのコードは下へ移ります。まちがえておしたときは、もう一度おすともどります。")]],
  "info/faq":[[T("nu_fec4c454dd","このページで分かること"),T("nu_52cc44d5f0","これまでにいただいた質問・要望・不具合の報告と、その答えをのせています。")],
    [T("nu_cdd1ad1dc6","使い方"),T("nu_59a2486c80","上のボタンで「質問」「要望」「不具合」に分けて見られます。質問をおすと、答えが出ます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_a5054f00cf","ここにない質問は、「お問い合わせ」のページから送れます。")]],
  achievements:[[T("nu_fec4c454dd","このページで分かること"),T("nu_48a2a2effe","実績バッジの一覧です。達成するための条件が分かります。")],
    [T("nu_c5141850e5","使い方"),T("nu_0d04c0d33b","カードの★をおすと、達成済みとして記録できます。カードをおすと、くわしい条件が出ます。上のボタンで「未達成」「達成済み」に分けて見られます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_adb772d8ca","隠し実績は、達成するまで名前を「？？？」にして、ヒントだけを出しています。")]],
  shop:[[T("nu_fec4c454dd","このページで分かること"),T("nu_f0b6daa050","シーズンごとのトレンド商店の商品と、値段が分かります。")],
    [T("nu_1645920a4b","使い方"),T("nu_145d28edd5","買ったものにチェックを付けると、そのシーズンのいちばん下へ移ります。おわったシーズンは閉じています。「アイテム一覧を表示」で開けます。")]],
  "order-trend":[[T("nu_fec4c454dd","このページで分かること"),T("nu_24989c77ff","商品注文（オーダーチケット）で、これまでに入荷したトレンドアイテムの一覧です。必要なアイテムや、入荷までの日数も分かります。")],
    [T("nu_8aaee3484e","使い方"),T("nu_3e8b4edac3","シーズン・カテゴリ（服・家具・その他）と、アイテム名の検索でさがせます。手に入れたものにチェックを付けると、うすく表示されます。")]],
  map:[[T("nu_fec4c454dd","このページで分かること"),T("nu_dde4a1fca3","ワールドマップで、NPC・ショップ・バス停・動物などの場所が分かります。")],
    [T("nu_f4b0897bc2","使い方"),T("nu_2d37044f82","ドラッグで動かし、ピンチやマウスのホイールで大きく・小さくできます。上のボタンで、出すピンの種類をえらべます。場所をおすと、くわしい情報が出ます。")]],
  videos:[[T("nu_fec4c454dd","このページで分かること"),T("nu_f598f33a95","ピンクバブル・虹の日・流星雨の発生記録動画です。")],
    [T("nu_b31551158f","現象を切り替え"),T("nu_88a37b015a","ピンクバブル・虹の日・流星雨のタブを切り替えられます。")],
    [T("nu_e3f90bdc4a","タップで動画再生"),T("nu_a9e3ef4ebb","日付をタップすると、その日の発生記録動画が展開表示されます。")]],
  art:[[T("nu_fec4c454dd","このページで分かること"),T("nu_7ec4a4a794","マイデザイン用のドット絵を作れるツールのしょうかいです。")],
    [T("nu_ed2ee72b2e","使い方"),T("nu_b0d1e083c8","「エディタを開く」をおすと、ツールの画面が開きます。")]],
  updates:[[T("nu_fec4c454dd","このページで分かること"),T("nu_49ea3297a6","はとぴ図鑑のアップデートの記録です。新しいものから順にのせています。")]],
  record:[[T("nu_fec4c454dd","このページで分かること"),T("nu_f4eec096e7","図鑑や実績などを、それぞれどれだけ記録したかが見られます。")],
    [T("nu_581954119f","使い方"),T("nu_d2472b1df7","記録をファイルにして残したり、そのファイルから記録をもどしたりできます。")],
    [T("nu_bfc0b0d7d8","知っておくとよいこと"),T("nu_feb842cb5c","記録は、このブラウザの中だけに残ります。ブラウザのデータを消すと記録も消えるので、ときどきバックアップをとっておくと安心です。")]]
};
HELP.foods = HELP.zukan; HELP.garden = HELP.zukan;
var HELP_NAME = { home:T("nu_56f1ebc922","ホーム"), now:T("nu_b9a83adc46","いま出現中"), zukan:T("nu_433459b7e6","はとぴ図鑑"), foods:T("nu_433459b7e6","はとぴ図鑑"), garden:T("nu_433459b7e6","はとぴ図鑑"), pet:T("nu_9a12dd1c42","ペット"), "info/event":T("nu_93acc5aaac","情報（イベント）"), "info/gacha":T("nu_4fd0c40550","情報（ガチャ）"), "info/codes":T("nu_3f72df4674","情報（ギフトコード）"), "info/faq":T("nu_6e63c4f92c","情報（Q&A）"),
  achievements:T("nu_019334a9f8","実績"), shop:T("nu_db46e5bcbe","トレンド商店"), "order-trend":T("nu_4d8aa6643b","オーダートレンド"), map:T("nu_e611acc151","マップ"), videos:T("nu_95e222ad32","場所動画"), art:T("nu_61d8b1d90e","アート作成ツール"), updates:T("nu_05ae27cd45","アップデート履歴"), record:T("nu_01bee81044","記録とバックアップ") };
var HELP_SEEN_KEY = S.UI_KEYS.helpSeen;
function helpKey(){
  var k = routeKey();
  if(k === "info" || k === "codes" || k === "events" || k === "faq") k = "info/" + infoTab;
  return k;
}
function helpSeen(){ var v = lsGet(HELP_SEEN_KEY, []); return Array.isArray(v) ? v : []; }
function helpBtn(){
  var k = helpKey();
  if(!HELP[k]) return "";
  return '<button type="button" class="ph-help'+(helpSeen().indexOf(k) === -1 ? " new" : "")+('" data-help aria-haspopup="dialog"><span class="hq" aria-hidden="true">?</span>'+T("nu_6ad766a4f9",'このページの見かた')+'</button>');
}
function openHelp(){
  var k = helpKey();
  if(!HELP[k]) return;
  var seen = helpSeen();
  if(seen.indexOf(k) === -1){ seen.push(k); lsSet(HELP_SEEN_KEY, seen); }
  document.querySelectorAll("#page .ph-help.new").forEach(function(b){ b.classList.remove("new"); });
  document.getElementById("helpBody").innerHTML =
    '<h2 class="help-name">'+escHTML(HELP_NAME[k] || "")+'</h2>'
    + HELP[k].map(function(h){ return '<h3 class="help-h">'+escHTML(h[0])+'</h3><p class="help-t">'+escHTML(h[1])+'</p>'; }).join("");
  openSheet(document.getElementById("helpSheet"));
}
document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("[data-help]")) openHelp(); });
/* ---------- このサイトについて（フッター・「もっと」に出すリンク） ---------- */
var SITE_LINKS = [
  ["faq",T("nu_05ed884658","よくある質問"),'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17v.5"/>'],
  ["record",T("nu_01bee81044","記録とバックアップ"),'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v2M12 18.5v2"/>'],
  ["privacy",T("nu_6bc76e56df","プライバシーポリシー"),'<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'],
  ["terms",T("nu_00b232d635","利用規約・免責事項"),'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'],
  ["contact",T("nu_44ff6d3faa","お問い合わせ"),'<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>']
];

/* ---------- プライバシーポリシー・利用規約・お問い合わせ（ぷちぷら図鑑と同じ構成。中身ははとぴ図鑑のしくみに合わせている） ---------- */
var L_DATE = T("nu_c6d8752de6","2026年12月9日"), L_OWNER = T("nu_61d637aa9b","らみ"), L_FORM_URL = "https://forms.gle/Ns7ZrJyv4b45v5QNA";
var GA_OFF_KEY = S.UI_KEYS.gaOff;
function extLink(u, t){ return '<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+t+'</a>'; }
var L_X = extLink("https://x.com/_Ram1x", "@_Ram1x");
function docHead(){ return ('<p class="doc-date">'+T("nu_a7ba5c3393",'はじめに作った日：'))+L_DATE+'</p>'; }
function docSec(n, t, body){ return '<section class="doc-sec"><h2><span class="doc-n">'+n+'</span>'+t+'</h2>'+body+'</section>'; }
function sendCard(name, co, info, why, links){
  return '<div class="send"><h3>'+name+'</h3><dl>'
    + ('<div><dt>'+T("nu_9f29a9e019",'送り先')+'</dt><dd>')+co+('</dd></div><div><dt>'+T("nu_00fdf0ca21",'送られる情報')+'</dt><dd>')+info+'</dd></div>'
    + ('<div><dt>'+T("nu_9891900d01",'使う目的')+'</dt><dd>')+why+('</dd></div><div><dt>'+T("nu_e4dc24a827",'送り先の決まり')+'</dt><dd>')+links+'</dd></div></dl></div>';
}
var G_PRIV = extLink("https://policies.google.com/privacy?hl=ja", T("nu_520135cb8a","Google プライバシーポリシー"));
function renderPrivacy(){
  var off = lsGet(GA_OFF_KEY, false) === true;
  document.getElementById("page").innerHTML = phBand("Privacy", "プライバシー<wbr>ポリシー", "はとぴ図鑑が、みなさんの情報をどうあつかうかについて。")
  + '<div class="wrap"><article class="doc">' + docHead()
  + '<p>はとぴ図鑑（このページでは「このサイト」と書きます）を作っている人（「運営者」と書きます）は、このサイトを使う人（「利用者」と書きます）の情報を、個人情報保護法などの法律を守って、次のようにあつかいます。</p>'

  + docSec(1, "集める情報",
      '<h3>(1) 利用者のスマホやパソコンの中にだけ保存する情報</h3>'
    + '<p>図鑑のコンプ・認証、実績、商店・オーダートレンドのチェック、ペットの記録、ギフトコードを受け取ったかどうか、今日やることリストのチェック、表示の設定（ライト／ダーク、下のナビの並びなど）は、利用者のブラウザの中（ローカルストレージ）にだけ保存します。これらの情報は、運営者やほかの会社などへは送られません。運営者が見ることもできません。</p>'
    + '<h3>(2) アクセス解析（サイトがどれくらい見られているかを調べるしくみ）で集める情報</h3>'
    + '<p>このサイトは、Google LLC のアクセス解析サービス「Google アナリティクス」を使っています。Google アナリティクスは Cookie（クッキー）を使って、見たページ、見た日時、どこから来たか、スマホ・パソコンやブラウザの種類、だいたいの地域（国や都道府県くらい）などの情報を集めます。これらは、全体の数（統計）として使います。</p>'
    + '<p class="doc-key"><b>アクセス解析で、個人情報（だれなのかがわかる情報）を集めることはありません。</b>このサイトは、名前・メールアドレス・電話番号・住所・ゲームのアカウントなど、だれなのかがわかる情報を Google アナリティクスに送りません。Cookie に保存される番号は、ブラウザごとにでたらめに作られるもので、運営者がこれを名前などと結びつけることはありません。また、このサイトの記録（コンプしたかどうかなど）も送りません。</p>'
    + '<h3>(3) 園芸の通知を使うときに送る情報</h3>'
    + '<p>園芸ページの「収穫・草抜きの通知」をオンにしたときだけ、通知をとどけるために、通知用の番号（FCM トークン）・作物の名前・通知する時刻を、このサイトの通知用サーバー（Google の Firebase）に送ります。通知をオンにしなければ、送られません。</p>'
    + '<h3>(4) お問い合わせで受け取る情報</h3>'
    + '<p>お問い合わせフォーム（Google フォーム）に書かれた内容と、X（旧Twitter）のダイレクトメッセージで送られた内容と、送った人のアカウントの情報を受け取ります。</p>'
    + '<h3>(5) サイトをとどけるサーバーが記録する情報</h3>'
    + '<p>このサイトは、GitHub, Inc. の「GitHub Pages」を使ってとどけています。GitHub は、安全を守るために、アクセスした人の IP アドレスなどを記録します。運営者は、この記録を手に入れたり見たりすることはできません。</p>')

  + docSec(2, "利用目的",
      '<p>集めた情報は、次のことのためだけに使います。</p><ul class="doc-list">'
    + '<li>記録の機能や表示の設定を使えるようにするため（スマホやパソコンの中だけで使われます）</li>'
    + '<li>園芸の通知を、えらんだ時刻にとどけるため</li>'
    + '<li>このサイトがどのように使われているかを知り、内容や使いやすさをよくするため</li>'
    + '<li>お問い合わせに答えたり、のっている内容のまちがいや不具合を直したりするため</li>'
    + '<li>いただいたお問い合わせとその答えを、「Q&amp;A」のページにのせるため（名前・ハンドルネーム・連絡先など、だれなのかがわかる情報はのせません。言葉を少し変えてのせることがあります）</li>'
    + '<li>ずるいアクセスや、めいわくな行いに対応するため</li></ul>')

  + docSec(3, "利用者の情報が外へ送られること",
      '<p>このサイトを見ると、次の会社へ利用者の情報が送られます。</p>'
    + sendCard("Google アナリティクス", "Google LLC（米国）", "見たページの URL、どこから来たか、見た日時、スマホ・パソコンやブラウザの情報、Cookie に保存された番号、IP アドレス（だいたいの地域を知るために使われ、Google アナリティクスには保存されません）", "アクセス解析",
        G_PRIV + '<br>' + extLink("https://policies.google.com/technologies/partner-sites?hl=ja", "Google のサービスを使用するサイトやアプリから収集した情報の Google による使用"))
    + sendCard("GitHub Pages", "GitHub, Inc.（米国）", "IP アドレス、見たページの URL、ブラウザの情報など、通信に必要な情報", "このサイトをとどけること、安全を守ること", extLink("https://docs.github.com/ja/site-policy/privacy-policies/github-general-privacy-statement", "GitHub 一般プライバシーステートメント"))
    + sendCard("Google Fonts", "Google LLC（米国）", "IP アドレス、ブラウザの情報など、文字のフォントを読みこむために必要な情報", "文字をきれいに表示すること", G_PRIV)
    + '<p>次のサービスへは、利用者がその機能を使ったときだけ、情報が送られます。</p>'
    + sendCard("Firebase（Firebase Cloud Messaging）", "Google LLC（米国）", "通知用の番号（FCM トークン）、作物の名前、通知する時刻", "園芸の通知をとどけること（通知をオンにしたときだけ）", extLink("https://firebase.google.com/support/privacy?hl=ja", "Firebase のプライバシーとセキュリティ") + '<br>' + G_PRIV)
    + sendCard("YouTube", "Google LLC（米国）", "YouTube を使うときの情報（YouTube の決まりによります）", "場所動画を見ること（動画を開いたときだけ）", G_PRIV)
    + '<p>次のサービスへは、利用者がこのサイトのリンクを開いたときだけ、情報が送られます。リンク先では、それぞれのサービスの決まりにしたがって、情報があつかわれます。</p>'
    + sendCard("お問い合わせフォーム（Google フォーム）", "Google LLC（米国）", "フォームに書いた内容、通信に必要な情報", "お問い合わせの受け付け", G_PRIV)
    + sendCard("X（旧Twitter）", "X Corp.（米国）", "X を使うときの情報（X の決まりによります）", "お問い合わせの受け付け、運営者からのお知らせ", extLink("https://x.com/ja/privacy", "X プライバシーポリシー")))

  + docSec(4, "Cookie と、アクセス解析を止める方法",
      '<p>Google アナリティクスは、利用者を見分けるために Cookie（_ga、_ga_ ではじまるもの。使える期間はいちばん長くて2年）を使います。保存されるのは、上の 1-(2) の、全体の数（統計）にするための情報だけで、<b>個人情報（だれなのかがわかる情報）は入っていません</b>。広告のための機能（一人ひとりに合わせた広告など）は使いません。</p>'
    + '<p>アクセス解析は、次のどれかの方法で止められます。</p><ul class="doc-list">'
    + '<li>下の「このスマホ・パソコンでアクセス解析を止める」をオンにする（このスマホやパソコンの、このブラウザだけで使えます）</li>'
    + '<li>' + extLink("https://tools.google.com/dlpage/gaoptout?hl=ja", "Google アナリティクス オプトアウト アドオン") + 'を使う</li>'
    + '<li>ブラウザの設定で Cookie を受け取らないようにする</li></ul>'
    + '<div class="optout"><div><b>このスマホ・パソコンでアクセス解析を止める</b><small>オンにすると、このサイトは Google アナリティクスを読みこみません。</small></div>'
    + '<button type="button" class="switch" role="switch" aria-checked="'+off+'" id="gaOff" aria-label="このスマホ・パソコンでアクセス解析を止める"><span></span></button></div>')

  + docSec(5, "ほかの人や会社にわたすこと",
      '<p>運営者は、次のときをのぞいて、集めた情報を、本人が「いいよ」と言わないまま、ほかの人や会社（第三者）にわたしません。</p><ul class="doc-list">'
    + '<li>法律で決められているとき</li><li>人の命や体、お金や持ち物を守るために必要で、本人に「いいよ」と言ってもらうのがむずかしいとき</li>'
    + '<li>国や役所などが法律で決められた仕事をするのに協力する必要があり、本人に聞くと、その仕事のじゃまになるおそれがあるとき</li></ul>'
    + '<p>お問い合わせフォームの内容と、園芸の通知のための情報は、Google LLC（米国）のサービスの中に保存されます。アメリカの、個人情報を守るしくみについては、個人情報保護委員会のウェブサイトにのっている情報を見てください。</p>')

  + docSec(6, "保存する期間と、情報を守るためにしていること",
      '<p>お問い合わせで受け取った情報のうち、保存するのは「お問い合わせの内容」と「受け付けた日時」だけです。これは、のっている内容を直したり、サイトをよくしたりしたときの記録として残します。</p>'
    + '<p>名前・ハンドルネーム、返信先、X のアカウント名など、ほかの情報は、対応が終わったらすぐに消します。お問い合わせの内容に、だれなのかがわかる情報（名前や連絡先など）が書かれていたときは、その部分も消します。</p>'
    + '<p>園芸の通知のための情報は、通知を取り消すと、まだ送っていない通知の分が消えます。送った通知の分は、同じ通知を二重に送らないための記録として、サーバーに残ります。</p>'
    + '<p>ただし、法律で保存しなければならないときや、権利をおかされたこと・めいわくな行いに対応するために必要なときは、そのために必要な間だけ、ほかの情報も保存することがあります。</p>'
    + '<p>受け取った情報は、運営者だけがあつかいます。使っているアカウントには2段階認証を設定するなどして、情報がもれたり、なくなったりしないようにしています。</p>')

  + docSec(7, "自分の情報を見たい・直したい・消したいとき",
      '<p>本人から、運営者が持っているその人の情報について、「何に使っているか教えてほしい」「見せてほしい」「直してほしい・付け足してほしい・消してほしい」「使うのをやめてほしい」「ほかの人や会社にわたすのをやめてほしい」と言われたときは、本人であることをたしかめてから、法律にしたがって、すぐに対応します。お問い合わせページの窓口から送ってください。本人かどうかは、お問い合わせのときと同じ方法（同じフォームの返信先や、同じ X のアカウント）でのやりとりでたしかめます。</p>'
    + '<p>スマホやパソコンの中に保存された記録は、運営者は持っていません。ブラウザのサイトデータを消せば、自分で消すことができます。</p>')

  + docSec(8, "18さい未満の人へ", '<p>18さい未満の人がお問い合わせをするときは、おうちの人に「いいよ」と言ってもらってから連絡してください。</p>')

  + docSec(9, "このポリシーを変えるとき", '<p>運営者は、法律が変わったときや、このサイトの内容が変わったときに、このポリシーを変えることがあります。変えたときは、このページにのせて、「さいごに変えた日」を書きます。利用者に大きく関係する変更は、このサイトのトップページでもお知らせします。</p>')

  + docSec(10, "お問い合わせ窓口", '<dl class="doc-dl"><div><dt>サイト名</dt><dd>はとぴ図鑑（Hatopi Dex）</dd></div><div><dt>運営者</dt><dd>'+L_OWNER+'</dd></div><div><dt>窓口</dt><dd><a href="#contact">お問い合わせページ</a></dd></div></dl>')
  + '</article></div>';
  document.getElementById("gaOff").addEventListener("click", function(e){
    var b = e.currentTarget, v = b.getAttribute("aria-checked") !== "true";
    b.setAttribute("aria-checked", v); lsSet(GA_OFF_KEY, v); setAnalyticsOff(v);
    toast(v ? "このスマホ・パソコンでアクセス解析を止めました" : "アクセス解析を再開しました");
  });
}

function renderTerms(){
  document.getElementById("page").innerHTML = phBand("Terms", "利用規約・免責事項", "はとぴ図鑑を使うときの約束です。")
  + '<div class="wrap"><article class="doc">' + docHead()
  + '<p>この利用規約（このページでは「この規約」と書きます）は、はとぴ図鑑（「このサイト」と書きます）を使うときの決まりです。このサイトを使った人は、この規約に「いいよ」と言ったものとします。</p>'
  + docSec(1, "このサイトについて", '<p>このサイトは、ゲーム『Heartopia（ハートピアスローライフ）』のファンが作った、非公式のサイトです。ゲームを作っている会社・運営している会社（XD）とは関係がなく、公式にみとめられたものではありません。このサイトのことは、ゲームの会社に問い合わせないでください。</p>')
  + docSec(2, "のせている情報", '<ul class="doc-list"><li>のせている内容が正しく、新しくなるようにがんばっていますが、正しいこと・全部そろっていること・役に立つことを約束するものではありません。</li>'
    + '<li>ゲームのアップデートなどで、ゲームの本当の内容とちがうことがあります。</li>'
    + '<li>天気やイベントの予定には、まだ決まっていない情報や、予想がふくまれることがあります。</li>'
    + '<li>のせている内容を、知らせずに変えたり消したりすることがあります。</li></ul>')
  + docSec(3, "記録の機能について", '<p>記録は、使っているスマホやパソコンのブラウザにだけ保存されます。次のようなときは記録が消えることがあり、もとにはもどせません。</p><ul class="doc-list">'
    + '<li>ブラウザの履歴やサイトデータを消したとき</li><li>プライベートブラウズ（シークレットモード）で使ったとき</li>'
    + '<li>スマホ・パソコンやブラウザを変えたとき、またはこわれたとき</li><li>ブラウザが、保存したデータを自動で整理したとき</li></ul>'
    + '<p>大切な記録は、<a href="#record">「記録とバックアップ」</a>ページからバックアップを書き出して、とっておいてください。</p>')
  + docSec(4, "責任について（免責事項）", '<ul class="doc-list"><li>このサイトを使ったことで起きた損（記録が消えた、のっている内容を信じて決めたことで困った、ゲームの中で損をした、などもふくみます）について、運営者は、わざとしたときや、とても大きな不注意があったときをのぞいて、責任をおいません。</li>'
    + '<li>このサイトからリンクしている、ほかのサイトの内容について、運営者は責任をおいません。</li>'
    + '<li>園芸の通知は、スマホ・パソコンや通信の状態によって、とどかなかったり、おくれたりすることがあります。</li>'
    + '<li>このサイトは、すべてのスマホ・パソコンやブラウザで動くことを約束するものではありません。</li></ul>')
  + docSec(5, "してはいけないこと", '<p>このサイトを使うときに、次のことをしてはいけません。</p><ul class="doc-list">'
    + '<li>法律や、社会のルール・マナーに反すること</li>'
    + '<li>このサイトのサーバーやネットワークに、大きな負担をかけること（プログラムを使って、とてもたくさんアクセスすることなど）</li>'
    + '<li>このサイトの運営のじゃまをすること、または、ずるい方法でアクセスすること</li>'
    + '<li>このサイトを、公式のサイトだとかんちがいさせること</li>'
    + '<li>このサイトの文章・デザイン・プログラムを、引用（出どころを書いて少しだけ使うこと）のはんいをこえて、ゆるしなくコピーしたり、ほかの場所にのせたりすること</li>'
    + '<li>ゲームを作っている会社・運営している会社や、ほかの人の権利をおかすこと</li></ul>')
  + docSec(6, "権利表記", '<dl class="doc-dl"><div><dt>ゲームの中の画像・名前など</dt><dd>著作権・商標権は XD（XD Entertainment）にあります。</dd></div>'
    + '<div><dt>このサイトが自分で作った文章・デザイン・プログラム</dt><dd>運営者にあります。</dd></div></dl>'
    + '<p>権利を持っている人や会社から、のせている内容を変えてほしい・消してほしいと連絡があったときは、すぐに対応します。</p>'
    + '<h3>使っているソフトウェア・フォント</h3><dl class="doc-dl">'
    + '<div><dt>three.js</dt><dd>MIT License<small>Copyright © 2010-2023 Three.js Authors</small></dd></div>'
    + '<div><dt>qrcode-generator</dt><dd>MIT License<small>Copyright (c) 2009 Kazuhiko Arase</small></dd></div>'
    + '<div><dt>lz-string</dt><dd>MIT License<small>Copyright (c) 2013 pieroxy</small></dd></div>'
    + '<div><dt>BudouX</dt><dd>Apache License 2.0<small>Copyright 2021 Google LLC（文章の改行位置を決めるのに使っています）</small></dd></div>'
    + '<div><dt>Zen Maru Gothic</dt><dd>SIL Open Font License 1.1<small>Copyright 2021 The Zen Project Authors</small></dd></div>'
    + '<div><dt>Quicksand</dt><dd>SIL Open Font License 1.1<small>Copyright 2011 The Quicksand Project Authors</small></dd></div>'
    + '<div><dt>Noto Serif JP</dt><dd>SIL Open Font License 1.1<small>Copyright 2014-2021 Adobe, Copyright 2014-2021 Google Inc.</small></dd></div>'
    + '</dl><p class="note">ライセンスの全文：' + extLink("https://opensource.org/license/mit", "MIT License") + '／' + extLink("https://www.apache.org/licenses/LICENSE-2.0", "Apache License 2.0") + '／' + extLink("https://openfontlicense.org/", "SIL Open Font License 1.1") + '</p>')
  + docSec(7, "リンクについて", '<p>このサイトへのリンクは自由です。連絡はいりません。トップページではないページに、直接リンクしてもかまいません。ただし、このサイトのページを、ほかのサイトのわくの中に出すことや、このサイトを公式のサイトのように紹介することは、やめてください。</p>')
  + docSec(8, "サイトを変えたり止めたりすること", '<p>運営者は、知らせずにこのサイトの内容を変えたり、しばらく止めたり、やめたりすることがあります。そのために起きた損について、運営者は、わざとしたときや、とても大きな不注意があったときをのぞいて、責任をおいません。</p>')
  + docSec(9, "この規約を変えるとき", '<p>運営者は、必要なときに、この規約を変えることがあります。変えた規約は、このページにのせたときから使われます。</p>')
  + docSec(10, "準拠法", '<p>この規約は、日本の法律にもとづいて考えます。</p>')
  + '</article></div>';
}

function renderContact(){
  document.getElementById("page").innerHTML = phBand("Contact", T("nu_44ff6d3faa","お問い合わせ"), T("nu_6dd8bd2bee","まちがいや不具合を見つけたら、ここから教えてください。"))
  + '<div class="wrap">'
  + ('<article class="doc"><h2 class="sec">'+T("nu_fae8e57228",'受け付けていること')+'</h2><ul class="doc-list">')
  +   ('<li>'+T("nu_b519ab46a7",'のっている内容のまちがい・足りないところ')+'</li><li>'+T("nu_bff4745dd6",'表示や記録の不具合')+'</li><li>'+T("nu_3e1c0ccf7e",'権利を持っている人や会社からの連絡（先に対応します）')+'</li><li>'+T("nu_67de5b122d",'そのほか、このサイトについての意見・要望')+'</li></ul>')
  +   ('<p class="note">'+T("nu_ddda69584a",'ゲームそのもののしくみや不具合、ゲームへのお願いには答えられません。ゲームの公式の窓口に問い合わせてください。')+'</p></article>')
  + ('<article class="doc"><h2 class="sec">'+T("nu_f19b0aa7d4",'連絡方法')+'</h2>')
  +   ('<dl class="doc-dl"><div><dt>'+T("nu_b4abcb2e11",'お問い合わせフォーム（おすすめ）')+'</dt><dd>')+extLink(L_FORM_URL, T("nu_6e10d0111d","お問い合わせフォームを開く"))+('<small>'+T("nu_be4c5c3b87",'Google フォームを使った、匿名のフォームです。返事がほしいときは、返信先を書いてください。')+'</small></dd></div>')
  +   ('<div><dt>'+T("nu_548fd2bece",'X（旧Twitter）のダイレクトメッセージ')+'</dt><dd>')+L_X+('<small>'+T("nu_4374359aea",'DM を受け取れるようにしています。')+'</small></dd></div></dl>')
  +   ('<p class="note">'+T("nu_4660092d92",'お問い合わせは「質問・要望・不具合報告・その他」に分けて受け付けています。いただいたお問い合わせは、名前や連絡先をのせずに、')+'<a href="#faq">Q&amp;A</a>'+T("nu_382cdc94f6",'で答えることがあります。')+'</p>')
  +   ('<p class="note">'+T("nu_ce91e033c5",'すべてのお問い合わせに返事ができるとはかぎりません。返信先など、連絡のための情報は、対応が終わったら消して、内容と日時だけを記録として残します。受け取った情報のあつかいは')+'<a href="#privacy">'+T("nu_6bc76e56df",'プライバシーポリシー')+'</a>'+T("nu_dda6ddef90",'をご覧ください。')+'</p></article>')
  + ('<article class="doc"><h2 class="sec">'+T("nu_da0f4e0fcb",'運営者')+'</h2>')
  +   ('<dl class="doc-dl"><div><dt>'+T("nu_aa4684530c",'運営者')+'</dt><dd>')+L_OWNER+'</dd></div><div><dt>X</dt><dd>'+L_X+'</dd></div></dl></article>'
  + '</div>';
}

var downloadsCap = null;
/* ---------- 記録とバックアップ（種類ごとの記録数と、はとぴ図鑑の記録の書き出し・読み込み。中身は HatopiStore.exportBackup / importBackup） ---------- */
function renderRecord(){
  var achN = 0; try{ var ag = lsGet(S.KEYS.achievements, {}); achN = Object.keys(ag).filter(function(k){ return ag[k]; }).length; }catch(e){}
  function bar(label, st, cls){
    return '<div class="rm-line"><span class="rm-k">'+label+'</span><div class="rm-bar'+(cls||"")+'" role="progressbar" aria-valuenow="'+st.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+label+'"><i style="width:'+st.pct+'%"></i></div><b>'+st.done+'<small> / '+st.total+'</small></b></div>';
  }
  function meterHTML(name, keys, icon){
    var c = progStat(keys, "comp"), a = progStat(keys, "auth");
    return '<div class="rec-meter"><div class="rm-top"><span>'+icon+name+'</span></div>'
      + bar("★5", c, "") + (a.total ? bar(T("nu_8b9918c855","認証"), a, " is-auth") : "") + '</div>';
  }
  var rows = [meterHTML(T("nu_989457b5f8","図鑑ぜんぶ"), CATALOG_ORDER, "")].concat(CATALOG_ORDER.map(function(k){ return meterHTML(CATALOG_META[k].noun, [k], gicon(CATALOG_META[k].genre)); }));
  document.getElementById("page").innerHTML = phBand("Records &amp; Backup", T("nu_01bee81044","記録とバックアップ"), T("nu_a77c1281a2","種類ごとに、どれだけ記録したかを見られます。記録のバックアップもできます。"))
  + ('<div class="wrap"><article class="doc"><h2 class="sec">'+T("nu_2c7aeaf1cf",'記録の数')+'</h2><div class="rec-meters">') + rows.join("") + '</div>'
  +   ('<p class="note">'+T("nu_ffd364a992",'図鑑で★（★5・コンプ）・メダル（認証マスター）を付けた数です。認証の無いものは、認証の数に入れていません。実績は、達成済みにした数が')+' ')+achN+(' '+T("nu_ec39ad8cea",'個です。')+'</p></article>')
  + ('<article class="doc"><h2 class="sec">'+T("nu_8f38c88202",'バックアップ')+'</h2><p>'+T("nu_cb5e087e3a",'図鑑・実績・商店・オーダー・ペット・ギフトコード・今日やることリストの記録と、表示の設定を、ファイルに書き出せます。スマホを買いかえる前や、ブラウザを変える前に、ファイルを残しておいてください。')+'</p>')
  +   ('<div class="bk-btns"><button type="button" class="btn solid" id="bkExp">'+T("nu_626b5ac4a2",'書き出す')+'</button><label class="btn">'+T("nu_0f631d75cb",'読み込む')+'<input type="file" id="bkImp" accept="application/json" hidden></label></div>')
  +   ('<p class="note">'+T("nu_f2e6f6bc54",'読みこむと、ファイルに入っている記録で上書きします（ファイルに無い記録は残ります）。今までのホームの「バックアップ・端末移行」や、ペットページで作ったバックアップも読みこめます。')+'</p></article></div>');
  document.getElementById("bkExp").addEventListener("click", function(){
    var data = S.exportBackup();
    var json = JSON.stringify(data, null, 1), name = "hatopilist-backup-" + data.savedAt.slice(0, 10) + ".json";
    /* 試作ページ（claude.ai のアーティファクト）では downloads の仕組みで保存する。本サイトでは通常のダウンロード（downloadsCap は使わない） */
    if(downloadsCap){
      downloadsCap.save({ filename:name, data:json }).then(function(){ toast(T("nu_c019c70790","書き出しました")); }).catch(function(err){
        if(err && err.code === "declined") return;
        toast(T("nu_62ab387e03","書き出せませんでした"));
      });
      return;
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], {type:"application/json"}));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast(T("nu_c019c70790","書き出しました"));
  });
  document.getElementById("bkImp").addEventListener("change", function(e){
    var f = e.target.files[0]; e.target.value = ""; if(!f) return;
    f.text().then(function(t){
      var d = null; try{ d = JSON.parse(t); }catch(err){}
      var looksOk = !!S.backupFormat(d);   // 新しい画面・ペットページ・今までのホームの「バックアップ・端末移行」の形
      if(!looksOk){ toast(T("nu_30849778cd","はとぴ図鑑のバックアップファイルではないようです")); return; }
      if(!confirm(T("nu_6634b5e686","ファイルに入っている記録で上書きします。ファイルに無い記録はそのまま残ります。いいですか？"))) return;
      var r = S.importBackup(d);
      if(!r.ok){ toast(T("nu_992aac174f","読み込めませんでした")); return; }
      toast(T("nu_0d4f7fc305","読み込みました"));
      setTimeout(function(){ location.reload(); }, 600);
    }).catch(function(){ toast(T("nu_992aac174f","読み込めませんでした")); });
  });
}

/* ---------- ルーティング ---------- */
/* ---------- ページのURL（本サイトの今のURLのまま） ----------
   本サイトでは、今と同じファイル名（foods.html など）でそれぞれのページを開く。
   ファイルが無い新しいページ（いま出現中・図鑑・アート・記録とバックアップ・お問い合わせ）は index.html#now のようにする。
   ページの切りかえは読みなおさずに行い、アドレスだけ history.pushState で変える（戻る・進むも使える）。
   本サイトのページには <meta name="hatopi-urls" content="real"> を入れる。無いとき（試作）は今までどおり #now の形 */
var REAL_URLS = !!document.querySelector('meta[name="hatopi-urls"][content="real"]');
var PAGE_FILE = { foods:"foods.html", garden:"garden.html", pet:"pet.html", achievements:"achievements.html",
  info:"events.html", events:"events.html", codes:"codes.html", faq:"faq.html", map:"map.html", shop:"shop.html",
  "order-trend":"order-trend.html", videos:"videos.html", updates:"updates.html", privacy:"legal.html", terms:"legal.html#terms", license:"legal.html#terms" };
var INDEX_PAGES = { now:1, zukan:1, art:1, record:1, contact:1 };
var FILE_PAGE = { "foods.html":"foods", "garden.html":"garden", "pet.html":"pet", "achievements.html":"achievements",
  "events.html":"events", "codes.html":"codes", "faq.html":"faq", "map.html":"map", "shop.html":"shop",
  "order-trend.html":"order-trend", "videos.html":"videos", "updates.html":"updates", "legal.html":"privacy" };
// 本サイトの各ファイルの <title> と同じ（ページを切りかえたときに付けなおす）
var PAGE_TITLE = { foods:"料理レシピ図鑑｜はとぴ図鑑", garden:"園芸図鑑｜はとぴ図鑑", pet:"ペットエサ管理｜はとぴ図鑑",
  achievements:"実績図鑑｜はとぴ図鑑", info:"イベント情報｜はとぴ図鑑", events:"イベント情報｜はとぴ図鑑", codes:"ギフトコード一覧｜はとぴ図鑑",
  faq:"Q&A・不具合対応状況｜はとぴ図鑑", map:"マップ｜はとぴ図鑑", shop:"トレンド商店｜はとぴ図鑑", "order-trend":"オーダーチケット｜はとぴ図鑑",
  videos:"場所動画｜はとぴ図鑑", updates:"アップデート履歴｜はとぴ図鑑", privacy:"プライバシーポリシー・ライセンス｜はとぴ図鑑",
  terms:"プライバシーポリシー・ライセンス｜はとぴ図鑑" };
var INDEX_TITLE = "はとぴ図鑑｜Heartopia(ハートピアスローライフ)非公式攻略ツール集";
var lastRouteKey = "home";
function isRouteKey(k){ return k === "home" || !!(ROUTES && ROUTES[k]); }
// ページのURL（リンクの href に使う）
function routeURL(k){
  if(!REAL_URLS) return "#" + k;
  if(k === "home") return "./";
  if(INDEX_PAGES[k]) return "./#" + k;
  return PAGE_FILE[k] || "./";
}
// 今のアドレスから、どのページかを決める
function routeKey(){
  var h = location.hash.replace("#", "");
  if(!REAL_URLS){
    if(!h) return "home";
    return isRouteKey(h) ? h : lastRouteKey;
  }
  var file = location.pathname.split("/").pop() || "index.html";
  if(file === "index.html"){
    if(!h) return "home";
    return INDEX_PAGES[h] ? h : lastRouteKey;
  }
  if(file === "legal.html") return h === "terms" ? "terms" : "privacy";
  return FILE_PAGE[file] || "home";
}
// ページを切りかえる（試作は #、本サイトはファイル名のURL）
function goRoute(k){
  if(!REAL_URLS){ location.hash = "#" + k; return; }
  history.pushState(null, "", routeURL(k));
  route();
}
// 本サイト：情報ページのタブを切りかえたとき、アドレスもそのタブのファイルにする（読みなおさない）
function syncInfoURL(tab){
  if(!REAL_URLS) return;
  var u = { event:"events.html", gacha:"events.html#gacha", codes:"codes.html", faq:"faq.html" }[tab];
  if(u && (location.pathname.split("/").pop() + location.hash) !== u) history.replaceState(null, "", u);
  document.title = PAGE_TITLE[tab === "gacha" || tab === "event" ? "events" : tab] || document.title;
}
// #ページ名 のリンクを、本サイトのURLに書きかえる（後から足された部分も）
function fixRouteLinks(root){
  if(!REAL_URLS || !root || !root.querySelectorAll) return;
  var list = root.matches && root.matches('a[href^="#"]') ? [root] : [];
  list = list.concat(Array.prototype.slice.call(root.querySelectorAll('a[href^="#"]')));
  list.forEach(function(a){ var k = a.getAttribute("href").slice(1); if(isRouteKey(k)) a.setAttribute("href", routeURL(k)); });
}
function initRealURLs(){
  if(!REAL_URLS) return;
  fixRouteLinks(document.body);
  new MutationObserver(function(muts){ muts.forEach(function(m){ Array.prototype.forEach.call(m.addedNodes, function(n){ if(n.nodeType === 1) fixRouteLinks(n); }); }); })
    .observe(document.body, { childList:true, subtree:true });
  // サイトの中のページへのリンクは、読みなおさずに切りかえる
  document.addEventListener("click", function(e){
    if(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if(!a || a.target === "_blank" || a.hasAttribute("download")) return;
    var u; try{ u = new URL(a.href, location.href); }catch(err){ return; }
    if(u.origin !== location.origin) return;
    var dir = location.pathname.replace(/[^\/]*$/, ""), file = u.pathname.slice(dir.length);
    if(u.pathname.indexOf(dir) !== 0 || file.indexOf("/") !== -1) return;
    if(file !== "" && file !== "index.html" && !FILE_PAGE[file]) return;   // アート作成ツールなど、新UIではないページ
    if(u.pathname === location.pathname && u.search === location.search && u.hash && !INDEX_PAGES[u.hash.slice(1)] && u.hash !== "#gacha" && u.hash !== "#terms") return; // 同じページの中の印（#page など）
    e.preventDefault();
    if(u.href !== location.href) history.pushState(null, "", u.href);
    route();
  });
  window.addEventListener("popstate", function(){ routeFromEvent(); });
}
/* ---------- サーバーにつながる機能（本サイトのページでだけ動かす。試作では動かさない） ----------
   ・アクセス解析（Google アナリティクス）… 「アクセス解析を止める」がオフのときだけ読みこむ
   ・アプリ化（service-worker.js の登録）… js/sw-register.js と同じ
   ・園芸の収穫通知（Firebase Cloud Messaging）… garden.html と同じ設定・同じ送り先・同じ中身。
     通知を受けるしくみは service-worker.js にまとめた（以前は firebase-messaging-sw.js を同じ範囲に登録していて入れかわっていた） */
var SERVER_FEATURES = REAL_URLS;

// アクセス解析（今の各ページの gtag と同じID。止めているときは読みこまない）
var GA_ID = "G-92DMJB0KET";
var gaLoaded = false;
function analyticsOff(){ return S.prefs.ui("gaOff", false) === true; }
function loadAnalytics(){
  if(!SERVER_FEATURES || gaLoaded || analyticsOff()) return;
  gaLoaded = true;
  window["ga-disable-" + GA_ID] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
  var sc = document.createElement("script");
  sc.async = true;
  sc.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
  document.head.appendChild(sc);
}
// 「アクセス解析を止める」を切りかえたとき：止めたらその場で送るのをやめる。再開したら読みこむ
function setAnalyticsOff(off){
  window["ga-disable-" + GA_ID] = !!off;
  if(!off) loadAnalytics();
}

// アプリ化（js/sw-register.js と同じ）
function registerServiceWorker(){
  if(!SERVER_FEATURES || !("serviceWorker" in navigator)) return;
  var reg = function(){ navigator.serviceWorker.register("./service-worker.js").catch(function(err){ console.warn("Service Worker registration failed:", err); }); };
  if(document.readyState === "complete") reg(); else window.addEventListener("load", reg);
}

// 園芸の収穫通知（garden.html と同じ）
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyB6aGH4BCn2NFNUMeon9LTM_ck2vKoWYFI",
  authDomain: "heartopilist-c8b69.firebaseapp.com",
  projectId: "heartopilist-c8b69",
  storageBucket: "heartopilist-c8b69.firebasestorage.app",
  messagingSenderId: "906963149499",
  appId: "1:906963149499:web:14ab2b1bd7c079f616bf9e"
};
var VAPID_KEY = "BHsuetgZxjPnNS1eiqkIRwmFhddZkN0FweRiAbwCv3ixBEnTODksIpyOoHi72HLtOLYdYZ9xno-K1RJE93247LQ";
var REGISTER_URL = "https://registertimer-e67djhnlrq-uc.a.run.app";
var CANCEL_URL   = "https://canceltimer-e67djhnlrq-uc.a.run.app";
var FIREBASE_SDK = "https://www.gstatic.com/firebasejs/10.12.0/";
var fbMessagingPromise = null, fcmStarted = false;
// iPhone の Safari（ホーム画面に追加していないとき）などは、通知のしくみ自体が無い
function notifSupported(){ return typeof Notification !== "undefined" && "serviceWorker" in navigator; }
function notifPermission(){ return notifSupported() ? Notification.permission : "unsupported"; }
function loadScriptOnce(src){
  return new Promise(function(resolve, reject){
    if(document.querySelector('script[src="'+src+'"]')){ resolve(); return; }
    var sc = document.createElement("script"); sc.src = src; sc.onload = resolve; sc.onerror = reject; document.head.appendChild(sc);
  });
}
// Firebase は、通知を使うときにはじめて読みこむ（garden.html は最初から読みこんでいる）
function fbMessaging(){
  if(!fbMessagingPromise){
    fbMessagingPromise = loadScriptOnce(FIREBASE_SDK + "firebase-app-compat.js")
      .then(function(){ return loadScriptOnce(FIREBASE_SDK + "firebase-messaging-compat.js"); })
      .then(function(){
        if(!window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CONFIG);
        var m = window.firebase.messaging();
        m.onMessage(function(payload){ toast((payload.notification && payload.notification.title) || T("nu_notif_arrived", "通知が届きました")); });
        return m;
      });
    fbMessagingPromise.catch(function(){ fbMessagingPromise = null; });
  }
  return fbMessagingPromise;
}
function getFCMToken(){
  if(!notifSupported()) return Promise.resolve(null);
  return fbMessaging().then(function(m){
    // 通知のしくみは service-worker.js にまとめてあるので、アプリ化と同じものを使う（入れかわらないように）
    return navigator.serviceWorker.register("./service-worker.js").then(function(sw){
      return navigator.serviceWorker.ready.then(function(){ return m.getToken({ vapidKey: VAPID_KEY, serviceWorkerRegistration: sw }); });
    });
  }).then(function(token){
    if(token){ try{ localStorage.setItem(S.KEYS.fcmToken, token); }catch(e){} return token; }
    return null;
  }).catch(function(e){ console.error("FCMトークン取得失敗:", e); return null; });
}
// 園芸のページを開いたとき（garden.html を開いたときと同じ）：許可済みならトークンを取りなおす
function startGardenNotifications(){
  if(!SERVER_FEATURES || fcmStarted) return;
  fcmStarted = true;
  if(notifPermission() === "granted"){
    try{ localStorage.removeItem(S.KEYS.fcmToken); }catch(e){}
    getFCMToken();
  }
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState !== "visible") return;
    refreshNotifBanner();
    if(notifPermission() === "granted" && !localStorage.getItem(S.KEYS.fcmToken)) getFCMToken();
  });
}
// 通知の許可の案内（garden.html の notifBanner と同じ出しかた：通知を使おうとするまでは出さない）
function notifBannerHTML(){
  if(!SERVER_FEATURES) return "";
  var st = notifPermission();
  if(st === "granted") return "";
  var engaged = false; try{ engaged = !!localStorage.getItem(S.KEYS.gardenNotifEngaged); }catch(e){}
  if(!engaged) return "";
  if(st === "unsupported") return '<div class="notif-banner">'+T("nu_notif_unsupported", "この端末・ブラウザでは通知を受け取れません。iPhone・iPad では、ホーム画面に追加したアプリから開いてください。")+'</div>';
  if(st === "denied") return '<div class="notif-banner">'+T("garden_notif_blocked_text", "通知がブロックされています。<br>端末・ブラウザの設定からこのサイトの通知を「許可」に変更後、下のボタンを押してください。")+'<button type="button" class="notif-allow" data-notif-allow>'+T("garden_notif_recheck_btn", "再確認する")+'</button></div>';
  return '<div class="notif-banner">'+escHTML(T("garden_notif_permission_text", "バックグラウンド通知を受け取るには通知の許可が必要です"))+'<button type="button" class="notif-allow" data-notif-allow>'+T("garden_notif_permission_btn", "通知を許可する")+'</button></div>';
}
function refreshNotifBanner(){
  if(gardenDetailItem){ var sec = document.getElementById("cmGardenNotif"); if(sec){ sec.innerHTML = gardenNotifSectionHTML(gardenDetailItem); bindGardenNotif(sec, gardenDetailItem); } }
}
function requestNotifPermission(){
  if(!notifSupported()){ refreshNotifBanner(); return; }
  if(Notification.permission === "denied"){
    // もう一度ダイアログは出せないので、設定を変えたかどうかを確かめるだけ
    refreshNotifBanner();
    if(Notification.permission === "granted"){ getFCMToken().then(function(t){ if(t) toast(T("garden_toast_notif_enabled", "通知が有効になりました！")); }); }
    else toast(T("garden_toast_still_blocked", "まだブロックされています。設定をご確認ください"));
    return;
  }
  Notification.requestPermission().then(function(permission){
    refreshNotifBanner();
    if(permission === "granted"){
      getFCMToken().then(function(t){ toast(t ? T("garden_toast_notif_enabled", "通知が有効になりました！") : T("garden_toast_token_failed", "トークン取得に失敗しました")); });
    } else toast(T("garden_toast_notif_denied", "通知が拒否されました"));
  });
}
// 通知サーバーへの登録（garden.html の registerNotification と同じ中身）
function gardenNotifyTimes(item, mode, now){
  var growMs = item.growTime * 60 * 1000;
  if(mode === "weed"){
    var third = Math.floor(growMs / 3);
    return [
      { label:"草抜き1回目", time: now + third },
      { label:"草抜き2回目", time: now + third * 2 },
      { label:"草抜き3回目", time: now + growMs - 90000 },
      { label:"harvest",    time: now + growMs }
    ];
  }
  return [{ label:"harvest", time: now + growMs }];
}
function postJSON(url, body){
  return fetch(url, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(body) });
}
var ROUTES = {
  now: renderNow, zukan: renderZukan, foods: renderFoods, garden: renderGarden, pet: renderPet,
  info: renderInfo, achievements: renderAchievements, codes: renderCodes, events: renderEvents,
  map: renderMap, shop: renderShop, "order-trend": renderOrderTrend, videos: function(){ videoOpenIds = null; renderVideos(); },
  art: renderArt, faq: renderFaq, updates: renderUpdates,
  privacy: renderPrivacy, terms: renderTerms, contact: renderContact, record: renderRecord,
  license: function(){ if(REAL_URLS){ history.replaceState(null, "", routeURL("terms")); route(); } else location.replace("#terms"); }
};
var lastRouteHref = null;
function route(){
  // #page（本文へ移動）のような、ページの中の印へのリンクでは切りかえない
  var h = location.hash.replace("#","");
  if(h && !isRouteKey(h) && h !== "gacha" && document.getElementById(h)){ return; }
  lastRouteHref = location.href;
  var key = routeKey();
  if(!REAL_URLS && h && !isRouteKey(h)){ location.hash = "#home"; return; }
  lastRouteKey = key;
  closeSheet();
  renderNav();
  if(key !== "now") renderBugTimerWidget(false);
  if(REAL_URLS){
    var q = new URLSearchParams(location.search);
    if(key === "events") infoTab = h === "gacha" ? "gacha" : "event";
    if(key === "videos" && q.get("cat") && VIDEO_CATS[q.get("cat")]){ videoCat = q.get("cat"); }
    document.title = PAGE_TITLE[key] || INDEX_TITLE;
  }
  if(key === "home") renderHome();
  else if(ROUTES[key]) ROUTES[key]();
  window.scrollTo(0,0);
}
// 戻る・進む・#の変化（本サイトでは popstate と hashchange が両方来ることがあるので、同じアドレスなら1回だけ）
function routeFromEvent(){ if(location.href === lastRouteHref) return; route(); }
window.addEventListener("hashchange", routeFromEvent);

/* ---------- テーマ切り替え ---------- */
var themeBtn = document.getElementById("themeBtn");
function applyTheme(t){
  if(t){ document.documentElement.setAttribute("data-theme", t); themeBtn.textContent = t==="dark" ? "☀️" : "🌙"; }
  else { document.documentElement.removeAttribute("data-theme"); themeBtn.textContent = "🌙"; }
}
var savedTheme = null;
savedTheme = S.prefs.theme();
applyTheme(savedTheme);
themeBtn.addEventListener("click", function(){
  var cur = document.documentElement.getAttribute("data-theme");
  var next = cur === "dark" ? "light" : "dark";
  applyTheme(next);
  S.prefs.setTheme(next);
});

document.getElementById("brandBadgeImg").src = BRAND_ICON;
(function(){
  var sel = document.getElementById("langSel");
  sel.innerHTML = LANGS.map(function(x){ return '<option value="'+x[0]+'"'+(x[0]===LANG?" selected":"")+'>'+x[1]+'</option>'; }).join("");
  sel.addEventListener("change", function(){ setLang(sel.value); });
})();
initRealURLs();
loadAnalytics();
registerServiceWorker();
loadLang(LANG, function(){ applyStaticText(); route(); setTimeout(maybeShowUpdatePopup, 400); });

/* ---------- 改行の調整（BudouX：日本語の文の区切り目を見つけて、そこにだけ改行の候補 <wbr> を入れる） ----------
   BudouX（Google, Apache License 2.0）の日本語モデルと判定のしかたを、そのまま使っている（外部の読み込み無し）。
   ページの文字が書きかわるたびに、新しく入った文字にだけ入れる。1秒ごとに数字が変わるタイマーなどは対象外 */
var BDX_MODEL = { "UW3": { "。": 2927, "の": 1892, "、": 2284, "を": 2561, "に": 1845, "が": 1948, "は": 1984, "と": 1587, "し": 271, "る": 1470, "も": 1601, "な": 1344, "で": 1587, "た": 1186, "い": 987, "く": 1291, "て": 1232, "う": 1103, "へ": 1295, "ら": 785, "や": 1175, "？": 1825, "?": 1907, "っ": -328, "こ": 34, "ぐ": 1295, "ー": -115, "ん": 562, "，": 1899, "ば": 1101, "］": 1183, "り": 562, "か": 1027, "]": 1526, "！": 1800, "お": -586, "ぞ": 1144, "ま": 10, "ッ": -550, "．": 1156, "つ": 651, "空": 725, "ス": -380, "ど": 802, "…": 1480, "イ": -309, "ン": -195, "・": 500, "だ": 610, "方": 471, "「": -625, "）": 1443, "部": 320, "プ": -346, "ご": -383, "あ": 571, "フ": -463, "♪": 1333, "」": 831, "ラ": -86, "☆": 1296, "ず": 901, "電": -404, "京": -315, "大": -272, "ろ": 670, "ア": -308, "手": -74, "日": 337, "ぬ": 884, "０": -345, "す": 643, "々": 969, "以": -306, "笑": 1487, "間": 425, "１": -440, "観": -178, "度": 591, "『": -337, "新": -237, "[": -315, "的": 295, "カ": -103, "ロ": -227, "き": 224, "分": 475, "れ": 234, "む": 812, "じ": 416, "品": 43, "ぁ": 695, "ジ": -61, "せ": 290, "今": 372, "ゃ": 607, "都": -78, "後": 595, "中": 373, "ぶ": 734, "え": 465, "】": 474, "シ": -202, "ド": -178, "変": 324, "〜": 332, "番": 217, "然": 621, "不": -192, "★": 1042, "子": -142, "よ": 187, "ち": 259, "［": -239, "タ": -21, "説": 81, "発": -151, "最": -149, "時": 91, "素": -150, "年": 180, "段": 248, "意": -97, "び": 18, "代": -109, "学": -75, "　": 208, "味": 281, "料": -83, "ニ": -63, "光": -40, "行": -130, "用": -107, "ｏ": -96, "体": 357, "ト": -7, "夜": 538, "作": -86, "皆": 419, "人": 76, "斤": 436, "月": 111, "選": -77, "２": -60, "”": 364, "聞": -63, "：": 131, "前": 152, "外": 74, "昔": 700, "超": 449, "レ": -25, "週": 92, "５": -34, "自": -23, "水": 60, "３": -31, "色": 219, "』": 227, "出": -24, "能": -13, "ビ": -19, "み": 10, "テ": -13, "開": -14, "モ": -19, "バ": -11, "機": -8, "ね": 89, "程": 52, "題": 19 }, "UW4": { "。": -2922, "の": -1829, "に": -1800, "が": -1558, "は": -1613, "、": -2880, "る": -2279, "で": -1294, "と": -1398, "て": -1523, "を": -1805, "っ": -2001, "か": -1270, "り": -1900, "う": -1060, "ま": -821, "し": -919, "た": -813, "い": -677, "お": 416, "な": -905, "ら": -2069, "だ": -1191, "ち": -984, "す": -719, "れ": -1661, "ん": -1845, "き": -881, "そ": 223, "ー": -1266, "や": -634, "」": -2633, "あ": 80, "け": -1608, "も": -1204, "ぞ": -1148, "く": -1282, "ご": 115, "さ": -874, "見": 362, "？": -2258, "め": -1017, "み": -637, "よ": -628, "人": 194, "「": 1150, "私": 801, "ッ": -648, "ぐ": -767, "ン": -592, "[": 1562, "一": 274, "思": 305, "わ": -782, "?": -1832, "合": -827, "じ": -1103, "！": -2093, "，": -1996, "言": 113, "何": 401, "せ": -826, "『": 381, "場": 131, "行": 159, "え": -921, "今": 499, "』": -2280, "時": 151, "食": 116, "広": 186, "京": 116, "・": -730, "ろ": -1233, "日": 91, "．": -1415, "空": 437, "へ": -656, "ば": -1177, "つ": -610, "…": -1457, "べ": -1266, "]": -968, "１": 526, "効": 165, "大": 150, "サ": 81, "ル": -258, "リ": -278, "エ": 110, "び": -776, "特": 505, "使": 548, "当": 94, "ね": -1134, "（": 1297, "煙": 1201, "綺": 1248, "ゆ": -455, "方": -170, "ず": -945, "気": 102, "ど": -493, "ぶ": -833, "携": 129, "自": 280, "２": 320, "［": 923, "ぁ": -815, "ゃ": -1080, "最": 278, "］": -415, "来": 55, "帯": -257, "ょ": -821, "フ": -181, "間": -296, "笑": -1461, "ス": -53, "）": -1557, "有": 269, "新": 130, "こ": -225, "タ": -78, "良": 26, "ぎ": -912, "用": -291, "ぜ": -824, "む": -488, "☆": -806, "制": 351, "続": -263, "カ": 102, "♪": -1027, "能": -219, "ざ": -431, "メ": 37, "表": 152, "３": 243, "多": 356, "手": 66, "〜": -835, "イ": -59, "ュ": -196, "公": 161, "操": 53, "ほ": -135, "無": 211, "書": 273, "的": -273, "０": -120, "デ": 120, "次": 54, "げ": -452, "取": -302, "不": 302, "ロ": -78, "(": 401, "友": 77, "僕": 301, "づ": -538, "【": 369, "　": -696, "小": 245, "切": -192, "回": -380, "換": -240, "二": 437, "込": -347, "バ": 93, "ぬ": -171, "楽": 174, "本": -25, "ｏ": -170, "水": 124, "ぼ": -350, "街": 232, "少": 103, "”": -928, "品": -114, "機": -40, "ク": -35, "ト": -61, "動": -15, "入": 55, "代": -128, "レ": -40, "コ": 41, "海": 165, "★": -456, "夏": 213, "Ｓ": -50, "東": 408, "年": -104, "ニ": -67, "券": -249, "美": 119, "通": -78, "話": 105, "前": -43, "祭": 328, "参": 226, "返": -112, "聞": 85, "真": -116, "ビ": -60, "ふ": -117, "四": 193, "住": 70, "全": 49, "実": 46, "＾": -199, "ぱ": -126, "ぃ": -128, "彼": 43, "グ": -22, "高": 32, "姿": 23, "誰": 136, "ド": -33, "立": -84, "情": -16, "店": 24, "臭": 348, "式": -76, "態": -24, "安": 54, "ひ": 50, "例": 76, "作": -21, "肌": 5, "心": 8, "旅": 11, "移": -17, "足": 19, "道": 5, "物": -13, "甘": 11, "三": 5, "度": -5, "週": -2 }, "UW5": { "。": -674, "、": -346, "な": -317, "は": -338, "に": -273, "う": 172, "っ": 529, "そ": -622, "と": -277, "で": -291, "き": 368, "を": -234, "る": 172, "ま": -20, "す": -277, "え": 248, "い": 160, "の": -249, "べ": 878, "ラ": 186, "じ": 320, "こ": 50, "動": 712, "れ": 204, "も": -129, "た": 4, "・": -282, "し": -123, "く": 140, "め": 184, "さ": -135, "」": -340, "供": 204, "ル": -252, "あ": -213, "か": 69, "帯": 89, "力": 138, "つ": 443, "能": 6, "ト": -131, "ン": -77, "へ": -322, "上": -301, "器": -87, "日": 204, "思": -109, "が": -177, "ぼ": 484, "ぶ": 48, "ざ": 179, "り": 94, "ん": 407, "だ": -93, "よ": -152, "け": -58, "］": -114, "わ": 266, "ず": 293, "ち": 227, "回": 299, "年": 381, "[": -131, "！": -144, "．": -205, "ス": -67, "当": 218, "都": 26, "て": 84, "利": 347, "イ": 76, "広": -173, "ろ": -74, "的": -90, "び": 271, "ュ": -88, "丈": 295, "葉": 122, "大": -67, "ら": 70, "電": -48, "景": 148, "所": 11, "１": -88, "言": -119, "開": 103, "ど": -42, "寺": -105, "本": 122, "革": -245, "体": -384, "ぎ": 139, "券": -65, "…": -60, "作": 102, "有": -42, "む": 173, "ね": -53, "版": -43, "先": -252, "要": 29, "一": -30, "グ": -23, "合": 23, "々": 52, "改": -54, "バ": -33, "？": -30, "使": -83, "２": -51, "軽": 28, "行": -34, "期": 33, "面": 21, "ロ": 10, "明": 21, "法": -16, "ャ": 3, "テ": -3 }, "UW2": { "。": -529, "の": -310, "を": -850, "、": -537, "し": 117, "に": -356, "か": 24, "も": -359, "が": -288, "と": -399, "っ": 90, "で": -342, "れ": 33, "そ": -238, "よ": -29, "お": -471, "ぞ": -455, "て": -290, "以": 1113, "す": 189, "ま": 164, "人": 186, "さ": 308, "」": 102, "つ": -182, "だ": 162, "あ": -130, "め": 66, "う": -203, "見": -170, "手": 459, "く": -253, "少": 316, "は": -346, "全": 550, "一": 525, "解": 349, "な": -223, "き": -23, "け": 99, "い": -42, "特": 271, "法": 547, "ど": -153, "良": 148, "結": 1019, "食": 125, "ゆ": 379, "ラ": -135, "毎": 772, "随": 940, "ひ": -1043, "ほ": 259, "イ": -69, "境": -203, "り": -80, "る": -136, "同": 395, "言": -95, "ん": 82, "ぱ": 110, "た": -84, "場": 96, "取": -187, "作": -110, "子": -5, "わ": 82, "や": -180, "多": 241, "大": 130, "能": 139, "ぜ": 424, "？": -206, "知": -114, "話": 3, "目": -169, "題": 123, "デ": -143, "「": -94, "サ": -137, "ぐ": -136, "］": -170, "ば": -94, "ご": -83, "ね": 197, "関": 739, "ー": 94, "グ": -101, "新": -41, "Ｐ": -392, "０": 95, "１": 83, "]": -133, "落": -328, "＾": 278, "本": 215, "?": -123, "２": -105, "，": -126, "先": 226, "［": -21, "ジ": -67, "み": -31, "味": 113, "和": 169, "生": 118, "乗": -147, "せ": 16, "素": -204, "家": 48, "立": -218, "シ": -85, "世": -73, "水": 124, "[": -2, "『": -102, "前": 49, "ぶ": 2, "ケ": -95, "電": 95, "我": -207, "残": 150, "券": -100, "今": 12, "百": -106, "車": 72, "増": -88, "振": -80, "案": 109, "用": -31, "プ": -26, "直": 161, "三": 80, "ろ": -30, "バ": 72, "冷": -23, "着": -15, "早": 94, "空": -11, "実": 50, "５": -45, "げ": 42, "並": 27, "追": -48, "高": 10, "変": -5, "フ": -2 }, "UW1": { "い": -85, "に": -142, "で": -123, "な": -111, "つ": 209, "。": -25, "は": -65, "り": -105, "と": 36, "が": -106, "こ": 42, "そ": 48, "ど": 124, "う": 21, "し": -28, "見": 88, "る": -1, "だ": -98, "大": 155, "て": 68, "の": 6, "上": -86, "お": 16, "ん": 94, "十": -92, "た": -31, "か": -72, "水": 46, "知": 39, "へ": -23, "ッ": 196, "始": 130, "プ": -268, "っ": 87, "作": 27, "く": 44, "［": -171, "タ": 26, "小": 264, "ろ": 134, "新": 119, "も": 10, "．": -185, "「": -111, "『": -146, "積": -242, "イ": -100, "や": -90, "行": -39, "京": -118, "メ": 167, "ス": -54, "ち": 80, "バ": 110, "０": 43, "間": 106, "撮": -96, "え": -53, "れ": 36, "何": 93, "壊": -117, "自": 114, "ざ": 280, "ば": -43, "、": -18, "人": -30, "少": -46, "ら": 11, "豊": 68, "時": -42, "基": -99, "ー": 5, "認": -98, "取": 47, "使": -37, "ケ": -28, "」": -30, "機": 18, "書": -13, "生": -21, "オ": 37, "色": 13, "す": 6, "]": -18, "話": -6, "面": -14 }, "UW6": { "。": -92, "の": 62, "が": 120, "な": 120, "さ": 360, "を": 41, "し": 188, "で": 50, "は": 97, "う": 54, "、": -16, "て": -15, "や": 267, "に": 103, "り": 221, "せ": -166, "み": 265, "あ": -69, "る": 97, "い": 115, "ど": 175, "」": -95, "つ": 238, "ー": -64, "ぱ": 446, "と": 23, "っ": 193, "お": -114, "も": 39, "グ": 138, "性": 12, "ビ": 250, "コ": 64, "か": 132, "ま": 176, "め": 252, "場": -184, "付": 43, "け": -31, "く": 87, "供": -338, "人": -34, "画": 233, "ク": -139, "ン": -63, "的": 123, "ュ": 118, "ぐ": 21, "わ": 139, "ん": 138, "タ": 93, "０": 306, "・": -83, "れ": 66, "遊": -228, "ば": 123, "空": 301, "通": -52, "ろ": 102, "日": 98, "そ": 63, "寺": 186, "ス": 15, "学": -157, "見": -41, "電": 137, "最": -121, "気": 165, "地": 163, "じ": 165, "レ": 61, "出": 161, "ア": -32, "言": -138, "ず": -135, "ょ": -75, "シ": -43, "む": 73, "こ": 12, "す": 4, "カ": 42, "ル": 41, "パ": -70, "広": -47, "込": 58, "返": 81, "公": -17, "ピ": 124, "ら": 10, "，": 19, "よ": 8, "：": 131, "ゃ": -21, "水": 68, "だ": -6, "Ｓ": -5, "合": 13, "来": -5, "ち": 2 }, "BW2": { "とこ": -712, "ない": -1317, "とい": 124, "せく": 2468, "とお": -1191, "です": -1081, "てい": -618, "へよ": 1276, "ので": -547, "であ": -1441, "いよ": -1011, "たと": 361, "のみ": -1006, "うご": 674, "たい": -932, "など": -902, "てお": -1002, "にも": -637, "でも": -695, "るよ": -358, "たま": -658, "くな": -747, "いた": -619, "てく": -532, "、と": -465, "でき": -833, "はじ": -954, "には": -393, "とめ": -230, "徴エ": 986, "本イ": 1172, "でし": -731, "うど": -807, "もつ": -209, "帯電": -292, "やす": -668, "のが": -426, "いま": -361, "い合": -356, "なく": -294, "いと": -335, "くだ": -596, "なか": -196, "こそ": -491, "らゆ": -545, "いい": -388, "び上": 1040, "うや": -351, "う映": 519, "とも": -304, "たち": -343, "いも": 369, "てき": -729, "らな": -116, "のも": -453, "てみ": -738, "のは": -396, "るで": -56, "の前": -649, "てあ": -945, "がし": 177, "くし": -257, "い日": 238, "どこ": -492, "もあ": -179, "うこ": -32, "もし": -274, "のい": 111, "ると": -178, "ても": -267, "のか": -205, "すご": -657, "のだ": -210, "ども": -366, "かな": -244, "く来": 17, "もう": -266, "とか": -409, "なぁ": -332, "いつ": -112, "かし": -202, "とき": -285, "いな": -242, "て行": -1103, "でな": -514, "ただ": -399, "はい": -245, "たよ": -193, "な場": 150, "るな": -278, "そこ": -715, "たも": 140, "なあ": -878, "はず": -388, "いし": -363, "しい": -183, "がっ": -241, "てた": -150, "した": -145, "へと": -138, "はあ": -236, "てこ": -72, "では": -200, "にし": -106, "ばな": -91, "りし": 72, "るし": -199, "らい": -134, "たな": -152, "とは": -148, "係な": 503, "たし": -199, "て欲": -457, "。と": 90, "るか": -98, "てや": -153, "つぶ": -56, "夏休": -51, "りな": 203, "の方": 54, "いで": -88, "りも": -73, "うい": -94, "日本": -151, "ぶつ": -71, "なお": -215, "のご": -494, "たさ": -47, "い状": 46, "人い": 704, "日和": -112, "・・": -82, "なし": -92, "識こ": 44, "のよ": -19, "いわ": -49, "とう": -13, "」で": 282, "つい": -47, "れた": -28, "とと": -50, "、な": -60, "．５": -245, "にぎ": -78, "．９": -208, "て来": -192, "でい": -18, "。笑": -155, "がの": 32, "．ま": 28, "んど": -2 }, "BW1": { "しい": 547, "から": 721, "ない": 579, "んに": -500, "いう": 262, "よう": -377, "もは": -1403, "はや": 94, "れた": 433, "こそ": 1261, "まま": 1051, "こと": -614, "して": -81, "つな": -732, "」と": 95, "その": -392, "のみ": 1390, "たい": 337, "白い": 697, "るの": -448, "ても": 250, "少し": 730, "まも": -1322, "のは": 361, "やく": 435, "かも": -671, "とか": 674, "たら": 548, "たと": -552, "った": 71, "なぞ": -998, "この": -461, "全部": 388, "うぞ": 83, "では": -155, "まと": -834, "には": 135, "んだ": 339, "でも": 242, "んな": 154, "うな": 174, "ちが": -364, "とが": -596, "晶の": 1360, "たの": -464, "がと": -435, "以上": 317, "なら": 638, "最近": 1078, "ると": 5, "んで": -224, "だん": 115, "より": 819, "もう": 666, "もの": -266, "。・": 1203, "いと": -155, "くれ": 673, "思い": -808, "うに": -45, "おで": -1153, "よく": 375, "かし": 522, "にも": 298, "知ら": -164, "青い": 240, "めて": 80, "れて": -174, "手順": 449, "ぞな": -79, "同じ": 340, "だけ": 488, "いの": -157, "すの": -260, "まだ": 262, "きた": 229, "すい": 44, "いい": -136, "使い": -566, "まり": 244, "けど": 436, "敵な": 298, "ただ": 416, "なぐ": 401, "した": 131, "なく": 235, "とう": 60, "が、": 407, "りと": 398, "いな": -82, "なぜ": 1021, "くて": 333, "人が": 107, "とに": -163, "言い": -426, "れが": -307, "買い": -598, "問い": -314, "の間": 718, "とき": 826, "舞う": 446, "いで": -477, "すが": -137, "など": 488, "のが": 266, "んて": 222, "やら": 462, "た．": 408, "ので": 98, "えば": 232, "ては": -175, "利な": 188, "的な": 141, "は、": 203, "ぱり": 323, "もし": 638, "とで": 199, "しず": -349, "取り": -196, "こう": -154, "うや": -118, "現在": 497, "とも": -54, "大変": 106, "ほぼ": 386, "いた": 107, "待ち": -313, "との": 97, "の後": 497, "ここ": 402, "うか": 176, "空き": -161, "安に": -537, "、と": 79, "てい": -110, "一番": 64, "使う": 175, "とは": -98, "あー": 942, "普段": 309, "いも": -343, "るに": -86, "きな": 65, "うと": -102, "Ｈ．": -249, "橋に": 51, "、今": 327, "べき": 568, "まあ": 213, "とい": -36, "で、": 72, "い」": 167, "か、": -116, "上に": 30, "い、": -24, "つぶ": -136, "てる": 88, "ちら": -147, "らな": -208, "＾＾": 103, "しか": 22, "たり": 71, "ため": 382, "ぶん": 332, "のも": 50, "！！": 37, "める": -23, "何か": 47, "なか": 72, "持て": -230, "是非": 365, "ころ": 190, "世の": -521, "作り": -41, "法的": 79, "と、": 22, "さり": 105, "わけ": 395, "気が": 36, "てた": 70, "いし": 44, "０円": 49, "ねー": 248, "りは": -124, "すら": 60, "ゃあ": 174, "えて": -23, "せん": 37, "んか": 24, "ぜひ": 58, "落と": -51, "じる": -27, "かが": -30, "持つ": 46, "神社": 71, "はも": -8, "三回": 38, "だし": 52, "まる": -16, "悪い": 14, "りに": 3 }, "TW1": { "よいよ": 1544, "もはや": 795, "ありが": -1018, "をもつ": 777, "またま": 1598, "こんに": -344, "で見る": -1324, "という": 108, "んどん": 730, "おって": 1407, "できる": 168, "が良い": 319, "ました": -543, "ふだん": 938, "甘えが": -642, "だんど": -807, "十分に": -359, "ていく": 418, "すきと": -1297, "ような": 446, "・・・": 596, "かなり": 1001, "。夕方": 541, "やはり": 916, "ことも": -211, "しかし": 451, "ながら": 577, "かなか": 402, "たちの": 64, "もなく": 117, "困った": 555, "ょっと": -146, "でかけ": -197, "とんど": 608, "やすい": 84, "なんと": -462, "持って": -346, "ょうど": 485, "入れる": 242, "つなぐ": 5, "っかり": 415, "と思う": 155, "ていて": 219, "ければ": -49, "に人が": 230, "かった": -25, "以上に": 82, "『いい": -231, "そして": 195, "として": 96, "なって": -68, "たまた": -143, "くらい": 79, "ういう": 275, "すごく": 215, "のおも": -181, "おけば": 120, "その時": 612, "、それ": 409, "始まる": 32, "ろいろ": 127, "っぱり": 2, "した．": 157, "ない、": -233, "くては": -93, "ちろん": 170, "だって": 140, "ままに": 78, "メール": 8, "ように": -49, "らしき": 116, "にして": -23, "くさん": 55, "ひとつ": 77, "ろそろ": 62, "あまり": 27, "まるで": 24, "色から": 11, "感じる": -11, "。そう": 5, "用する": 3 }, "TW2": { "いとこ": -1284, "してお": -716, "ちがう": -836, "ではな": -796, "分にあ": -1150, "そのま": -612, "まもな": -9, "うにな": -488, "どんど": -359, "気に入": -1867, "かもし": -118, "んでい": -798, "からし": 360, "まるで": -346, "とがあ": -599, "からな": -431, "そもそ": -986, "ではあ": -863, "ともあ": -408, "その後": -610, "をもつ": -128, "れるこ": 252, "でもあ": -714, "とにな": -246, "目の前": -321, "ようや": -147, "でもな": -444, "あるこ": 288, "しかな": 346, "とがで": -255, "てもい": -496, "らと言": -764, "ものす": -729, "ってこ": -148, "るにつ": -371, "いてあ": -123, "いい感": -338, "女の子": -760, "全くな": 232, "してい": -26, "うとし": -39, "という": -21, "ような": -16, "までに": -21, "なるほ": -79, "したこ": -16, "にはな": 14 }, "BW3": { "こと": 458, "ちは": -231, "いい": 375, "もの": 1421, "いう": 246, "その": 816, "して": 200, "はじ": 1178, "でき": 474, "おで": 249, "ある": -150, "なる": 251, "とき": 1059, "これ": 1033, "なっ": -192, "まと": 958, "まま": -89, "この": 991, "うま": 1424, "そう": -890, "受け": 369, "とい": -386, "分か": 603, "上が": 318, "ちょ": 864, "当日": 1141, "おり": -485, "子供": 149, "そこ": 246, "ゆる": -85, "機器": -976, "さん": -835, "ころ": -230, "もら": 1252, "かっ": -406, "なん": 99, "ぞう": 542, "たま": 487, "こそ": -411, "とて": 1133, "かな": 193, "携帯": 21, "つな": 695, "つぶ": 237, "より": -513, "ぞな": -144, "・・": -715, "ため": 592, "とっ": 501, "なら": -190, "もう": 1008, "でも": 555, "知る": 21, "メー": 175, "しい": -368, "さい": -298, "と思": -257, "すぐ": 706, "さあ": 497, "よく": 478, "かか": 650, "まも": 371, "です": -221, "から": -298, "よう": -124, "まし": -213, "いろ": 157, "かけ": 750, "こぼ": 252, "つい": 269, "すか": -215, "電話": -67, "いて": -133, "まだ": 321, "とり": 661, "みた": -370, "それ": 150, "まぁ": 611, "かも": -203, "した": 347, "いか": 338, "すご": 747, "なか": 80, "始ま": 48, "どこ": 386, "難し": 147, "とつ": -225, "日が": 213, "わか": 333, "はま": 422, "あと": 559, "がん": 586, "だけ": -176, "もん": 187, "ただ": 235, "出来": -367, "すき": 194, "アプ": 49, "うち": 121, "けれ": -163, "だろ": -315, "最近": 238, "入れ": 110, "もと": 410, "だい": 248, "物語": 89, "きる": -225, "問題": 172, "なに": 252, "みん": 203, "ます": -99, "もっ": 276, "大会": -130, "変え": 386, "友人": 90, "始め": -143, "で、": 198, "しゃ": 157, "まで": -186, "きま": -106, "頃で": -322, "入場": 127, "べき": -92, "書い": 196, "面白": 78, "だし": 136, "はる": 337, "ずっ": 184, "ませ": -89, "とこ": 86, "かわ": 88, "手に": 51, "ごと": -247, "つけ": 111, "以上": -58, "いた": -43, "ない": 44, "歩く": 74, "何で": 73, "いま": 71, "そく": -365, "考え": 54, "うれ": 109, "よし": 95, "こだ": 47, "しく": -76, "どい": -31, "なく": 31, "いつ": 15, "など": -52, "ええ": 164, "持っ": 63, "のっ": 39, "使っ": 24, "あふ": 178, "ルー": 27, "にぎ": 192, "ちろ": -55, "みろ": 185, "もつ": 61, "通り": -40, "あて": 48, "ここ": 21, "ほど": -3, "祭り": 28, "そし": 34, "渡る": -9, "まさ": 2, "もい": -2, "あっ": 2 }, "TW4": { "ありが": 1289, "なぞな": 1249, "ような": -883, "もはや": 1262, "ところ": 1583, "ちがう": 1001, "ように": -642, "いよい": 590, "ある。": -134, "どのよ": 2005, "可能性": 1318, "とおり": 898, "ようや": 651, "ことが": -636, "プログ": 742, "いっぱ": 955, "くらい": 861, "かなり": 937, "できた": 907, "ことに": -678, "ありま": -431, "ことで": 163, "して人": -716, "しかし": 970, "おりに": -190, "わけで": -291, "ことも": -579, "そのま": 346, "うどん": 792, "サービ": 55, "いけな": -318, "そうで": -375, "した。": -399, "ようで": -381, "してお": 277, "おりま": 759, "かった": -236, "いろい": 679, "こと。": 204, "いって": -270, "ないと": 196, "したお": -228, "なんと": 531, "ことを": 122, "だった": -479, "どんど": 312, "ことは": -205, "はじま": 30, "これは": 281, "なんて": -411, "なかな": 209, "制度に": 183, "あるい": -1252, "いくさ": -192, "ひとつ": 445, "ない。": 59, "いえば": 260, "やって": 86, "みんな": 13, "メール": 26, "すきと": 126, "なんか": 131, "しゃべ": 718, "京都に": 156, "なくな": 65, "いかな": 65, "まって": -125, "はまっ": 109, "いまし": -114, "しない": 80, "よりは": -73, "とこが": 262, "きれい": 31, "さらに": 88, "だって": 80, "おいし": 27, "かわい": 45, "みたい": -27, "手に入": 16, "なんで": -6, "できる": -2 }, "TW3": { "のよう": -655, "という": 390, "ている": -712, "のまま": -57, "の本は": -861, "へよう": 15, "とした": -519, "になっ": -251, "てしま": -665, "らない": -473, "ること": -169, "もしれ": -4, "のよい": 292, "る方は": -599, "ところ": -217, "くして": -457, "として": 113, "ばいい": -593, "すこと": 283, "てほし": -663, "であっ": -561, "ていう": 437, "、そし": -1771, "ういう": -260, "ていく": -117, "である": -325, "と言っ": -593, "はまっ": -541, "と同時": -711, "があっ": 360, "、また": -382, "はない": -123, "てない": -178, "くなっ": -65, "にしか": -180, "、ある": -184, "帯電話": -2, "ておき": -278, "ばなら": -32, "はいえ": -118, "もある": -71, "たこと": -34, "にでも": -167, "といい": -216, "になら": 62, "となっ": 19, "たそう": -64, "もしか": -234, "もまた": -44, "るそう": -27, "かどう": -22, "りした": 8, "にして": -6, "もいい": -14, "の先に": -22 } };
var BDX = (function(){
  var m = {}, total = 0;
  Object.keys(BDX_MODEL).forEach(function(k){ m[k] = BDX_MODEL[k]; Object.keys(BDX_MODEL[k]).forEach(function(x){ total += BDX_MODEL[k][x]; }); });
  var base = -0.5 * total;
  function g(k, key){ var v = m[k] && m[k][key]; return v || 0; }
  return function boundaries(sentence){
    var chars = Array.from(sentence), out = [], offset = 0;
    for(var i = 1; i < chars.length; i++){
      offset += chars[i-1].length;
      var sc = base;
      if(i > 2){ sc += g("UW1", chars[i-3]); sc += g("TW1", chars[i-3]+chars[i-2]+chars[i-1]); }
      if(i > 1){ sc += g("UW2", chars[i-2]); sc += g("BW1", chars[i-2]+chars[i-1]); sc += g("TW2", chars[i-2]+chars[i-1]+chars[i]); }
      sc += g("UW3", chars[i-1]); sc += g("UW4", chars[i]); sc += g("BW2", chars[i-1]+chars[i]);
      if(i + 1 < chars.length){ sc += g("UW5", chars[i+1]); sc += g("BW3", chars[i]+chars[i+1]); sc += g("TW3", chars[i-1]+chars[i]+chars[i+1]); }
      if(i + 2 < chars.length){ sc += g("UW6", chars[i+2]); sc += g("TW4", chars[i]+chars[i+1]+chars[i+2]); }
      if(sc > 0) out.push(offset);
    }
    return out;
  };
})();
var BDX_SKIP = ".spot-btn,script,style,textarea,input,select,option,svg,.num,.g-timer,#bugTimerWidget,.bug-timer-clock,code,pre";
var BDX_CJK = /[぀-ヿ㐀-鿿！-｠]/;
var bdxMade = new WeakSet();
// 名前の区切り用：漢字・ひらがな と カタカナ の切りかわり目（例：大根｜クリームポタージュ）
function nameScript(ch){ if(/[\u30a0-\u30ff]/.test(ch)) return "k"; if(/[\u3040-\u309f\u3400-\u9fff]/.test(ch)) return "j"; return ""; }
/* 名前の改行位置を決める：
   ・区切り目（かっこの前、「・」「：」の後ろ、漢字/ひらがな⇔カタカナの切りかわり）で改行するのがいちばん良い
   ・カタカナの語の途中で切るのはなるべく避ける。行頭に「ー」「ッ」や小さい字、閉じかっこは来させない
   ・行数はなるべく少なく。最後の行が1〜2文字だけになるのも避ける
   ・それでも語の途中で切れるときは、文字を1px小さくして収まるならそちらにする */
var NAME_NO_START = "ーッャュョァィゥェォヮヵヶっゃゅょぁぃぅぇぉ）」』】)、。・：:！？!?";
var NAME_NO_END = "（「『【(";
var nameCanvas = null, nameQ = [], nameTimer = 0;
function nameQueue(el){ if(nameQ.indexOf(el) === -1) nameQ.push(el); if(!nameTimer) nameTimer = requestAnimationFrame(nameFlush); }
function nameFlush(){
  nameTimer = 0;
  var list = nameQ.splice(0), jobs = [];
  list.forEach(function(el){
    if(!el.isConnected) return;
    var text = el.getAttribute("data-nm"); if(text == null){ text = el.textContent; el.setAttribute("data-nm", text); }
    var cs = getComputedStyle(el), w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if(w > 0) jobs.push({ el:el, text:text, w:w, size:parseFloat(cs.fontSize), weight:cs.fontWeight, family:cs.fontFamily });
  });
  jobs.forEach(function(j){
    var plan = namePlan(j.text, j.w, j.size, j.weight, j.family);
    j.el.style.fontSize = plan.tight ? (j.size - 1) + "px" : "";
    var frag = document.createDocumentFragment();
    plan.lines.forEach(function(line){ var sp = document.createElement("span"); sp.className = "nl"; var tn = document.createTextNode(line); bdxMade.add(tn); sp.appendChild(tn); frag.appendChild(sp); });
    j.el.textContent = ""; j.el.appendChild(frag);
  });
}
function namePlan(text, W, size, weight, family){
  if(!nameCanvas) nameCanvas = document.createElement("canvas").getContext("2d");
  var chars = Array.from(text), n = chars.length;
  function costAt(i){ // i文字目の前で改行するときの減点
    var pc = chars[i-1], cc = chars[i];
    if(NAME_NO_START.indexOf(cc) !== -1 || NAME_NO_END.indexOf(pc) !== -1) return Infinity;
    if("(（【「".indexOf(cc) !== -1 || "・：:、)）】」 ".indexOf(pc) !== -1) return 0;
    var a = nameScript(pc), b = nameScript(cc);
    if(a && b && a !== b) return 0;
    if(a === "k" && b === "k") return 60;
    return 25;
  }
  function solve(fs){
    nameCanvas.font = weight + " " + fs + "px " + family;
    var wid = [0]; for(var i = 0; i < n; i++) wid.push(wid[i] + nameCanvas.measureText(chars[i]).width);
    var best = [0], from = [-1];
    for(var j = 1; j <= n; j++){
      best[j] = Infinity; from[j] = -1;
      for(var i = 0; i < j; i++){
        if(best[i] === Infinity) continue;
        var lw = wid[j] - wid[i];
        if(lw > W + 0.5 && j - i > 1) continue;
        var c = best[i] + 100 + (i > 0 ? costAt(i) : 0);
        var len = j - i;
        if(j === n && i > 0 && len <= 2) c += 45;
        if(len === 1 && n > 1) c += 45;
        if(j < n) c += (W - lw) / W * 10;
        if(c < best[j]){ best[j] = c; from[j] = i; }
      }
    }
    var lines = [], j2 = n;
    while(j2 > 0){ var i2 = from[j2]; if(i2 < 0) break; lines.unshift(chars.slice(i2, j2).join("")); j2 = i2; }
    return { cost: best[n], lines: lines.length ? lines : [text] };
  }
  var a = solve(size), b = solve(size - 1);
  if(b.cost + 15 < a.cost) return { lines:b.lines, tight:true };
  return { lines:a.lines, tight:false };
}
// 画面の幅が変わったときや、文字のフォントの読みこみが終わったときに、名前の改行を決め直す
var nameResizeT = 0;
function nameRelayoutAll(){ document.querySelectorAll(".item-name[data-nm]").forEach(nameQueue); }
window.addEventListener("resize", function(){ clearTimeout(nameResizeT); nameResizeT = setTimeout(nameRelayoutAll, 150); });
// （フォントは後から読みこまれるので、読みこみが終わるたびと、ページの読みこみ後にも決め直す）
try{ if(document.fonts){ document.fonts.ready.then(nameRelayoutAll); document.fonts.addEventListener("loadingdone", nameRelayoutAll); } }catch(e){}
window.addEventListener("load", function(){ nameRelayoutAll(); setTimeout(nameRelayoutAll, 1500); });
function bdxText(node){
  if(bdxMade.has(node)) return;
  var t = node.nodeValue;
  if(!t || t.length < 4 || !BDX_CJK.test(t)) return;
  var par = node.parentElement;
  if(!par || par.closest(BDX_SKIP)) return;
  // 1行のままにしている所（nowrap）には入れない（<wbr> があると、そこで折り返されてしまうため）
  try{ var ws = getComputedStyle(par); if((ws.textWrapMode || ws.whiteSpace) === "nowrap" || ws.whiteSpace === "nowrap" || ws.whiteSpace === "pre") return; }catch(e){}
  var nameEl = par.closest(".item-name");
  if(nameEl){ nameQueue(nameEl); return; }
  var cuts = BDX(t);
  if(!cuts.length) return;
  var frag = document.createDocumentFragment(), start = 0;
  cuts.concat([t.length]).forEach(function(c, i){
    var piece = document.createTextNode(t.slice(start, c)); bdxMade.add(piece); frag.appendChild(piece);
    if(i < cuts.length) frag.appendChild(document.createElement("wbr"));
    start = c;
  });
  par.replaceChild(frag, node);
}
function bdxTree(root){
  if(root.nodeType === 3){ bdxText(root); return; }
  if(root.nodeType !== 1 || root.closest && root.closest(BDX_SKIP)) return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
  while(w.nextNode()) list.push(w.currentNode);
  list.forEach(bdxText);
}
try{
  bdxTree(document.body);
  new MutationObserver(function(muts){
    muts.forEach(function(mu){ mu.addedNodes.forEach(function(n){ if(n.isConnected) bdxTree(n); }); });
  }).observe(document.body, { childList:true, subtree:true });
}catch(e){}
};

/* 起動：保存されている言語（無ければブラウザの言語）を本サイトの js/i18n.js と同じ決め方で選び、
   日本語以外はその言語の翻訳ファイルを先に読みこんでから本体を動かす */
(function(){
  var codes = ["ja","en","zh-CN","zh-TW","ko","th"], lang = "ja";
  try{
    var saved = localStorage.getItem("lang");
    if(saved && codes.indexOf(saved) !== -1) lang = saved;
    else {
      var nav = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || "ja"], found = null;
      for(var i = 0; i < nav.length && !found; i++){
        var l = String(nav[i] || "").toLowerCase();
        found = codes.filter(function(c){ return c.toLowerCase() === l; })[0] || codes.filter(function(c){ return c.toLowerCase().indexOf(l.slice(0, 2)) === 0; })[0] || null;
      }
      if(found) lang = found;
    }
  }catch(e){}
  if(lang === "ja"){ window.__hatopiMain(); return; }
  if(window.HATOPI_DATA && window.HatopiData && window.fetch){
    // 本サイト：今のページと同じ locales/<言語>.json に、新UIで増えた文言（locales/new-ui-<言語>.json）を足す
    var get = function(u){ return fetch(u).then(function(r){ return r.ok ? r.json() : {}; }).catch(function(){ return {}; }); };
    Promise.all([get("locales/" + lang + ".json?v=91"), get("locales/new-ui-" + lang + ".json?v=7ddb859c")]).then(function(r){
      var t = {}; [r[0], r[1]].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ t[k] = o[k]; }); });
      window.HATOPI_ASSET = window.HATOPI_ASSET || {};
      window.HATOPI_ASSET["i18n-" + lang] = { data: { t: t, d: window.HatopiData.buildI18n(lang) } };
      window.__hatopiMain();
    });
    return;
  }
  var sc = document.createElement("script");
  sc.src = "assets/i18n-" + lang + ".js";
  sc.onload = sc.onerror = function(){ window.__hatopiMain(); };
  document.head.appendChild(sc);
})();
