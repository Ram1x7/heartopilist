// 新UIが js/data-*.js から組み立てたデータ（new-ui/js/hatopi-data.js）と、試作に写してあるデータを比べる
// 使いかた： node new-ui/tests/data-source-check.js <試作のhtml> <試作のassetsフォルダ>
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const [protoPath, assetDir] = process.argv.slice(2);
const ctx = vm.createContext({ console });
const files = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /^data-.*\.js$/.test(f));
files.sort((a, b) => (/apk|reviewed/.test(a) ? 1 : 0) - (/apk|reviewed/.test(b) ? 1 : 0)); // 追加データは本体のあと（今のページと同じ順）
for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'new-ui/js/hatopi-data.js'), 'utf8'), ctx);
const D = vm.runInContext('HatopiData.build()', ctx);
const H = {}; const W = { HATOPI_ASSET: H };
for (const a of ['catalog', 'achievements', 'events', 'map', 'ordertrend', 'pets', 'shop']) {
  vm.runInNewContext(fs.readFileSync(path.join(assetDir, a + '.js'), 'utf8'), { window: W, HATOPI_ASSET: H });
}
const proto = fs.readFileSync(protoPath, 'utf8');
const inline = v => { const m = proto.match(new RegExp('\\nvar ' + v + ' = (?:\\(HD && HD\\.\\w+\\) \\|\\| )?(.*);\\n')); return m ? JSON.parse(m[1]) : undefined; };
const spotsSrc = proto.slice(proto.indexOf('var REAL_DAILY_SPOTS = '), proto.indexOf('};', proto.indexOf('var REAL_DAILY_SPOTS = ')) + 2);
const SP = vm.runInNewContext(spotsSrc + ';REAL_DAILY_SPOTS', { HD: null });
const linksSrc = proto.match(/var MAP_LINK_LOCATIONS = (?:\(HD && HD\.\w+\) \|\| )?(\{.*?\});/)[1];
// キーの並び順はちがっても同じとみなす
const sortKeys = v => Array.isArray(v) ? v.map(sortKeys) : (v && typeof v === 'object') ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])])) : v;
// 画像の場所は拡張子をのぞいて比べる（素材・種の画像は、切り抜きにしたときに .jpg → .png にしたため。new-ui/build/jpg-to-png.json）
const imgStem = v => typeof v === 'string' && /^images\/.+\.(jpg|png|PNG|webp)$/.test(v) ? v.replace(/\.[^.\/]+$/, '') : v;
const stemAll = v => Array.isArray(v) ? v.map(stemAll) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, stemAll(x)])) : imgStem(v);
const plain = x => sortKeys(stemAll(JSON.parse(JSON.stringify(x))));
// 並びや中身のちがいを、わかりやすく出す
function diff(name, a, b) {
  a = plain(a); b = plain(b);
  if (JSON.stringify(a) === JSON.stringify(b)) { console.log('同じ  ', name); return 0; }
  const out = [];
  if (Array.isArray(a) && Array.isArray(b)) {
    const key = x => x && (x.id ?? x.code ?? x.videoId ?? x.name);
    const ka = new Map(a.map(x => [JSON.stringify(key(x)), x])), kb = new Map(b.map(x => [JSON.stringify(key(x)), x]));
    for (const [k, x] of ka) { if (!kb.has(k)) out.push('  本サイトのデータにだけある: ' + k); else if (JSON.stringify(x) !== JSON.stringify(kb.get(k))) { const y = kb.get(k); const ks = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(f => JSON.stringify(x[f]) !== JSON.stringify(y[f])); out.push('  ちがう: ' + k + ' ' + ks.map(f => f + '=' + JSON.stringify(x[f])?.slice(0, 60) + ' / 試作 ' + JSON.stringify(y[f])?.slice(0, 60)).join(' ; ')); } }
    for (const k of kb.keys()) if (!ka.has(k)) out.push('  試作にだけある: ' + k);
    if (!out.length) out.push('  並び順だけちがう');
  } else if (a && b && typeof a === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push('  ちがう: ' + k + ' ' + JSON.stringify(a[k])?.slice(0, 120) + ' / 試作 ' + JSON.stringify(b[k])?.slice(0, 120));
  }
  console.log('ちがう', name, '(' + out.length + ')'); out.slice(0, 12).forEach(l => console.log(l));
  return out.length;
}
let n = 0;
for (const c of Object.keys(H.catalog.data)) n += diff('図鑑 ' + c, D.catalog[c], H.catalog.data[c]);
n += diff('ペット', D.pets, H.pets.data);
n += diff('実績', D.achievements, H.achievements.data);
n += diff('イベント（情報）', D.events, H.events.data);
n += diff('商店', D.shop, H.shop.data);
n += diff('オーダートレンド', D.ordertrend, H.ordertrend.data);
n += diff('マップ', D.map, H.map.data);
n += diff('マップへのリンクの場所', D.mapLinkLocations, JSON.parse(linksSrc));
n += diff('Q&A', D.faq, inline('FAQ_DATA'));
n += diff('アプデ履歴', D.updates, inline('UPDATES_DATA'));
n += diff('場所動画', D.videos, inline('VIDEO_DATA'));
n += diff('定時クエスト', D.dailyQuests, inline('DAILY_QUESTS'));
n += diff('毎日更新系', D.dailyUpdates, inline('DAILY_UPDATES'));
n += diff('イベント（ホーム・カレンダー）', D.realEvents, inline('REAL_EVENTS'));
n += diff('ギフトコード', D.codes, inline('REAL_CODES'));
n += diff('天気', D.weather, inline('REAL_WEATHER_DATA'));
n += diff('蛍石・オーク', D.dailySpots, SP);
console.log('ちがいの数', n);
// データの訳（試作の assets/i18n-<言語>.js の d と比べる）
const sortedJSON = x => JSON.stringify(plain(x));
for (const l of ['en', 'zh-CN', 'zh-TW', 'ko', 'th']) {
  const W2 = { HATOPI_ASSET: {} };
  vm.runInNewContext(fs.readFileSync(path.join(assetDir, 'i18n-' + l + '.js'), 'utf8'), { window: W2, HATOPI_ASSET: W2.HATOPI_ASSET });
  const want = W2.HATOPI_ASSET['i18n-' + l].data.d, got = vm.runInContext('HatopiData.buildI18n(' + JSON.stringify(l) + ')', ctx);
  if (sortedJSON(want) === sortedJSON(got)) { console.log('同じ   データの訳', l); continue; }
  const ks = [...new Set([...Object.keys(want), ...Object.keys(got)])];
  console.log('ちがう データの訳', l);
  for (const k of ks) { const a = got[k] || {}, b = want[k] || {}; const ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(i => a[i] !== b[i]); if (ids.length) console.log('  ', k, ids.length + '件', ids.slice(0, 3).map(i => i + ': ' + JSON.stringify(a[i]) + ' / 試作 ' + JSON.stringify(b[i])).join(' ; ')); }
}
// マップの画像の名前（試作の assets/map.js の画像の名前と同じものがそろっている）
{ const want = Object.keys(H.map.img).map(k => k.slice(4)).sort(), got = Object.keys(D.mapImages).sort();
  console.log(JSON.stringify(want) === JSON.stringify(got) ? '同じ   マップの画像の名前' : 'ちがう マップの画像の名前 ' + JSON.stringify(want.filter(k => !got.includes(k))) + ' / ' + JSON.stringify(got.filter(k => !want.includes(k)))); }
