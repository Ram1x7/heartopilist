import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const src = p => fs.readFileSync(new URL(p, root), 'utf8');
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

test('料理は food_checked / food_auth、園芸は garden_checked / garden_auth に名前キーで保存する', () => {
  const { S, storage } = load({});
  S.setRecord('food', { id: 'food_1', name: '田園サラダ' }, { comp: true, auth: true });
  assert.deepEqual(JSON.parse(storage.getItem('food_checked')), { '田園サラダ': true });
  assert.deepEqual(JSON.parse(storage.getItem('food_auth')), { '田園サラダ': true });
  S.setRecord('crop', { id: 'crop_1', name: '稲' }, { comp: true });
  S.setRecord('flower', { id: 'flower_1', name: 'バラ' }, { auth: true });
  assert.deepEqual(JSON.parse(storage.getItem('garden_checked')), { '稲': true });
  assert.deepEqual(JSON.parse(storage.getItem('garden_auth')), { 'バラ': true });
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
  const pages = ['js/main.js', 'pet.html', 'codes.html', 'achievements.html', 'garden.html', 'js/shop.js', 'js/order-trend.js', 'js/bug-timer.js', 'js/update-popup.js'].map(src).join('\n');
  for (const name of ['checkedData', 'authData', 'food_checked', 'food_auth', 'garden_checked', 'garden_auth', 'achievement_obtained', 'shopChecked', 'orderTrendOwned', 'receivedCodes', 'dailyUpdateChecks', 'weeklyShopChecks', 'pets', 'gardenNotifTimers', 'hatopiBugTimerCount', 'hatopiBugTimerActive', 'darkMode', 'gameServer', 'gardenNotifEngaged', 'fcmToken', 'lastSeenUpdateId']) {
    assert.ok(Object.values(S.KEYS).includes(name), `窓口に ${name} がある`);
    assert.ok(pages.includes(`"${name}"`), `今のページに ${name} がある`);
  }
  assert.ok(src('pet.html').includes('return `pet_${petId}_${type}_food_${foodId}`;'), 'ペットのエサのキーの形が同じ');
});
