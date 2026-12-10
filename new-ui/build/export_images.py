"""新UIの画像を、本サイトの images/ にファイルとして書き出す。

今のページの画像は変えない（新しいフォルダに足すだけ）。
  1. 新しい切り抜き（new-ui/cutouts/images/○○/xxx.webp）
       → images/cutout/○○/xxx.webp（320px の WebP。図鑑のタイル・詳細に十分な大きさ）
     ペットのエサで、図鑑に無いもの（エサ袋など）の切り抜き（試作の assets/pets.js の中の画像）
       → images/cutout/petfoods/xxx.webp
     new-ui/js/hatopi-cutouts.js に「元の画像の場所 → 切り抜きの場所」の表を書く
  2. 試作のページに埋めこんだアイコン（data:image/...：ジャンル・天気・通貨・NPCの顔・クエストなど）
       → images/new-ui/<種類>/<名前>.<拡張子>
     new-ui/build/inline-images.json に「埋めこみの中身の指紋（sha1）→ ファイルの場所」を書く
     本サイトのページを作るときは、この表でページの中の data:image/... をファイルの場所に置きかえる

使いかた: python3 new-ui/build/export_images.py <試作のhtml> <試作のassetsフォルダ>
"""
import base64, hashlib, io, json, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
proto_path, asset_dir = sys.argv[1], sys.argv[2]
CUT_SRC = os.path.join(ROOT, "new-ui", "cutouts", "images")
CUT_DST = os.path.join(ROOT, "images", "cutout")
UI_DST = os.path.join(ROOT, "images", "new-ui")
SIZE = 320

def save_webp(im, dst, size=SIZE, quality=80):
    im = im.convert("RGBA")
    im.thumbnail((size, size), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=quality, method=6)
    data = buf.getvalue()
    if not os.path.exists(dst) or open(dst, "rb").read() != data:
        open(dst, "wb").write(data)
    return len(data)

# ── 1. 切り抜き ──
table = {}   # 元の画像の場所の「拡張子なし」 → 切り抜きの場所
total = 0
for dirpath, _, files in os.walk(CUT_SRC):
    for f in sorted(files):
        if not f.endswith(".webp"): continue
        rel = os.path.relpath(os.path.join(dirpath, f), CUT_SRC)          # fish/001.webp
        dst = os.path.join(CUT_DST, rel)
        total += save_webp(Image.open(os.path.join(dirpath, f)), dst)
        table["images/" + rel[:-5]] = "images/cutout/" + rel
# ペットのエサで、図鑑に無いものの切り抜き（試作では assets/pets.js に埋めこんである）
pets_js = open(os.path.join(asset_dir, "pets.js"), encoding="utf-8").read()
pets = json.loads(pets_js[pets_js.index("={") + 1:pets_js.rindex("}") + 1])
for key, uri in (pets.get("img") or {}).items():                          # images/petfoods/001.PNG
    stem = re.sub(r"\.[^./]+$", "", key)
    if stem in table: continue   # 大きい切り抜き（new-ui/cutouts/images/petfoods）があれば、そちらを使う
    rel = stem[len("images/"):] + ".webp"
    im = Image.open(io.BytesIO(base64.b64decode(uri.split(",", 1)[1])))
    total += save_webp(im, os.path.join(CUT_DST, rel), size=im.size[0])
    table[stem] = "images/cutout/" + rel
js = ("/* 新UIで使う切り抜き画像の表（new-ui/build/export_images.py が作る。手で直さない）\n"
      "   データの画像の場所（拡張子なし） → images/cutout/ の切り抜き。表に無い画像は、元の画像をそのまま使う */\n"
      "window.HATOPI_CUTOUTS = " + json.dumps(table, ensure_ascii=False, sort_keys=True, indent=0) + ";\n")
os.makedirs(os.path.join(ROOT, "new-ui", "js"), exist_ok=True)
open(os.path.join(ROOT, "new-ui", "js", "hatopi-cutouts.js"), "w", encoding="utf-8").write(js)
print("cutouts", len(table), "bytes", total)

# ── 2. ページに埋めこんだアイコン ──
html = open(proto_path, encoding="utf-8").read()
EXT = {"webp": "webp", "png": "png", "jpeg": "jpg", "jpg": "jpg", "svg+xml": "svg", "gif": "gif"}
def slug(s):
    s = re.sub(r"[^A-Za-z0-9_-]+", "-", s).strip("-")
    return s[:40] or None
def context_name(i):
    """埋めこみの場所から、種類と名前を決める（var の名前と、そのキー／CSS のクラス名）"""
    ls = html.rfind("\n", 0, i) + 1
    line_head = html[ls:i]
    m = re.search(r"^\s*\.([A-Za-z][\w-]*)\s*\{", line_head)
    if m: return "css", slug(m.group(1))
    v = html.rfind("\nvar ", 0, i)
    var = re.match(r"\nvar ([A-Z_]+)", html[v:v + 60])
    group = slug(var.group(1).lower().replace("_", "-")) if var else "misc"
    k = re.findall(r'"([^"]{1,60})"\s*:\s*"?$', html[max(ls, i - 200):i])
    if k: return group, slug(k[-1])
    k = re.findall(r'([A-Za-z_]\w*)\s*:\s*"?$', html[max(ls, i - 200):i])
    if k: return group, slug(k[-1])
    return group, None
manifest = {}
used_names = set()
count = size = 0
for m in re.finditer(r"data:image/([a-z+]+);base64,([A-Za-z0-9+/=]+)", html):
    mime, b64 = m.group(1), m.group(2)
    raw = base64.b64decode(b64)
    sha = hashlib.sha1(m.group(0).encode()).hexdigest()
    if sha in manifest: continue
    group, name = context_name(m.start())
    name = name or sha[:10]
    path = "images/new-ui/%s/%s.%s" % (group, name, EXT.get(mime, "bin"))
    if path in used_names: path = "images/new-ui/%s/%s-%s.%s" % (group, name, sha[:6], EXT.get(mime, "bin"))
    used_names.add(path)
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    if not os.path.exists(full) or open(full, "rb").read() != raw: open(full, "wb").write(raw)
    manifest[sha] = path
    count += 1; size += len(raw)
json.dump(manifest, open(os.path.join(ROOT, "new-ui", "build", "inline-images.json"), "w"), indent=1, sort_keys=True)
print("inline images", count, "bytes", size)
