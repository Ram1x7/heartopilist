"""本サイトと同じ形のテスト用ページを作る（新UIの試作 + js/data-*.js + new-ui/js/hatopi-data.js）。
使いかた: python3 new-ui/tests/make-real-test-pages.py <試作のhtml> <作るフォルダ>
作るフォルダには、本サイトのファイル（js・images・locales など）へのリンクを置き、
index.html・foods.html などを新UIのページにする。"""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
proto, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
PAGES = ["index", "foods", "garden", "pet", "achievements", "codes", "events", "faq", "map", "shop", "order-trend", "videos", "updates", "legal"]
for name in os.listdir(ROOT):
    if name.startswith(".") or name in [p + ".html" for p in PAGES]: continue
    dst = os.path.join(out, name)
    if not os.path.lexists(dst): os.symlink(os.path.join(ROOT, name), dst)
files = sorted(f for f in os.listdir(os.path.join(ROOT, "js")) if re.match(r"data-.*\.js$", f) and f != "data-sync.js")
files.sort(key=lambda f: 1 if re.search(r"apk|reviewed", f) else 0)  # 追加データは本体のあと
head = ('<meta name="hatopi-urls" content="real">\n' + "".join('<script src="js/%s"></script>\n' % f for f in files)
        + '<script src="new-ui/js/hatopi-data.js"></script>\n<script src="new-ui/js/hatopi-cutouts.js"></script>\n')
src = open(proto, encoding="utf-8").read()
src = src.replace('<script src="assets/catalog.js"></script>\n', "")  # 試作の写したデータは読みこまない
# ページに埋めこんだ画像（data:image/...）を、images/new-ui/ のファイルの場所に置きかえる
import hashlib, json
manifest = json.load(open(os.path.join(ROOT, "new-ui", "build", "inline-images.json")))
def to_file(m):
    path = manifest.get(hashlib.sha1(m.group(0).encode()).hexdigest())
    if not path: raise SystemExit("埋めこみの画像が表にありません。export_images.py をやりなおしてください")
    return path
src = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]+", to_file, src)
for p in PAGES:
    open(os.path.join(out, p + ".html"), "w", encoding="utf-8").write(head + src)
print("pages", len(PAGES), "data files", len(files))
