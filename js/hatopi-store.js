// js/hatopi-store.js
// はとぴ図鑑の「端末に保存している記録」を読み書きする共通の窓口。
//
// 新しい画面（新UI）は、記録をこのファイルの関数を通して読み書きする。
// 保存先の名前（localStorage のキー）と中身の形は、今の各ページとまったく同じにしてあるので、
// 新しい画面に切りかえても、これまでの ★5・認証・ペット・コードなどの記録はそのまま引き継がれる。
//
// 大事な決まり
// ・今あるキーの名前と形は変えない（今のページと新しい画面が同じ記録を見るため）
// ・新しい画面だけで使う設定は "hatopiUi_" で始まるキーに入れる（今のキーとぶつからないように）
// ・バックアップは、はとぴ図鑑のキーだけを対象にする
//   （ram1x7.github.io は ぷちぷら図鑑（"petitpla-" で始まるキー）と保存場所を共有しているため）
// ・壊れた記録（JSON として読めないもの）があっても止まらず、空として扱う。記録は勝手に消さない
(function (root) {
  "use strict";

  var ls = function () { return root.localStorage; };

  // ── 基本の読み書き ──
  function readRaw(key) {
    try { return ls().getItem(key); } catch (e) { return null; }
  }
  function writeRaw(key, value) {
    try { ls().setItem(key, value); return true; } catch (e) { return false; }
  }
  function removeRaw(key) {
    try { ls().removeItem(key); return true; } catch (e) { return false; }
  }
  function readJSON(key, fallback) {
    var raw = readRaw(key);
    if (raw == null) return fallback;
    try {
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) { return writeRaw(key, JSON.stringify(value)); }
  // オブジェクト形式（{ キー: 値 }）の記録の1項目だけを書きかえる
  function setInMap(storageKey, itemKey, value) {
    var map = readJSON(storageKey, {});
    if (typeof map !== "object" || Array.isArray(map)) map = {};
    if (value === undefined || value === null || value === false) delete map[itemKey];
    else map[itemKey] = value;
    return writeJSON(storageKey, map);
  }

  // ── 今のページが使っているキー（名前と形はそのまま） ──
  var KEYS = {
    // 図鑑（魚・虫・野鳥・砂像・雪像・貝殻・かぼちゃ）：{ [図鑑のid]: true }
    creatureComp: "checkedData",
    creatureAuth: "authData",
    // 料理：{ [料理名]: true }
    foodComp: "food_checked",
    foodAuth: "food_auth",
    // 園芸（作物・花）：{ [名前]: true }
    gardenComp: "garden_checked",
    gardenAuth: "garden_auth",
    // 実績：{ [実績のid]: true }
    achievements: "achievement_obtained",
    // 商店：{ [アイテムのid]: true }
    shopChecked: "shopChecked",
    // オーダートレンド：{ [アイテムのid]: true }
    orderTrendOwned: "orderTrendOwned",
    // パズルのプレイ済み：{ [入手先:アイテムID]: true }
    puzzlePlayed: "hatopiPuzzlePlayed",
    // 図鑑の所持メモは、商店側の購入チェックから独立して覚える。
    puzzleOwned: "hatopiPuzzleOwned",
    // ギフトコード：{ [コード]: true }
    receivedCodes: "receivedCodes",
    // 今日やること（毎日更新系）：{ [項目名]: "更新サイクルの日付（YYYY-MM-DD）" }
    dailyUpdateChecks: "dailyUpdateChecks",
    // 週ごとの買い物チェック：{ [ショップid_番号]: "週のサイクルキー" }
    weeklyShopChecks: "weeklyShopChecks",
    // ペット：[{ id, name, type: "dog" | "cat" }]
    pets: "pets",
    // 園芸の収穫通知：{ [作物名_モード]: { end, start, total, mode } }
    gardenNotifTimers: "gardenNotifTimers",
    gardenNotifEngaged: "gardenNotifEngaged",   // 通知の許可の案内を出したことがあるか "1"
    fcmToken: "fcmToken",                       // 通知用の端末トークン（バックアップには入れない）
    // アップデートのお知らせ：最後に見たお知らせの id（js/update-popup.js と同じ）
    lastSeenUpdateId: "lastSeenUpdateId",
    // 虫のリポップタイマー：捕獲数（数字の文字列）と、動いているタイマー [{ id, endAt }]
    bugTimerCount: "hatopiBugTimerCount",
    bugTimerActive: "hatopiBugTimerActive",
    // 表示の設定
    darkMode: "darkMode",        // "true" / "false"（無い＝端末の設定に合わせる）
    gameServer: "gameServer",    // "asia" など
    lang: "lang",                // "ja" / "en" / "zh-CN" / "zh-TW" / "ko" / "th"
    weatherMode: "weatherMode",
    manualWeather: "manualWeatherOverrides"
  };

  // 新しい画面だけで使う設定（今のページには無いもの）
  var UI_PREFIX = "hatopiUi_";
  var UI_KEYS = {
    helpSeen: UI_PREFIX + "helpSeen",            // 「このページのみかた」を見たページ { [ページ]: true }
    homeProgKind: UI_PREFIX + "homeProgKind",    // ホームの記録の進み具合のタブ "comp" | "auth"
    navSlots: UI_PREFIX + "navSlots",            // 下のナビの並び
    bugTimerOpen: UI_PREFIX + "bugTimerOpen",    // 虫タイマーを大きく開いているか "1" | "0"
    gaOff: UI_PREFIX + "gaOff",                  // アクセス解析を止めているか "1"
    a2hs: UI_PREFIX + "a2hs",                    // 「ホーム画面に追加」の案内で「わかった」をおしたか true
    a2hsLater: UI_PREFIX + "a2hsLater"           // 「ホーム画面に追加」の案内で「あとで」をおした時刻（7日たったらまた出す）
  };

  // ── 図鑑の記録（★5＝comp、認証マスター＝auth） ──
  // カテゴリごとに保存先が違うので、ここでそろえる。どれも今のページと同じく id（fish_1・food_1・crop_1 など）をキーにする。
  // （料理・園芸も、今の foods.html・garden.html が名前キーから id キーへ移している）
  var CREATURE_CATS = ["fish", "bug", "bird", "sand", "snow", "shell", "kabotya"];
  function recordPlace(catKey) {
    if (catKey === "food") return { comp: KEYS.foodComp, auth: KEYS.foodAuth, by: "id" };
    if (catKey === "crop" || catKey === "flower") return { comp: KEYS.gardenComp, auth: KEYS.gardenAuth, by: "id" };
    if (CREATURE_CATS.indexOf(catKey) !== -1) return { comp: KEYS.creatureComp, auth: KEYS.creatureAuth, by: "id" };
    return null;
  }
  function itemKey(place, item) { return place.by === "name" ? item.name : item.id; }
  function getRecord(catKey, item) {
    var place = recordPlace(catKey);
    if (!place || !item) return { comp: false, auth: false };
    var k = itemKey(place, item);
    var comp = readJSON(place.comp, {}), auth = readJSON(place.auth, {});
    // 昔の名前キーの記録が残っていても読めるようにする（今のページの移行処理と同じ考え方）
    var c = comp[k], a = auth[k];
    if (place.by === "id" && item.name) {
      if (c === undefined) c = comp[item.name];
      if (a === undefined) a = auth[item.name];
    }
    return { comp: !!c, auth: !!a };
  }
  function setRecord(catKey, item, patch) {
    var place = recordPlace(catKey);
    if (!place || !item) return false;
    var k = itemKey(place, item);
    if (patch && "comp" in patch) setInMap(place.comp, k, patch.comp ? true : null);
    if (patch && "auth" in patch) setInMap(place.auth, k, patch.auth ? true : null);
    return true;
  }
  // ── 記録のリセット（まちがえて付けた記録を消して、つけなおしたいとき用。消すのは選んだものだけで、もとにはもどせない） ──
  // 図鑑：catKey の items の ★（comp）・認証（auth）を消す。id のキーも、古い名前のキーも消す（残すと、あとで id へ移されてもどってしまうため）。
  // which = { comp: true/false, auth: true/false }。消した記録の数（付いていたものの数）を返す
  function resetRecords(catKey, items, which) {
    var place = recordPlace(catKey);
    if (!place || !which) return 0;
    var n = 0;
    [["comp", place.comp], ["auth", place.auth]].forEach(function (p) {
      if (!which[p[0]]) return;
      var map = readJSON(p[1], {});
      if (typeof map !== "object" || Array.isArray(map)) return;
      var changed = false;
      (items || []).forEach(function (it) {
        if (!it) return;
        var had = false;
        [it.id, it.name].forEach(function (k) {
          if (k == null || map[k] === undefined) return;
          if (map[k]) had = true;
          delete map[k]; changed = true;
        });
        if (had) n++;
      });
      if (changed) writeJSON(p[1], map);
    });
    return n;
  }
  // { [キー]: true } の形の記録（実績・商店・オーダー・ギフトコード・パズル）を空にする。付いていたものの数を返す
  function resetMap(storageKey) {
    var map = readJSON(storageKey, null);
    if (!map || typeof map !== "object" || Array.isArray(map)) return 0;
    var n = Object.keys(map).filter(function (k) { return map[k]; }).length;
    writeJSON(storageKey, {});
    return n;
  }
  // 名前キーの記録を id キーへ移す（id の記録がまだ無いものだけ。今のページの移行処理と同じ）
  function migrateNameKeys(compKey, authKey, items) {
    var comp = readJSON(compKey, {}), auth = readJSON(authKey, {});
    var cChanged = false, aChanged = false;
    (items || []).forEach(function (c) {
      if (!c || !c.id || !c.name) return;
      if (comp[c.id] === undefined && comp[c.name] !== undefined) { comp[c.id] = comp[c.name]; delete comp[c.name]; cChanged = true; }
      if (auth[c.id] === undefined && auth[c.name] !== undefined) { auth[c.id] = auth[c.name]; delete auth[c.name]; aChanged = true; }
    });
    if (cChanged) writeJSON(compKey, comp);
    if (aChanged) writeJSON(authKey, auth);
    return cChanged || aChanged;
  }
  // index.html の migrateCheckedAuthDataToIds と同じ
  function migrateCreatureNameKeys(creatures) { return migrateNameKeys(KEYS.creatureComp, KEYS.creatureAuth, creatures); }
  // foods.html の migrateFoodDataToIds と同じ
  function migrateFoodNameKeys(foods) { return migrateNameKeys(KEYS.foodComp, KEYS.foodAuth, foods); }
  // garden.html の migrateGardenAuthData → migrateGardenDataToIds と同じ順に行う
  function migrateGardenKeys(crops, flowers) {
    var items = [].concat(crops || [], flowers || []);
    var changed = false;
    // 以前は園芸の認証も図鑑と同じ authData に入れていた。garden_auth がまだ無ければ、園芸の名前の分だけを移す
    if (readRaw(KEYS.gardenAuth) === null) {
      var shared = readJSON(KEYS.creatureAuth, {}), names = {}, gardenAuth = {}, touched = false;
      items.forEach(function (it) { if (it && it.name) names[it.name] = true; });
      Object.keys(shared).forEach(function (name) {
        if (names[name]) { gardenAuth[name] = shared[name]; delete shared[name]; touched = true; }
      });
      writeJSON(KEYS.gardenAuth, gardenAuth);
      if (touched) writeJSON(KEYS.creatureAuth, shared);
      changed = true;
    }
    return migrateNameKeys(KEYS.gardenComp, KEYS.gardenAuth, items) || changed;
  }

  // ── オン/オフだけの記録（実績・商店・オーダートレンド・ギフトコード） ──
  function flag(storageKey) {
    return {
      get: function (id) { return !!readJSON(storageKey, {})[id]; },
      set: function (id, on) { return setInMap(storageKey, id, on ? true : null); },
      all: function () { return readJSON(storageKey, {}); }
    };
  }
  var achievements = flag(KEYS.achievements);
  var shop = flag(KEYS.shopChecked);
  var orderTrend = flag(KEYS.orderTrendOwned);
  var puzzlePlayed = flag(KEYS.puzzlePlayed);
  var puzzleOwned = {
    get: function (id, fallback) {
      var record = readJSON(KEYS.puzzleOwned, {})[id];
      return record && typeof record.owned === "boolean" ? record.owned : !!fallback;
    },
    set: function (id, on) { return setInMap(KEYS.puzzleOwned, id, { owned: !!on }); }
  };
  var codes = flag(KEYS.receivedCodes);

  // ── 今日やること・週ごとの買い物：チェックした「サイクル」を覚え、サイクルが変わったら未チェックに戻る ──
  function cycleFlag(storageKey) {
    return {
      isChecked: function (name, cycleKey) { return readJSON(storageKey, {})[name] === cycleKey; },
      set: function (name, cycleKey, on) { return setInMap(storageKey, name, on ? cycleKey : null); }
    };
  }
  var dailyChecks = cycleFlag(KEYS.dailyUpdateChecks);
  var weeklyShopChecks = cycleFlag(KEYS.weeklyShopChecks);

  // ── ペット ──
  // エサの記録は1つずつ別のキー：pet_{ペットid}_{dog|cat}_food_{エサのid} = { like, dislike, given }
  function petFoodKey(petId, type, foodId) { return "pet_" + petId + "_" + type + "_food_" + foodId; }
  var pets = {
    list: function () { var v = readJSON(KEYS.pets, []); return Array.isArray(v) ? v : []; },
    save: function (list) { return writeJSON(KEYS.pets, list || []); },
    getFood: function (petId, type, foodId) {
      var v = readJSON(petFoodKey(petId, type, foodId), null);
      return {
        like: !!(v && v.like),
        dislike: !!(v && v.dislike),
        given: !!(v && v.given)
      };
    },
    setFood: function (petId, type, foodId, state) {
      return writeJSON(petFoodKey(petId, type, foodId), {
        like: !!(state && state.like),
        dislike: !!(state && state.dislike),
        given: !!(state && state.given)
      });
    },
    clearFood: function (petId, type, foodId) { return removeRaw(petFoodKey(petId, type, foodId)); },
    // すべてのペットの、エサの記録（好き・嫌い・あげた）を消す。ペットの一覧（名前）は残す。
    // 昔の形のキー（pet_{id}_{種類}_{並び順}）も消す（残すと、あとで今の形へ移されてもどってしまうため）。消した数を返す
    resetFoods: function () {
      var n = 0;
      storageKeys().forEach(function (key) {
        if (/^pet_\d+_(dog|cat)_food_/.test(key) || /^pet_\d+_(dog|cat)_\d+$/.test(key)) { if (removeRaw(key)) n++; }
      });
      return n;
    },
    foodKey: petFoodKey,
    migratedKey: function (petId, type) { return "pet_" + petId + "_" + type + "_migrated_v2"; },
    // pet.html の migrateLegacyFoodKeys と同じ：昔の「pet_{id}_{種類}_{エサの並び順}」を「pet_{id}_{種類}_food_{エサのid}」へ移す。
    // ペットごとに一度だけ（pet_{id}_{種類}_migrated_v2）。foodsFor(pet) は今と同じ並びのエサの一覧（dogFoods／catFoods）
    migrateLegacyFoodKeys: function (foodsFor) {
      var changed = false;
      pets.list().forEach(function (pet) {
        var flagKey = pets.migratedKey(pet.id, pet.type);
        if (readRaw(flagKey) === "1") return;
        var foods = foodsFor(pet) || [];
        var prefix = "pet_" + pet.id + "_" + pet.type + "_";
        storageKeys().forEach(function (key) {
          if (key.indexOf(prefix) !== 0) return;
          var rest = key.slice(prefix.length);
          if (!/^\d+$/.test(rest)) return;
          var food = foods[parseInt(rest, 10)];
          if (food) {
            var newKey = petFoodKey(pet.id, pet.type, food.id);
            if (readRaw(newKey) === null) writeRaw(newKey, readRaw(key));
          }
          // 移したあと（あるいは移し先が無いとき）は古いキーを消す（今のページと同じ）
          removeRaw(key);
          changed = true;
        });
        writeRaw(flagKey, "1");
        changed = true;
      });
      return changed;
    }
  };

  // ── 園芸の収穫通知（端末側の表示用。通知そのものはサーバーへ登録する） ──
  var gardenTimers = {
    all: function () { return readJSON(KEYS.gardenNotifTimers, {}); },
    get: function (name, mode) { return readJSON(KEYS.gardenNotifTimers, {})[name + "_" + mode] || null; },
    set: function (name, mode, timer) { return setInMap(KEYS.gardenNotifTimers, name + "_" + mode, timer || null); },
    remove: function (name, mode) { return setInMap(KEYS.gardenNotifTimers, name + "_" + mode, null); }
  };

  // ── 虫のリポップタイマー ──
  var bugTimer = {
    load: function (now) {
      var t = now == null ? Date.now() : now;
      var count = Number(readRaw(KEYS.bugTimerCount)) || 0;
      var active = readJSON(KEYS.bugTimerActive, []);
      if (!Array.isArray(active)) active = [];
      active = active.filter(function (x) { return x && typeof x.endAt === "number" && x.endAt > t; });
      return { count: count, active: active };
    },
    save: function (count, active) {
      writeRaw(KEYS.bugTimerCount, String(Math.max(0, Number(count) || 0)));
      return writeJSON(KEYS.bugTimerActive, Array.isArray(active) ? active : []);
    }
  };

  // ── 表示の設定 ──
  var prefs = {
    // "dark" | "light" | null（null＝端末の設定に合わせる）
    theme: function () {
      var v = readRaw(KEYS.darkMode);
      return v === "true" ? "dark" : v === "false" ? "light" : null;
    },
    setTheme: function (t) {
      if (t === "dark") return writeRaw(KEYS.darkMode, "true");
      if (t === "light") return writeRaw(KEYS.darkMode, "false");
      return removeRaw(KEYS.darkMode);
    },
    server: function () { return readRaw(KEYS.gameServer) || "asia"; },
    setServer: function (s) { return writeRaw(KEYS.gameServer, s); },
    lang: function () { return readRaw(KEYS.lang); },
    setLang: function (l) { return writeRaw(KEYS.lang, l); },
    ui: function (name, fallback) { var k = UI_KEYS[name]; if (!k) return fallback; var v = readJSON(k, undefined); return v === undefined ? fallback : v; },
    setUi: function (name, value) { var k = UI_KEYS[name]; if (!k) return false; return value === undefined ? removeRaw(k) : writeJSON(k, value); }
  };

  // ── バックアップ（書き出し・読み込み） ──
  // はとぴ図鑑のキーだけを対象にする。ぷちぷら図鑑（"petitpla-"）など、ほかのサイトのキーには触れない
  var BACKUP_EXACT = (function () {
    var list = [];
    Object.keys(KEYS).forEach(function (k) { if (k !== "fcmToken") list.push(KEYS[k]); });
    // 料理の認証計算ツール・素材の在庫
    list.push("food_auth_calc_state", "food_auth_calc_breakdown", "food_auth_calc_freeform", "food_material_inventory");
    return list;
  })();
  // 通知用の端末トークン（fcmToken）は端末ごとのものなので書き出さない
  var BACKUP_PREFIXES = ["pet_", "hatopi", UI_PREFIX];
  function isBackupKey(key) {
    if (!key || key === KEYS.fcmToken) return false;
    if (BACKUP_EXACT.indexOf(key) !== -1) return true;
    for (var i = 0; i < BACKUP_PREFIXES.length; i++) if (key.indexOf(BACKUP_PREFIXES[i]) === 0) return true;
    return false;
  }
  function storageKeys() {
    var out = [];
    try {
      var s = ls();
      for (var i = 0; i < s.length; i++) out.push(s.key(i));
    } catch (e) {}
    return out;
  }
  function exportBackup(now) {
    var data = {};
    storageKeys().forEach(function (k) { if (isBackupKey(k)) { var v = readRaw(k); if (v != null) data[k] = v; } });
    return { app: "hatopilist", version: 2, savedAt: new Date(now == null ? Date.now() : now).toISOString(), data: data };
  }
  // バックアップファイルの形を調べる
  //  "hatopilist"：新しい画面で書き出したもの { app: "hatopilist", version: 2, data: { [キー]: 文字列 } }
  //  "pet"：ペットページの古い形 { version, pets: [...], data: { [pet_〜]: 値 } }
  //  "site"：今までのホームの「バックアップ・端末移行」（js/data-sync.js）の形 { version: 1, exportedAt, data: { [キー]: JSON.parse した値 } }
  function backupFormat(obj) {
    if (!obj || typeof obj !== "object") return null;
    var hasData = obj.data && typeof obj.data === "object" && !Array.isArray(obj.data);
    if (obj.app === "hatopilist" && hasData) return "hatopilist";
    if (obj.version && Array.isArray(obj.pets) && hasData) return "pet";
    if (obj.version === 1 && hasData) return "site";
    return null;
  }
  // 読み込み：はとぴ図鑑のキーだけを書きこむ。ファイルに無いキーは消さない（上書きだけ）
  // ペットページの古い形と、今までのホームの「バックアップ・端末移行」の形にも対応する
  function importBackup(obj) {
    var format = backupFormat(obj);
    if (!format) return { ok: false, reason: "format", written: 0 };
    var written = 0, skipped = 0;
    if (format === "site") {
      // js/data-sync.js の applyPendingImport と同じ書き方（文字列はそのまま、それ以外は JSON にもどす）
      Object.keys(obj.data).forEach(function (k) {
        var v = obj.data[k];
        if (!isBackupKey(k) || v === undefined) { skipped++; return; }
        if (writeRaw(k, typeof v === "string" ? v : JSON.stringify(v))) written++;
      });
      return { ok: true, written: written, skipped: skipped, legacySite: true };
    }
    if (format === "hatopilist") {
      Object.keys(obj.data).forEach(function (k) {
        var v = obj.data[k];
        if (!isBackupKey(k) || typeof v !== "string") { skipped++; return; }
        if (writeRaw(k, v)) written++;
      });
      return { ok: true, written: written, skipped: skipped };
    }
    if (format === "pet") {
      if (writeJSON(KEYS.pets, obj.pets)) written++;
      Object.keys(obj.data).forEach(function (k) {
        if (k.indexOf("pet_") !== 0) { skipped++; return; }
        if (writeJSON(k, obj.data[k])) written++;
      });
      return { ok: true, written: written, skipped: skipped, legacyPet: true };
    }
    return { ok: false, reason: "format", written: 0 };
  }

  var api = {
    KEYS: KEYS,
    UI_KEYS: UI_KEYS,
    readJSON: readJSON,
    writeJSON: writeJSON,
    recordPlace: recordPlace,
    getRecord: getRecord,
    setRecord: setRecord,
    resetRecords: resetRecords,
    resetMap: resetMap,
    migrateCreatureNameKeys: migrateCreatureNameKeys,
    migrateFoodNameKeys: migrateFoodNameKeys,
    migrateGardenKeys: migrateGardenKeys,
    achievements: achievements,
    shop: shop,
    orderTrend: orderTrend,
    puzzlePlayed: puzzlePlayed,
    puzzleOwned: puzzleOwned,
    codes: codes,
    dailyChecks: dailyChecks,
    weeklyShopChecks: weeklyShopChecks,
    pets: pets,
    gardenTimers: gardenTimers,
    bugTimer: bugTimer,
    prefs: prefs,
    isBackupKey: isBackupKey,
    exportBackup: exportBackup,
    backupFormat: backupFormat,
    importBackup: importBackup
  };
  root.HatopiStore = api;
})(typeof window !== "undefined" ? window : this);
