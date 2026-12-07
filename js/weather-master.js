// js/weather-master.js
// 天気名マスターテーブル：ゲーム内アイコン／絵文字・出現判定用カテゴリ（晴れ/雨/虹）・
// i18nキーを一元管理する。js/data-weather.js の生データ（天気名の文字列）はこのテーブルを
// 介してのみ解釈し、図鑑（js/main.js）・出現カレンダー（同じくjs/main.js内）の
// 両方から参照する。
//
// gameIcon: js/icons.js の icon() に渡す名前（ICON_IMAGE_SRCで既存のゲーム内アイコン画像に
// 差し替え済みのもの）。すべての天気に専用アイコンがある。
// 2026年12月にゲーム内の天気一覧の全アイコン（images/weather/）がそろったため、全天気に
// 専用アイコンを割り当てている（gameIconが無い天気が増えた場合だけ絵文字にフォールバックする）。
// なお「晴れ」は18:00〜翌6:00(JST)の間だけ夜用アイコン(weatherSunNight)に差し替わる。
// これは天気名では区別されないため、weatherIconHTML()がopts.hourを見て切り替える
//（NIGHT_ICON_OVERRIDESを参照）。
//
// dexCategory: 既存の図鑑出現判定（c.weather配列、"晴れ"/"雨"/"虹"の3値のみ）に渡すための
// 粗いカテゴリ。流星雨・オーロラ・猛暑・花吹雪など、出現条件データ側に存在しない特殊気象は
// 便宜上すべて「晴れ」（＝雨でも虹でもない）に丸めている。雪（弱い雪/大雪/豪雪）はゲーム内の
// 出現判定上「雨」として扱われるため、ここも「雨」にしている。今後これらの天気で出現条件が
// 追加される場合は、ここにカテゴリを増やすのではなく、まずc.weather側の値域を確認すること。
//
// 天気名は今後増える可能性があるため、未知の名前が来てもUNKNOWN_WEATHERへ安全にフォールバックし、
// 表示が崩れないようにする（絵文字なし・翻訳キーなし＝生の文字列をそのまま表示）。
const WEATHER_MASTER = {
  "晴れ":     { emoji: "☀️", gameIcon: "weatherSun",     dexCategory: "晴れ", i18nKey: "weather_sunny" },
  // 「雨」単体は実データ(hourly)には出現しないが、天気手動入力（MANUAL_WEATHER_OPTIONS）の
  // 選択肢として存在するため、ここにも定義しておく
  "雨":       { emoji: "🌧️", gameIcon: "weatherRain",    dexCategory: "雨",   i18nKey: "weather_rain" },
  "くもり":   { emoji: "☁️", gameIcon: "weatherCloudy",  dexCategory: "晴れ", i18nKey: "weather_cloudy" },
  "小雨":     { emoji: "🌧️", gameIcon: "weatherLightRain", dexCategory: "雨",   i18nKey: "weather_light_rain" },
  "大雨":     { emoji: "🌧️", gameIcon: "weatherHeavyRain", dexCategory: "雨",   i18nKey: "weather_heavy_rain" },
  "豪雨":     { emoji: "⛈️", gameIcon: "weatherStorm",             dexCategory: "雨",   i18nKey: "weather_storm" },
  "天気雨":   { emoji: "🌦️", gameIcon: "weatherSunShower", dexCategory: "雨",   i18nKey: "weather_sun_shower" },
  // 夜間の雨系。名称に反して出現判定上は「雨」カテゴリとして扱う（README/仕様書参照）
  "月雨":     { emoji: "🌙", gameIcon: "weatherMoonRain", dexCategory: "雨",   i18nKey: "weather_moon_rain" },
  "虹":       { emoji: "🌈", gameIcon: "weatherRainbow", dexCategory: "虹",   i18nKey: "weather_rainbow" },
  "月虹":     { emoji: "🌈", gameIcon: "weatherMoonRainbow", dexCategory: "虹", i18nKey: "weather_moon_rainbow" },
  "流星雨":   { emoji: "☄️", gameIcon: "weatherMeteor",  dexCategory: "晴れ", i18nKey: "weather_meteor" },
  "流星雨1":  { emoji: "☄️", gameIcon: "weatherMeteor1",  dexCategory: "晴れ", i18nKey: "weather_meteor" },
  "流星雨2":  { emoji: "☄️", gameIcon: "weatherMeteor2",  dexCategory: "晴れ", i18nKey: "weather_meteor" },
  "流星雨3":  { emoji: "☄️", gameIcon: "weatherMeteor3",  dexCategory: "晴れ", i18nKey: "weather_meteor" },
  // 以下は今回収集済みの2ヶ月（2026年9-10月）には未出現。元サイトの仕様上存在するため、
  // 名前が来ても表示だけは崩れないよう先に定義しておく（出現時期・出現条件は未確認）
  // 番号なしの「オーロラ」は、流星雨と同じく種類を区別しない表記（2026/12/26の18:00〜24:00で初出）
  "オーロラ":  { emoji: "🌌", gameIcon: "weatherAurora1", dexCategory: "晴れ", i18nKey: "weather_aurora" },
  "オーロラ1": { emoji: "🌌", gameIcon: "weatherAurora1", dexCategory: "晴れ", i18nKey: "weather_aurora" },
  "オーロラ2": { emoji: "🌌", gameIcon: "weatherAurora2", dexCategory: "晴れ", i18nKey: "weather_aurora" },
  "オーロラ3": { emoji: "🌌", gameIcon: "weatherAurora3", dexCategory: "晴れ", i18nKey: "weather_aurora" },
  "弱い雪":   { emoji: "❄️", gameIcon: "weatherLightSnow", dexCategory: "雨",   i18nKey: "weather_light_snow" },
  "大雪":     { emoji: "❄️", gameIcon: "weatherHeavySnow", dexCategory: "雨",   i18nKey: "weather_heavy_snow" },
  "豪雪":     { emoji: "❄️", gameIcon: "weatherBlizzard", dexCategory: "雨",   i18nKey: "weather_blizzard" },
  "猛暑":     { emoji: "🔥", gameIcon: "weatherHeatwave", dexCategory: "晴れ", i18nKey: "weather_heatwave" },
  "花吹雪":   { emoji: "🌸", gameIcon: "weatherSakura", dexCategory: "晴れ", i18nKey: "weather_sakura_blizzard" },
  // 「今：/次：」の6時間ウィンドウ表示専用の統一カテゴリ（weatherWindowCategory()参照）。
  // 弱い雪/大雪/豪雪を区別せず「雪」とだけ表示してよいとのことなので、ここに代表値として定義する
  "雪":       { emoji: "❄️", gameIcon: "weatherRain", dexCategory: "雨",   i18nKey: "weather_snow" },
};

const UNKNOWN_WEATHER = { emoji: "", gameIcon: null, dexCategory: "晴れ", i18nKey: null };

function weatherInfo(name) {
  return WEATHER_MASTER[name] || UNKNOWN_WEATHER;
}

// 図鑑の出現判定（c.weather配列）に渡すためのカテゴリ（"晴れ"/"雨"/"虹"のいずれか）
function weatherDexCategory(name) {
  return weatherInfo(name).dexCategory;
}

// 天気名の絵文字（マスター未登録の名前は空文字）
function weatherEmoji(name) {
  return weatherInfo(name).emoji;
}

// 天気名のi18nキー（マスター未登録の名前はnull＝呼び出し側は生の名前をそのまま表示すること）
function weatherI18nKey(name) {
  return weatherInfo(name).i18nKey;
}

// ゲーム内アイコン画像は絵柄の周囲に余白があり、絵文字と同じpx指定では小さく見えるため、
// 見た目のサイズを絵文字にそろえるための拡大率（実測: 絵文字は字送り箱をほぼ埋めるのに対し、
// 雨アイコン（images/currency/rainy.png）は中央の絵柄が箱の約6割強しかない）
const WEATHER_ICON_IMG_SCALE = 1.4;

// アイコン画像ごとの「絵柄の量」＝ √(不透明な部分の面積) ÷ 画像の一辺（透明度で重み付けした実測値）。
// 画像によって余白や絵柄の密度がまちまちなため、雨アイコン（rainy.png）の見え方の大きさを基準に、
// 表示する箱の大きさは同じまま、内側の余白（padding）で絵柄の見え方の大きさをそろえる
// （外形の大きさではなく面積でそろえるのは、月や太陽の光線のように細い部分が多い絵柄が
//  小さく見えてしまうのを防ぐため。基準より絵柄の量が少ないものは箱いっぱいまでの表示にとどめる）。
// アイコン画像を差し替えたときは、この値も測り直すこと
const WEATHER_ICON_BASE_FIT = 0.472;
const WEATHER_ICON_FIT = {
  weatherSun: 0.611,
  weatherSunNight: 0.411,
  weatherRain: 0.472,
  weatherLightRain: 0.57,
  weatherHeavyRain: 0.593,
  weatherStorm: 0.711,
  weatherSunShower: 0.366,
  weatherMoonRain: 0.393,
  weatherRainbow: 0.643,
  weatherMoonRainbow: 0.531,
  weatherCloudy: 0.687,
  weatherMeteor: 0.545,
  weatherMeteor1: 0.545,
  weatherMeteor2: 0.545,
  weatherMeteor3: 0.498,
  weatherAurora1: 0.648,
  weatherAurora2: 0.676,
  weatherAurora3: 0.602,
  weatherLightSnow: 0.694,
  weatherHeavySnow: 0.754,
  weatherBlizzard: 0.751,
  weatherHeatwave: 0.77,
  weatherSakura: 0.698
};

// 天気名では区別されないが、夜間(18:00〜翌6:00 JST)だけ別アイコンを使いたい天気。
// weatherIconHTML()がopts.hourを受け取った時だけ参照する
const NIGHT_ICON_OVERRIDES = {
  "晴れ": "weatherSunNight",
};

function isNightHour(hour) {
  return hour != null && (hour >= 18 || hour < 6);
}

// 天気名に対応するHTML（アイコンまたは絵文字）を返す。ゲーム内アイコン画像（js/icons.js）があれば
// それを、無ければ絵文字にフォールバックする。
// opts.sizeは「絵文字として見えるサイズ」の指定。アイコン画像側は見た目をそろえるため
// 内部で拡大して描画する。
// opts.hour（JSTの0〜23）を渡すと、夜間アイコンが定義されている天気（現状は「晴れ」のみ）を
// 夜用アイコンに差し替える。省略時は常に日中用アイコンのまま。
// ブラウザ環境（window.icon）専用
function weatherIconHTML(name, opts) {
  const info = weatherInfo(name);
  const size = (opts && opts.size) || 13;
  let gameIcon = info.gameIcon;
  if (opts && isNightHour(opts.hour) && NIGHT_ICON_OVERRIDES[name]) {
    gameIcon = NIGHT_ICON_OVERRIDES[name];
  }
  if (gameIcon && typeof window !== "undefined" && typeof window.icon === "function") {
    const box = Math.round(size * WEATHER_ICON_IMG_SCALE);
    const fit = WEATHER_ICON_FIT[gameIcon] || WEATHER_ICON_BASE_FIT;
    const pad = Math.max(0, box * (1 - Math.min(1, WEATHER_ICON_BASE_FIT / fit)) / 2);
    let html = window.icon(gameIcon, { size: box });
    if (pad > 0.05) {
      html = html.replace(`style="width:${box}px;height:${box}px;"`,
        `style="width:${box}px;height:${box}px;padding:${pad.toFixed(2)}px;box-sizing:border-box;"`);
    }
    return `${html} `;
  }
  return info.emoji ? `<span style="font-size:${size}px;line-height:1;">${info.emoji}</span> ` : "";
}

// 流星雨1/2/3・流星雨（無印）をまとめて判定するためのヘルパー
function isMeteorWeather(name) {
  return typeof name === "string" && name.startsWith("流星雨");
}

// オーロラ（無印・1〜3）。カレンダーの6時間ごとの要約アイコンではオーロラ1のアイコンで表示する
function isAuroraWeather(name) {
  return typeof name === "string" && name.startsWith("オーロラ");
}

function isRainbowWeather(name) {
  return name === "虹" || name === "月虹";
}

// 6時間ウィンドウの「本当の」天気（晴れ/雨/虹/流星雨/雪の5択）。
// くもり・小雨・大雨・豪雨・天気雨・月雨・月虹などは、これらのいずれかを構成する
// バリエーションに過ぎないため、ここで畳み込む。「今：/次：」の表示はこの関数の
// 戻り値をそのまま使う（1時間ごとの内訳表示にはこの関数を使わない）。
// 雪（弱い雪/大雪/豪雪）は「今：/次：」表示上は区別せず「雪」に統一する。
// 図鑑の出現判定（render()側）はこの戻り値をさらにweatherDexCategory()へ通すため、
// 雪はそこで「雨」として扱われる（ゲーム内の出現判定上、雪は雨判定のため）
function weatherWindowCategory(name) {
  if (isMeteorWeather(name)) return "流星雨";
  if (name === "大雪" || name === "豪雪" || name === "弱い雪") return "雪";
  return weatherDexCategory(name);
}

// 出現カレンダーの6時間ウィンドウ要約アイコン用：そのウィンドウ内の1時間ごとの天気の
// 配列から、表示すべき代表天気を1〜2件返す（実際のアイコン描画はweatherIconHTMLへ）。
// 優先順位: 流星雨 > オーロラ > 虹 > 雨 > 晴れ（くもり等はすべて晴れ扱い）。
// オーロラ（無印・1〜3）はオーロラ1のアイコンで表示する。
// ただし「雨」と「流星雨」が両方含まれる場合だけは、流星雨だけに丸めず両方を返す
// （雨のち流星雨のような日に、雨の情報が消えてしまわないようにするため）。
// 雪（弱い雪/大雪/豪雪）はdexCategory上「雨」なので、この要約アイコンでは雨アイコンにまとめる
function weatherWindowIcons(hourlyNames) {
  let hasRain = false, hasRainbow = false, hasMeteor = false, hasAurora = false;
  (hourlyNames || []).forEach(name => {
    if (!name) return;
    if (isMeteorWeather(name)) hasMeteor = true;
    else if (isAuroraWeather(name)) hasAurora = true;
    else if (isRainbowWeather(name)) hasRainbow = true;
    // 雪（弱い雪/大雪/豪雪）もdexCategory上「雨」のため、要約アイコンは雨アイコンにまとめる
    else if (weatherDexCategory(name) === "雨") hasRain = true;
  });
  if (hasMeteor) return hasRain ? ["雨", "流星雨"] : ["流星雨"];
  if (hasAurora) return ["オーロラ1"];
  if (hasRainbow) return ["虹"];
  if (hasRain) return ["雨"];
  return ["晴れ"];
}

// tools/validate-weather-data.js（Node）から読み込めるようにする
if (typeof module !== "undefined") {
  module.exports = { WEATHER_MASTER, weatherInfo, weatherDexCategory, weatherEmoji, weatherI18nKey, weatherIconHTML, isMeteorWeather, isAuroraWeather, isRainbowWeather, weatherWindowCategory, weatherWindowIcons };
}
