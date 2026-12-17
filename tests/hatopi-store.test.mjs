import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const src = p => fs.readFileSync(new URL(p, root), 'utf8');
// 新しい画面に置きかえる前のページ（tests/old-site/ に写しがある）
const oldPage = p => src(p.endsWith('.html') ? 'tests/old-site/' + p : p);
// サンドボックスの中で作られたオブジェクトを、比べられる普通のオブジェクトにする
const plain = x => JSON.parse(JSON.stringify(x));

// localStorage の代わり（今のページと同じ文字列の保存）
function makeStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    map: m,
    get length() { return m.size; },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); }
  };
}
function load(initial) {
  const storage = makeStorage(initial);
  const window = { localStorage: storage };
  const c = vm.createContext({ window, JSON, Date, Number, String, Array, Object, Math });
  vm.runInContext(src('js/hatopi-store.js'), c);
  return { S: window.HatopiStore, storage };
}

test('図鑑の生き物はidキーで checkedData / authData に保存する（今の index.html と同じ）', () => {
  const { S, storage } = load({ checkedData: JSON.stringify({ fish_1: true }), authData: '{}' });
  const fish1 = { id: 'fish_1', name: 'ヨーロピアンパーチ' };
  assert.deepEqual(plain(S.getRecord('fish', fish1)), { comp: true, auth: false });
  S.setRecord('fish', fish1, { auth: true });
  assert.deepEqual(JSON.parse(storage.getItem('authData')), { fish_1: true });
  S.setRecord('fish', fish1, { comp: false });
  assert.deepEqual(JSON.parse(storage.getItem('checkedData')), {});
  // 砂像・雪像・貝殻・かぼちゃも同じ場所
  for (const cat of ['bug', 'bird', 'sand', 'snow', 'shell', 'kabotya']) {
    assert.equal(S.recordPlace(cat).comp, 'checkedData');
  }
});

test('昔の名前キーの記録も読めて、idキーへ移せる', () => {
  const { S, storage } = load({ checkedData: JSON.stringify({ 'ヨーロピアンパーチ': true }) });
  const fish1 = { id: 'fish_1', name: 'ヨーロピアンパーチ' };
  assert.equal(S.getRecord('fish', fish1).comp, true);
  assert.equal(S.migrateCreatureNameKeys([fish1]), true);
  assert.deepEqual(JSON.parse(storage.getItem('checkedData')), { fish_1: true });
});

test('料理は food_checked / food_auth、園芸は garden_checked / garden_auth に、今のページと同じく id キーで保存する', () => {
  const { S, storage } = load({});
  S.setRecord('food', { id: 'food_1', name: '田園サラダ' }, { comp: true, auth: true });
  assert.deepEqual(JSON.parse(storage.getItem('food_checked')), { food_1: true });
  assert.deepEqual(JSON.parse(storage.getItem('food_auth')), { food_1: true });
  S.setRecord('crop', { id: 'crop_1', name: '稲' }, { comp: true });
  S.setRecord('flower', { id: 'flower_1', name: 'バラ' }, { auth: true });
  assert.deepEqual(JSON.parse(storage.getItem('garden_checked')), { crop_1: true });
  assert.deepEqual(JSON.parse(storage.getItem('garden_auth')), { flower_1: true });
});

test('料理・園芸の昔の名前キーの記録も読める', () => {
  const { S } = load({ food_checked: '{"田園サラダ":true}', garden_auth: '{"バラ":true}' });
  assert.equal(S.getRecord('food', { id: 'food_1', name: '田園サラダ' }).comp, true);
  assert.equal(S.getRecord('flower', { id: 'flower_1', name: 'バラ' }).auth, true);
});

// ── 今のページの移行処理を、そのまま動かして結果を比べる ──
// （新しい画面に切りかえても、今のページで開いたときと同じ形・同じ中身の記録になることを確かめる）
function dataCtx() {
  const c = vm.createContext({});
  for (const f of ['fish', 'bugs', 'birds', 'sand', 'snow', 'shell', 'kabotya', 'foods', 'crops', 'flowers', 'dogs', 'cats']) {
    vm.runInContext(src(`js/data-${f}.js`).replace(/^(const|let) /mg, 'var '), c);
  }
  return c;
}
// ページのソースから、名前の付いた関数（または即時実行の関数）の部分だけを取り出す
function cut(source, marker) {
  const at = source.indexOf(marker);
  assert.ok(at !== -1, `${marker} が見つかる`);
  let start = source.lastIndexOf('\n', at) + 1, depth = 0, i = source.indexOf('{', at);
  for (; i < source.length; i++) { if (source[i] === '{') depth++; else if (source[i] === '}' && --depth === 0) break; }
  let end = i + 1;
  if (source.slice(end, end + 4) === ')();') end += 4;
  return source.slice(start, end);
}
// Object.keys(localStorage) が使える、今のブラウザに近い localStorage の代わり
function browserStorage(initial) {
  const st = {};
  Object.defineProperties(st, {
    getItem: { value: k => (Object.prototype.hasOwnProperty.call(st, k) ? st[k] : null) },
    setItem: { value: (k, v) => { st[k] = String(v); } },
    removeItem: { value: k => { delete st[k]; } },
    key: { value: i => Object.keys(st)[i] ?? null },
    length: { get: () => Object.keys(st).length }
  });
  Object.entries(initial).forEach(([k, v]) => { st[k] = v; });
  return st;
}
const snapshot = st => Object.fromEntries(Object.keys(st).sort().map(k => [k, st[k]]));
function messyRecords(d) {
  const f = d.foodsData, cr = d.cropData, fl = d.flowerData, fi = d.fishData;
  return {
    checkedData: JSON.stringify({ [fi[0].id]: true, [fi[1].name]: true, [fi[2].id]: true, [fi[2].name]: false, 'もう無い名前': true }),
    authData: JSON.stringify({ [fi[3].name]: true, [cr[0].name]: true, [fl[1].name]: true, 'その他': true }),
    food_checked: JSON.stringify({ [f[0].id]: true, [f[1].name]: true, [f[2].id]: false, [f[2].name]: true, '消えた料理': true }),
    food_auth: JSON.stringify({ [f[5].name]: true }),
    garden_checked: JSON.stringify({ [cr[1].name]: true, [fl[0].id]: true, [cr[2].name]: true, [cr[2].id]: false }),
    pets: JSON.stringify([{ id: 1, name: 'ポチ', type: 'dog' }, { id: 2, name: 'タマ', type: 'cat' }, { id: 3, name: 'もう済み', type: 'cat' }]),
    pet_1_dog_0: '{"like":true,"dislike":false,"given":true}',
    pet_1_dog_2: '{"like":false,"dislike":true,"given":false}',
    [`pet_1_dog_food_${d.dogFoods[2].id}`]: '{"like":false,"dislike":false,"given":true}',
    pet_1_dog_999: '{"like":true}',
    pet_2_cat_5: '{"given":true}',
    pet_3_cat_migrated_v2: '1',
    pet_3_cat_4: '{"like":true}',
    'petitpla-checked': '{"a":true}'
  };
}
test('移行の結果が、今の index.html・foods.html・garden.html・pet.html とまったく同じ', () => {
  const d = dataCtx();
  const init = messyRecords(d);
  // 今のページ
  const old = browserStorage(init);
  const oc = vm.createContext({ localStorage: old, JSON, Object, String, RegExp, parseInt, Set, creatures: [].concat(d.fishData, d.bugData, d.birdData, d.sandData, d.snowData, d.shellData, d.kabotyaData), foodsData: d.foodsData, cropData: d.cropData, flowerData: d.flowerData, dogFoods: d.dogFoods, catFoods: d.catFoods });
  const main = src('js/main.js'), foods = oldPage('foods.html'), garden = oldPage('garden.html'), pet = oldPage('pet.html');
  vm.runInContext(`var checkedData = JSON.parse(localStorage.getItem("checkedData") || "{}"); var authData = JSON.parse(localStorage.getItem("authData") || "{}");\n${cut(main, 'function migrateCheckedAuthDataToIds')}\nmigrateCheckedAuthDataToIds();`, oc);
  vm.runInContext(`(function(){ let checkedData = JSON.parse(localStorage.getItem("food_checked") || "{}"); let authData = JSON.parse(localStorage.getItem("food_auth") || "{}");\n${cut(foods, '(function migrateFoodDataToIds')}\n})();`, oc);
  vm.runInContext(`(function(){ let checkedData = JSON.parse(localStorage.getItem("garden_checked") || "{}");\n${cut(garden, '(function migrateGardenAuthData')}\nlet authData = JSON.parse(localStorage.getItem("garden_auth") || "{}");\n${cut(garden, '(function migrateGardenDataToIds')}\n})();`, oc);
  vm.runInContext(`(function(){ var pets = JSON.parse(localStorage.getItem("pets")); ${cut(pet, 'function foodStateKey')}\n${cut(pet, 'function getFoodsFor')}\n${cut(pet, 'function migrateLegacyFoodKeys')}\nmigrateLegacyFoodKeys(); })();`, oc);
  // 新しい画面（同じ順に呼ぶ）
  const { S, storage } = load(init);
  S.migrateCreatureNameKeys([].concat(d.fishData, d.bugData, d.birdData, d.sandData, d.snowData, d.shellData, d.kabotyaData));
  S.migrateFoodNameKeys(d.foodsData);
  S.migrateGardenKeys(d.cropData, d.flowerData);
  S.pets.migrateLegacyFoodKeys(p => (p.type === 'dog' ? d.dogFoods : d.catFoods));
  const now = Object.fromEntries([...storage.map.keys()].sort().map(k => [k, storage.map.get(k)]));
  assert.deepEqual(now, snapshot(old));
  // 念のため：移行で消えた記録が無い（名前キー→idキーに移っただけ）
  assert.ok(JSON.parse(now.food_checked)[d.foodsData[1].id]);
  assert.ok(JSON.parse(now.garden_auth)[d.cropData[0].id]);
  assert.ok(now[`pet_1_dog_food_${d.dogFoods[0].id}`]);
  // 2回目は何も変わらない
  S.migrateFoodNameKeys(d.foodsData); S.migrateGardenKeys(d.cropData, d.flowerData); S.pets.migrateLegacyFoodKeys(p => (p.type === 'dog' ? d.dogFoods : d.catFoods));
  assert.deepEqual(Object.fromEntries([...storage.map.keys()].sort().map(k => [k, storage.map.get(k)])), now);
});

test('ほかの記録の値を消さずに1項目だけ書きかえる', () => {
  const { S, storage } = load({ checkedData: JSON.stringify({ fish_1: true, bug_3: true, fish_9: true }) });
  S.setRecord('fish', { id: 'fish_2', name: 'x' }, { comp: true });
  assert.deepEqual(JSON.parse(storage.getItem('checkedData')), { fish_1: true, bug_3: true, fish_9: true, fish_2: true });
});

test('壊れた記録があっても止まらず、勝手に消さない', () => {
  const { S, storage } = load({ checkedData: '{壊れた' });
  assert.deepEqual(plain(S.getRecord('fish', { id: 'fish_1', name: 'a' })), { comp: false, auth: false });
  assert.equal(storage.getItem('checkedData'), '{壊れた');
});

test('実績・商店・オーダートレンド・ギフトコード', () => {
  const { S, storage } = load({});
  S.achievements.set(12, true);
  S.shop.set('shop_5', true);
  S.orderTrend.set('ot_7', true);
  S.codes.set('dcthx4u', true);
  assert.deepEqual(JSON.parse(storage.getItem('achievement_obtained')), { 12: true });
  assert.deepEqual(JSON.parse(storage.getItem('shopChecked')), { shop_5: true });
  assert.deepEqual(JSON.parse(storage.getItem('orderTrendOwned')), { ot_7: true });
  assert.deepEqual(JSON.parse(storage.getItem('receivedCodes')), { dcthx4u: true });
  assert.equal(S.codes.get('dcthx4u'), true);
  S.codes.set('dcthx4u', false);
  assert.equal(S.codes.get('dcthx4u'), false);
});

test('今日やること・週の買い物は、チェックしたサイクルの間だけ有効', () => {
  const { S, storage } = load({});
  S.dailyChecks.set('花の交配', '2026-12-10', true);
  assert.deepEqual(JSON.parse(storage.getItem('dailyUpdateChecks')), { '花の交配': '2026-12-10' });
  assert.equal(S.dailyChecks.isChecked('花の交配', '2026-12-10'), true);
  assert.equal(S.dailyChecks.isChecked('花の交配', '2026-12-11'), false);
  S.weeklyShopChecks.set('massimo_0', '2026-W50', true);
  assert.deepEqual(JSON.parse(storage.getItem('weeklyShopChecks')), { massimo_0: '2026-W50' });
});

test('ペットとエサの記録は pet.html と同じキー', () => {
  const { S, storage } = load({ pets: JSON.stringify([{ id: 1700000000000, name: 'ポチ', type: 'dog' }]) });
  assert.equal(S.pets.list()[0].name, 'ポチ');
  S.pets.setFood(1700000000000, 'dog', 'dogfood_3', { like: true, given: true });
  assert.deepEqual(JSON.parse(storage.getItem('pet_1700000000000_dog_food_dogfood_3')), { like: true, dislike: false, given: true });
  assert.deepEqual(plain(S.pets.getFood(1700000000000, 'dog', 'dogfood_3')), { like: true, dislike: false, given: true });
});

test('園芸の通知タイマーと虫タイマーは今のキーと形のまま', () => {
  const { S, storage } = load({});
  S.gardenTimers.set('稲', 'weed', { end: 5, start: 1, total: 4, mode: 'weed' });
  assert.deepEqual(JSON.parse(storage.getItem('gardenNotifTimers')), { '稲_weed': { end: 5, start: 1, total: 4, mode: 'weed' } });
  S.gardenTimers.remove('稲', 'weed');
  assert.deepEqual(JSON.parse(storage.getItem('gardenNotifTimers')), {});
  S.bugTimer.save(3, [{ id: 1, endAt: 2000 }, { id: 2, endAt: 500, n: 2 }]);
  assert.equal(storage.getItem('hatopiBugTimerCount'), '3');
  assert.deepEqual(plain(S.bugTimer.load(1000)), { count: 3, active: [{ id: 1, endAt: 2000 }] });
});

test('表示の設定：darkMode は "true"/"false"、無ければ端末に合わせる', () => {
  const { S, storage } = load({});
  assert.equal(S.prefs.theme(), null);
  S.prefs.setTheme('dark');
  assert.equal(storage.getItem('darkMode'), 'true');
  S.prefs.setTheme(null);
  assert.equal(storage.getItem('darkMode'), null);
  assert.equal(S.prefs.server(), 'asia');
  S.prefs.setUi('homeProgKind', 'auth');
  assert.equal(storage.getItem('hatopiUi_homeProgKind'), '"auth"');
  assert.equal(S.prefs.ui('homeProgKind', 'comp'), 'auth');
});

test('バックアップは、はとぴ図鑑のキーだけ（ぷちぷら図鑑のキーと端末トークンは入れない）', () => {
  const { S } = load({
    checkedData: '{"fish_1":true}',
    food_auth: '{"田園サラダ":true}',
    pet_1_dog_food_x: '{"like":true}',
    hatopiArt_savedDesigns: '[]',
    hatopiUi_navSlots: '["home"]',
    fcmToken: 'secret-device-token',
    'petitpla-records': '{"a":1}',
    'petitpla-ga-off': '1',
    searchKeyword: 'abc'
  });
  const b = S.exportBackup(0);
  assert.equal(b.app, 'hatopilist');
  assert.deepEqual(Object.keys(b.data).sort(), ['checkedData', 'food_auth', 'hatopiArt_savedDesigns', 'hatopiUi_navSlots', 'pet_1_dog_food_x']);
});

test('バックアップの読み込みは、はとぴ図鑑のキーだけ上書きし、ほかは消さない', () => {
  const { S, storage } = load({ checkedData: '{"fish_9":true}', 'petitpla-records': 'keep', receivedCodes: '{"old":true}' });
  const r = S.importBackup({ app: 'hatopilist', version: 2, data: { checkedData: '{"fish_1":true}', 'petitpla-records': 'evil', fcmToken: 'x' } });
  assert.equal(r.ok, true);
  assert.equal(r.written, 1);
  assert.equal(storage.getItem('checkedData'), '{"fish_1":true}');
  assert.equal(storage.getItem('petitpla-records'), 'keep');
  assert.equal(storage.getItem('fcmToken'), null);
  assert.equal(storage.getItem('receivedCodes'), '{"old":true}');
});

test('ペットページの古いバックアップ形式も読める', () => {
  const { S, storage } = load({});
  const r = S.importBackup({ version: 1, pets: [{ id: 1, name: 'タマ', type: 'cat' }], data: { pet_1_cat_food_c1: { like: false, dislike: true, given: false }, checkedData: { evil: true } } });
  assert.equal(r.ok, true);
  assert.equal(r.legacyPet, true);
  assert.deepEqual(JSON.parse(storage.getItem('pets')), [{ id: 1, name: 'タマ', type: 'cat' }]);
  assert.deepEqual(JSON.parse(storage.getItem('pet_1_cat_food_c1')), { like: false, dislike: true, given: false });
  assert.equal(storage.getItem('checkedData'), null);
});

test('今のページが使っている保存名と、窓口の保存名が一致している', () => {
  const { S } = load({});
  const pages = ['js/main.js', 'pet.html', 'codes.html', 'achievements.html', 'garden.html', 'js/shop.js', 'js/order-trend.js', 'js/bug-timer.js', 'js/update-popup.js'].map(oldPage).join('\n');
  for (const name of ['checkedData', 'authData', 'food_checked', 'food_auth', 'garden_checked', 'garden_auth', 'achievement_obtained', 'shopChecked', 'orderTrendOwned', 'receivedCodes', 'dailyUpdateChecks', 'weeklyShopChecks', 'pets', 'gardenNotifTimers', 'hatopiBugTimerCount', 'hatopiBugTimerActive', 'darkMode', 'gameServer', 'gardenNotifEngaged', 'fcmToken', 'lastSeenUpdateId']) {
    assert.ok(Object.values(S.KEYS).includes(name), `窓口に ${name} がある`);
    assert.ok(pages.includes(`"${name}"`), `今のページに ${name} がある`);
  }
  assert.ok(oldPage('pet.html').includes('return `pet_${petId}_${type}_food_${foodId}`;'), 'ペットのエサのキーの形が同じ');
});

// 今までのホームの「バックアップ・端末移行」（js/data-sync.js）で書き出したファイルを、
// 新しい画面の読み込みでも、今のページの読み込みと同じ中身で書きもどせることを、本物のコードで確かめる
test('今までのホームのバックアップ（data-sync.js の形）も、今のページと同じ中身で読める', () => {
  const saved = {
    checkedData: '{"fish_1":true,"bug_3":true}', authData: '{"fish_1":true}', food_checked: '{"001":true}',
    garden_auth: '{"c_01":true}', pets: '[{"id":1,"name":"ポチ","type":"dog"}]', pet_1_dog_food_x: '{"like":true}',
    darkMode: 'true', gameServer: 'asia', lang: 'en', gardenNotifEngaged: '1', lastSeenUpdateId: '42',
    hatopiArt_savedDesigns: '[{"n":"a"}]', hatopiBugTimerCount: '3', food_material_inventory: '{"小麦":5}',
    fcmToken: 'device-token', 'petitpla-records': '{"a":1}', searchKeyword: 'abc'
  };
  // 1) 今のページのコードで書き出す
  let blobText = null;
  const ctxOld = (storage) => vm.createContext({
    localStorage: new Proxy(storage, { ownKeys: () => [...storage.map.keys()], getOwnPropertyDescriptor: (t, k) => storage.map.has(k) ? { enumerable: true, configurable: true, value: storage.map.get(k) } : Reflect.getOwnPropertyDescriptor(t, k) }),
    Blob: function (parts) { blobText = parts.join(''); }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    document: { createElement: () => ({ click() {} }), getElementById: () => ({ style: {} }) },
    alert() {}, location: { reload() {} }, T: (k, d) => d, console, JSON, Object, Date
  });
  const src0 = makeStorage(saved);
  const c0 = ctxOld(src0); vm.runInContext(src('js/data-sync.js'), c0); vm.runInContext('exportAllData()', c0);
  const file = JSON.parse(blobText);
  assert.equal(file.version, 1);
  // 2) 今のページのコードで、空の端末に読みこむ
  const oldDst = makeStorage({});
  const c1 = ctxOld(oldDst); vm.runInContext(src('js/data-sync.js'), c1);
  c1.__file = file; vm.runInContext('_pendingImportBackup = __file; applyPendingImport();', c1);
  // 3) 新しい画面の窓口で、空の端末に読みこむ
  const { S, storage } = load({});
  assert.equal(S.backupFormat(file), 'site');
  const r = S.importBackup(file);
  assert.equal(r.ok, true);
  // はとぴ図鑑の記録は、今のページで読みこんだときと一字一句同じ
  for (const k of oldDst.map.keys()) {
    if (S.isBackupKey(k)) assert.equal(storage.getItem(k), oldDst.getItem(k), k);
    else assert.equal(storage.getItem(k), null, `${k} は書かない`);
  }
  // 元の端末の記録とも同じ（端末ごとの fcmToken と、ほかのサイトのキー・古い画面の表示の設定は除く）
  for (const k of Object.keys(saved)) if (S.isBackupKey(k)) assert.equal(storage.getItem(k), saved[k], k);
  assert.equal(storage.getItem('fcmToken'), null);
  assert.equal(storage.getItem('petitpla-records'), null);
  // 新しい画面の形・ペットページの形は、今までどおり見分ける
  assert.equal(S.backupFormat(S.exportBackup(0)), 'hatopilist');
  assert.equal(S.backupFormat({ version: 1, pets: [], data: {} }), 'pet');
  assert.equal(S.backupFormat({ version: 3, data: {} }), null);
  assert.equal(S.backupFormat({ data: [] }), null);
});

test('記録のリセット：選んだ種類・カテゴリの記録だけを消し、ほかは残す', () => {
  const { S, storage } = load({
    checkedData: '{"fish_1":true,"fish_2":true,"bug_1":true,"ヨーロピアンパーチ":true}',
    authData: '{"fish_1":true,"bug_1":true}',
    food_checked: '{"food_1":true}',
    achievement_obtained: '{"1":true,"2":true}', shopChecked: '{"a":true}', receivedCodes: '{"X":true}',
    pets: '[{"id":1,"name":"ポチ","type":"dog"}]',
    pet_1_dog_food_007: '{"like":true}', pet_1_dog_3: '{"like":true}', pet_1_dog_migrated_v2: '1',
    'petitpla-records': 'keep', darkMode: 'true'
  });
  const fish = [{ id: 'fish_1', name: 'ヨーロピアンパーチ' }, { id: 'fish_2', name: '魚2' }];
  // 魚の★だけ消す（虫・認証・料理は残る。古い名前のキーも消える）
  assert.equal(S.resetRecords('fish', fish, { comp: true, auth: false }), 2);
  assert.deepEqual(JSON.parse(storage.getItem('checkedData')), { bug_1: true });
  assert.deepEqual(JSON.parse(storage.getItem('authData')), { fish_1: true, bug_1: true });
  assert.equal(storage.getItem('food_checked'), '{"food_1":true}');
  // 魚の認証も消す
  assert.equal(S.resetRecords('fish', fish, { comp: false, auth: true }), 1);
  assert.deepEqual(JSON.parse(storage.getItem('authData')), { bug_1: true });
  // 実績などは空にする
  assert.equal(S.resetMap('achievement_obtained'), 2);
  assert.equal(storage.getItem('achievement_obtained'), '{}');
  assert.equal(storage.getItem('shopChecked'), '{"a":true}');
  // ペットのエサの記録だけ消す（一覧・移した印・ほかのサイトのキーは残す）
  assert.equal(S.pets.resetFoods(), 2);
  assert.equal(storage.getItem('pet_1_dog_food_007'), null);
  assert.equal(storage.getItem('pet_1_dog_3'), null);
  assert.equal(storage.getItem('pet_1_dog_migrated_v2'), '1');
  assert.equal(storage.getItem('pets'), '[{"id":1,"name":"ポチ","type":"dog"}]');
  assert.equal(storage.getItem('petitpla-records'), 'keep');
  assert.equal(storage.getItem('darkMode'), 'true');
});
