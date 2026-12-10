import json, io, base64, os, sys
from PIL import Image
ROOT = "/home/user/heartopilist"
B = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(B, "assets"); os.makedirs(OUT, exist_ok=True)
d = json.load(open(os.path.join(B, "pages.json"), encoding="utf-8"))
def enc(p, size, quality=72):
    p = (p or "").lstrip("./")
    full = os.path.join(ROOT, p)
    if not p or not os.path.exists(full):
        print("MISSING", p, file=sys.stderr); return None, None
    im = Image.open(full).convert("RGBA")
    im.thumbnail((size, size), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=quality, method=4)
    return p, "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
def write(name, data, imgs):
    js = "window.HATOPI_ASSET=window.HATOPI_ASSET||{};HATOPI_ASSET[" + json.dumps(name) + "]=" + json.dumps({"data": data, "img": imgs}, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(OUT, name + ".js"), "w", encoding="utf-8").write(js)
    print(name, len(js), "imgs", len(imgs), flush=True)
def collect(paths, size, q=72):
    imgs = {}
    for p in paths:
        k, v = enc(p, size, q)
        if k and k not in imgs: imgs[k] = v
    return imgs
def norm(p): return (p or "").lstrip("./") or None
which = sys.argv[1:] or ["pets","achievements","events","shop","ordertrend","currency"]
if "pets" in which:
    # ペットのエサの画像は、図鑑で使っている切り抜き（魚・料理など）と同じものを使う。
    # 名前で図鑑の品目と対応させ、図鑑に無いもの（エサ袋・キノコ・リンゴ・イチゴジャム）は
    # cutout/newpm に切り抜いたものを使う。ペットのデータ側の表記ゆれは PET_NAME_ALIAS で直す
    PET_NAME_ALIAS = {"シーフードリゾート": "シーフードリゾット", "タフ・ガーナード": "タブ・ガーナード", "イチゴジャム": "いちごジャム"}
    cs = open(os.path.join(B, "assets", "catalog.js"), encoding="utf-8").read()
    cat = json.loads(cs[cs.index("={") + 1:cs.rindex("}") + 1])["data"]
    by_name = {}
    for k, v in cat.items():
        for it in v:
            if it.get("img"): by_name.setdefault(it["name"], it["img"])
    paths = set(); linked = 0
    for x in d["cats"] + d["dogs"]:
        ci = by_name.get(PET_NAME_ALIAS.get(x["name"], x["name"]))
        if ci:
            x["img"] = ci; linked += 1
        else:
            x["img"] = norm(x["img"]); paths.add(x["img"])
    imgs = {}
    for pth in sorted(paths):
        recut = os.path.join(os.path.dirname(B), "cutout", "newpm", pth)
        src = recut if os.path.exists(recut) else os.path.join(ROOT, pth)
        if not os.path.exists(recut): print("NOT RECUT", pth, file=sys.stderr)
        im = Image.open(src).convert("RGBA"); im.thumbnail((112, 112), Image.LANCZOS)
        buf = io.BytesIO(); im.save(buf, "WEBP", quality=72, method=4)
        imgs[pth] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    print("pets linked to catalog:", linked, "own images:", len(imgs))
    write("pets", {"cats": d["cats"], "dogs": d["dogs"]}, imgs)
if "achievements" in which:
    paths = set()
    for x in d["achievements"]:
        for k in ("img", "imgLocked"):
            if x.get(k): paths.add(x[k]); x[k] = norm(x[k])
    write("achievements", d["achievements"], collect(paths, 112))
if "events" in which:
    paths = set()
    for x in d["events"]:
        if x.get("img"): paths.add(x["img"]); x["img"] = norm(x["img"])
    write("events", d["events"], collect(paths, 520, 68))
if "shop" in which:
    paths = set()
    for x in d["shop"]:
        if x.get("img"): paths.add(x["img"]); x["img"] = norm(x["img"])
    write("shop", {"items": d["shop"], "seasons": d["shopSeasons"]}, collect(paths, 128))
if "ordertrend" in which:
    paths = set()
    for x in d["ot"]:
        if x.get("img"): paths.add(x["img"]); x["img"] = norm(x["img"])
    for k, s in d["otSeasons"].items():
        if s.get("packImg"): paths.add(s["packImg"]); s["packImg"] = norm(s["packImg"])
    write("ordertrend", {"items": d["ot"], "seasons": d["otSeasons"]}, collect(paths, 128))
if "currency" in which:
    names = ["coin","negaiboshi","fescoin","trendcoin","heart_ishi","kaifuku","yuuyafes_coin","orderticket","master"]
    imgs = {}
    for n in names:
        k, v = enc("images/currency/%s.png" % n, 48, 85)
        if k: imgs[n] = v
    json.dump(imgs, open(os.path.join(B, "currency.json"), "w"))
    print("currency", len(imgs))
