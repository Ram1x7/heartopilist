# 新しい画面（新UI）への移行メモ

新UIの試作を、本サイトへ少しずつ移すためのメモです。
各段階はPRに分け、確認してからマージします。

## 進め方

1. **保存データの引き継ぎ**
2. **言語の切り替え（6言語）**
3. サーバーの選択
4. ページのURL（今のURLから新しい画面へ）
5. サーバーにつながる機能（園芸の通知・アクセス解析のオフ・アプリ化・お知らせ）
6. データの出どころ（`js/data-*.js` を直接読む）
7. 画像（新しい切り抜き・アイコンを `images/` へ）
8. 試作だけの部分を外す
9. iPhone（Safari）での確認
10. 読みこみの重さ

## 1. 保存データの引き継ぎ

新UIは、記録の読み書きを `js/hatopi-store.js`（`window.HatopiStore`）を通して行います。
保存名と中身の形は今のページと同じなので、新しい画面に切りかえても記録はそのまま使えます。

| 記録 | 保存名（localStorage） | 形 |
|---|---|---|
| 図鑑（魚・虫・野鳥・砂像・雪像・貝殻・かぼちゃ）の★5 | `checkedData` | `{ [図鑑のid]: true }`（昔の名前キーも読める） |
| 同じく認証マスター | `authData` | 同上 |
| 料理の★5／認証 | `food_checked` / `food_auth` | `{ [料理名]: true }` |
| 園芸（作物・花）の★5／認証 | `garden_checked` / `garden_auth` | `{ [名前]: true }` |
| 実績 | `achievement_obtained` | `{ [実績のid]: true }` |
| 商店 | `shopChecked` | `{ [アイテムのid]: true }` |
| オーダートレンド | `orderTrendOwned` | `{ [アイテムのid]: true }` |
| ギフトコード | `receivedCodes` | `{ [コード]: true }` |
| 今日やること | `dailyUpdateChecks` | `{ [項目名]: "更新サイクルの日付" }` |
| 週の買い物 | `weeklyShopChecks` | `{ [ショップid_番号]: "週のサイクル" }` |
| ペット | `pets` | `[{ id, name, type }]` |
| ペットのエサ | `pet_{ペットid}_{dog/cat}_food_{エサのid}` | `{ like, dislike, given }` |
| 園芸の通知 | `gardenNotifTimers` | `{ [名前_モード]: { end, start, total, mode } }` |
| 虫のリポップタイマー | `hatopiBugTimerCount` / `hatopiBugTimerActive` | 数字 / `[{ id, endAt, n? }]`（`n` は新UIのダブルバブル用。今のページは無視する） |
| 表示（ダーク） | `darkMode` | `"true"` / `"false"`（無い＝端末に合わせる） |
| サーバー | `gameServer` | `"asia"` など |
| 言語 | `lang` | `"ja"` など |

新UIだけで使う設定は `hatopiUi_` で始まる名前に入れます（`hatopiUi_helpSeen`、`hatopiUi_navSlots`、`hatopiUi_homeProgKind`、`hatopiUi_bugTimerOpen`、`hatopiUi_gaOff`）。

### バックアップ

- 書き出し（`HatopiStore.exportBackup()`）は、はとぴ図鑑の保存名だけを入れます。
  `ram1x7.github.io` は ぷちぷら図鑑（`petitpla-` で始まる保存名）と保存場所を共有しているため、ほかのサイトの記録は入れません。
  通知用の端末トークン（`fcmToken`）も端末ごとのものなので入れません。
- 読み込み（`HatopiStore.importBackup()`）は、ファイルにある記録で上書きするだけで、ファイルに無い記録は消しません。
  ペットページの古いバックアップ形式（`{ version, pets, data }`）も読めます。

### テスト

```
node --test tests/hatopi-store.test.mjs
```

今のページのファイルに、同じ保存名が使われていることもテストで確かめています（保存名が変わったら気づけるように）。

## 2. 言語の切り替え（6言語）

言語の決め方は今の `js/i18n.js` と同じです（保存名 `lang` → 無ければ端末の言語 → 日本語）。
ヘッダーの言語メニューで変えると `lang` に保存して、ページを読みなおします。

- **画面の文言**：新UIで増えた文言は `nu_` で始まるキーにしました。
  6言語の訳は `new-ui/i18n/new-strings/<言語>.json` にあります（日本語は画面に書いてある文言そのもの）。
  本サイトへ移すときに `locales/<言語>.json` へ足します。
  天気など、今の `locales` にあるキー（`weather_*` など）はそのまま使います。
- **データの名前**（生き物・料理・場所など）：今の `js/data-*.js` の `○○I18n` を使います。
  今のサイトでも訳が空のもの（商店・オーダートレンド・実績・アプデ履歴・イベント名・今日やること・一部の場所など）は、今と同じく日本語のまま出ます。
- **日本語のままのもの**：プライバシーポリシー・利用規約（今のサイトと同じ）、運営者名「らみ」、通貨の名前（アイコンに置きかえる目印に使うため）。

### 作りかた（`new-ui/i18n/`）

1. `transform.py` … 試作の日本語の文言を `T("nu_…", "日本語")` に置きかえる
2. `sync.py` … 使っているキーを `strings.json` にまとめる
3. `tr/b*.py` … 訳（キー → 英語・簡体字・繁体字・韓国語・タイ語）
4. `build_data_i18n.mjs` … `js/data-*.js` からデータの訳を集める（`data/`）
5. `build_assets.py` … 言語ごとの翻訳ファイルと `new-strings/` を作る
6. `todo.py` … まだ訳していない文言を出す

### 確かめたこと

- 日本語：翻訳を入れる前の試作と、全21ページで文字がまったく同じ
- 英語：全ページで、並ぶ項目の数が日本語と同じ（文言の差しかえで動きが変わっていない）
- 6言語すべてで全ページを開いてエラーなし
