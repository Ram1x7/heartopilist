# new-ui（新しい画面の作業用フォルダ）

新しい画面の元（試作）と、本サイトのページを作るためのものです。

- `prototype.html` … 新UIの試作（1ファイル）。試作ページ（claude.ai の Artifact）と同じもの
- `cutouts/` … 図鑑・料理・素材・種などの新しい切り抜き画像（640px・WebP）。元の画像と同じフォルダ構成・同じ名前（拡張子だけ .webp）
- `build/make_site.py` … 試作から本サイトのページ（index.html など14ページ）と `css/app.css`・`js/app.js` を作る（移行8）。新しい画面を直すときは `prototype.html` を直して、これを動かしなおす
- `css/`・`js/` … 本サイトの新しい画面が読むファイル（`app.css`・`app.js` は make_site.py が作る）
- `build/` … 試作のデータ（assets/*.js）を作るためのスクリプトなど
- `cutout-tools/` … 切り抜きに使ったスクリプト
- `i18n/` … 画面の文言を翻訳用のキーに置きかえるスクリプト・訳・言語ごとの新しい文言（`new-strings/`）

移行の順番と保存データの対応表は `docs/new-ui-migration.md` を見てください。
