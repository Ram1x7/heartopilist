import json, io, base64, os, sys
from PIL import Image
ROOT = "/home/user/heartopilist"
B = os.path.dirname(os.path.abspath(__file__))
data = json.load(open(os.path.join(B, "catalog.json"), encoding="utf-8"))
images = {}
def norm(p):
    if not p: return None
    p = p.lstrip("./")
    return p
def add_img(p, size, quality=75):
    p = norm(p)
    if not p or p in images: return p
    # 切り抜きをやり直した画像（cutout/new）があればそちらを使う
    recut = os.path.join(os.path.dirname(B), "cutout", "final", p)
    full = recut if os.path.exists(recut) else os.path.join(ROOT, p)
    if not os.path.exists(full):
        print("MISSING", p, file=sys.stderr); return None
    im = Image.open(full)
    im = im.convert("RGBA")
    im.thumbnail((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=4)
    images[p] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    return p
out = {}
for cat, items in data.items():
    arr = []
    for x in items:
        o = dict(x)
        imgkey = o.pop("img", None) or o.pop("image", None)
        o["img"] = add_img(imgkey, 160)
        if "seedImg" in o: o["seedImg"] = add_img(o["seedImg"], 96)
        if "materials_image" in o:
            o["materials_image"] = [add_img(m.get("image"), 64) if m.get("image") else None for m in o["materials_image"]]
        for k in ["bookIndex"]:
            pass
        arr.append(o)
    arr.sort(key=lambda o: (o.get("bookIndex") if o.get("bookIndex") is not None else 99999))
    out[cat] = arr
js = "var CATALOG_DATA = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "var IMG = " + json.dumps(images, separators=(",", ":")) + ";\n"
js = "window.HATOPI_ASSET=window.HATOPI_ASSET||{};HATOPI_ASSET.catalog=" + json.dumps({"data": out, "img": images}, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(os.path.join(B, "assets", "catalog.js"), "w", encoding="utf-8").write(js)
print({k: len(v) for k, v in out.items()}, "images", len(images), "bytes", len(js))
