"""新しい画面（新UI）の試作から、本サイトのページを組み立てる（移行8）。

使いかた: python3 new-ui/build/make_site.py
  もとにするもの: new-ui/prototype.html（試作。アーティファクトと同じもの）
  作るもの:
    new-ui/css/app.css   … 画面の見た目（試作の <style>）
    new-ui/js/app.js     … 画面の動き（試作の本体と、起動のしかけ）
    index.html・foods.html など 14 ページ
      … それぞれのページの今の <head> の情報（タイトル・説明・OGP・アイコン・構造化データ）はそのまま残し、
        中身を新しい画面にする
    service-worker.js の「新UI」のところ（アプリ化したときに先に入れておくファイル）

試作だけの部分はここで外す:
  ・<!--PROTO>--> 〜 <!--<PROTO--> と /*PROTO>*/ 〜 /*<PROTO*/ でかこんだところ
    （試作の帯・試作で写したデータ assets/catalog.js・試作の古い保存名の移しかえ・アーティファクトの保存のしくみ）
  ・ページに埋めこんだ画像（data:image/…）→ images/new-ui/ のファイル（new-ui/build/inline-images.json の表）
  ・本サイトでは js/data-*.js から作るデータ（HD）の、試作用の写し（var X = (HD && HD.x) || <写し>）
  ・ページの中に写していた記録の窓口 → js/hatopi-store.js を読む（中身が同じことを確かめてから）
同じことを何回やっても同じものができる（今のページの <head> から、残すものだけを拾うため）。"""
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROTO = os.path.join(ROOT, "new-ui", "prototype.html")
PAGES = ["index", "foods", "garden", "pet", "achievements", "codes", "events", "faq", "map", "shop",
         "order-trend", "videos", "updates", "legal"]
LANGS = ["en", "zh-CN", "zh-TW", "ko", "th"]


def read(p):
    return open(os.path.join(ROOT, p), encoding="utf-8").read()


def write(p, s):
    full = os.path.join(ROOT, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(s)


def ver(p):
    """ファイルの中身から作る短い印（中身が変わったときだけ ?v= が変わり、古いものが使われ続けない）"""
    return hashlib.sha1(open(os.path.join(ROOT, p), "rb").read()).hexdigest()[:8]


def fail(msg):
    raise SystemExit("止めました: " + msg)


src = open(PROTO, encoding="utf-8").read()

# ── 1. 試作だけの部分を外す ──
src = re.sub(r"<!--PROTO>-->[\s\S]*?<!--<PROTO-->\n?", "", src)
src = re.sub(r"/\*PROTO>\*/[\s\S]*?/\*<PROTO\*/\n?", "", src)
for bad in ["PROTO>", "<PROTO", "proto-flag", "protoUiDemo_", "src=\"assets/catalog.js", "window.claude"]:
    if bad in src:
        fail("試作だけの部分が残っています: " + bad)

# ── 2. 埋めこんだ画像を images/new-ui/ のファイルにする ──
manifest = json.load(open(os.path.join(ROOT, "new-ui", "build", "inline-images.json")))


def image_path(uri):
    path = manifest.get(hashlib.sha1(uri.encode()).hexdigest())
    if not path:
        fail("埋めこみの画像が表にありません。new-ui/build/export_images.py をやりなおしてください")
    if not os.path.exists(os.path.join(ROOT, path)):
        fail("画像のファイルがありません: " + path)
    return path


DATA_URI = r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]+"

# ── 3. 部分に分ける（見た目・画面のつくり・記録の窓口・本体・起動） ──
m = re.match(r"([\s\S]*?)<style>([\s\S]*?)</style>\n([\s\S]*?)<script>\n([\s\S]*?)</script>\n<script>\n([\s\S]*?)</script>\n<script>\n([\s\S]*?)</script>\s*$", src)
if not m:
    fail("試作の形が思っていたものと違います（<style> 1つと <script> 3つ）")
proto_head, css, markup, store_js, main_js, boot_js = m.groups()

# 記録の窓口：ページの中の写しが js/hatopi-store.js と同じことを確かめてから、ファイルを読むようにする
store_file = read("js/hatopi-store.js").rstrip("\n")
inline_store = store_js[store_js.find("// js/hatopi-store.js"):].rstrip("\n")
if inline_store != store_file:
    fail("試作の中の記録の窓口が js/hatopi-store.js と違います。同じにしてからやりなおしてください")

# 見た目：画像は CSS ファイルの場所（new-ui/css/）から見た場所にする
css = re.sub(DATA_URI, lambda mm: "../../" + image_path(mm.group(0)), css)
markup = re.sub(DATA_URI, lambda mm: image_path(mm.group(0)), markup)
main_js = re.sub(DATA_URI, lambda mm: image_path(mm.group(0)), main_js)
if "data:image" in css + markup + main_js + boot_js:
    fail("埋めこみの画像が残っています")


# iPhone の古い Safari（iOS 16.1 以前）は color-mix() を読めず、その行が無かったことになる（色や線が抜ける）。
# そこで color-mix を使う行の前に、混ぜる色のうち多い方の色だけで書いた行を足しておく
# （読める Safari・ほかのブラウザでは、あとの color-mix の行が使われるので見た目は変わらない）
def split_args(s):
    out, depth, cur = [], 0, ""
    for ch in s:
        if ch == "," and depth == 0:
            out.append(cur.strip())
            cur = ""
            continue
        depth += ch == "("
        depth -= ch == ")"
        cur += ch
    out.append(cur.strip())
    return out


def color_mix_fallback(value):
    while "color-mix(" in value:
        i = value.find("color-mix(")
        k, depth = i + len("color-mix("), 1
        while depth:
            depth += value[k] == "("
            depth -= value[k] == ")"
            k += 1
        args = split_args(value[i + len("color-mix("):k - 1])  # ["in srgb", "色A 18%", "色B"]
        a, b = args[1], args[2]
        pa = re.search(r"\s(\d+(?:\.\d+)?)%$", a)
        pb = re.search(r"\s(\d+(?:\.\d+)?)%$", b)
        wa = float(pa.group(1)) if pa else (100 - float(pb.group(1)) if pb else 50)
        a = a[:pa.start()] if pa else a
        b = b[:pb.start()] if pb else b
        value = value[:i] + (a if wa >= 50 else b) + value[k:]
    return value


css = re.sub(r"([{;]\s*)([a-z-]+)\s*:\s*([^;{}]*color-mix\([^;{}]*)",
             lambda mm: "%s%s:%s;%s:%s" % (mm.group(1), mm.group(2), color_mix_fallback(mm.group(3)), mm.group(2), mm.group(3)), css)


# 本サイトでは js/data-*.js から作るデータを使うので、試作用の写しを外す（データが無いときは空にする）
def end_of_literal(s, i):
    """s[i] の [ か { に対応する閉じかっこの次の位置（文字列の中のかっこは数えない）"""
    depth, q, k = 0, None, i
    while k < len(s):
        ch = s[k]
        if q:
            if ch == "\\":
                k += 2
                continue
            if ch == q:
                q = None
        elif ch in "\"'`":
            q = ch
        elif ch in "[{":
            depth += 1
        elif ch in "]}":
            depth -= 1
            if depth == 0:
                return k + 1
        k += 1
    fail("データの写しの終わりが見つかりません")


stripped = []
out, pos = [], 0
for mm in re.finditer(r"\nvar ([A-Z_]+) = \(HD && HD\.(\w+)\) \|\| (?=[\[{])", main_js):
    start = mm.end()
    end = end_of_literal(main_js, start)
    out.append(main_js[pos:start])
    out.append("[]" if main_js[start] == "[" else "{}")
    pos = end
    stripped.append((mm.group(1), end - start))
out.append(main_js[pos:])
main_js = "".join(out)
if len(stripped) < 10:
    fail("データの写しが思ったより少ないです: %d" % len(stripped))

# ── 4. 読みこむファイル（?v= は service-worker.js の一覧と同じにして、アプリ化したときにそのまま使えるようにする） ──
sw = read("service-worker.js")
sw_ver = dict(re.findall(r'"\./([^"?]+)\?v=([^"]+)"', sw))


def site_url(p):
    return "./" + p + ("?v=" + sw_ver[p] if p in sw_ver else "")


data_files = sorted(f for f in os.listdir(os.path.join(ROOT, "js")) if re.match(r"data-.*\.js$", f) and f != "data-sync.js")
data_files.sort(key=lambda f: 1 if re.search(r"apk|reviewed", f) else 0)  # 追加のデータは本体のあと

# 翻訳：今のページと同じ locales/<言語>.json と、新しい画面の文言 locales/new-ui-<言語>.json
loc_ver = sw_ver.get("locales/en.json")
nu_ver = hashlib.sha1("".join(read("locales/new-ui-%s.json" % l) for l in LANGS).encode()).hexdigest()[:8]
boot_old = ('Promise.all([get("locales/" + lang + ".json"), get("locales/new-ui-" + lang + ".json")])')
if boot_js.count(boot_old) != 1:
    fail("起動のしかけの翻訳の読みこみが見つかりません")
boot_js = boot_js.replace(boot_old, 'Promise.all([get("locales/" + lang + ".json%s"), get("locales/new-ui-" + lang + ".json?v=%s")])'
                          % ("?v=" + loc_ver if loc_ver else "", nu_ver))

# 読みやすい形（new-ui/build/out/、git には入れない）を作ってから、小さくしたものを本サイトのファイルにする（移行10）
import subprocess
BUILD = os.path.join(ROOT, "new-ui", "build")
if not os.path.isdir(os.path.join(BUILD, "node_modules", "terser")):
    fail("小さくする道具がありません。new-ui/build で npm install をしてから、やりなおしてください")
write("new-ui/build/out/app.css", css.strip("\n") + "\n")
write("new-ui/build/out/app.js", main_js.strip("\n") + "\n\n" + boot_js.strip("\n") + "\n")
HEAD_NOTE = "/*! はとぴ図鑑 新しい画面の%s（new-ui/build/make_site.py が new-ui/prototype.html から作る。直接は直さない） */\n"
for kind, name, label in (("css", "app.css", "見た目"), ("js", "app.js", "動き")):
    out = os.path.join(ROOT, "new-ui", kind, name)
    subprocess.run(["node", os.path.join(BUILD, "minify.js"), kind, os.path.join(BUILD, "out", name), out], check=True)
    body = open(out, encoding="utf-8").read()
    write("new-ui/%s/%s" % (kind, name), (HEAD_NOTE % label) + body)

# そのページを開いたときに読めばよいデータ（移行10）。名前は new-ui/js/hatopi-data.js の LAZY_NEEDS と同じ。
# ふだんは読まず、そのページ（PAGE_LAZY）では最初から読む。ほかのページからは、要るときに読む（window.HATOPI_LAZY）
LAZY = {
    "ordertrend": ["data-order-trend.js", "data-order-trend-apk.js", "data-order-trend-reviewed.js"],
    "shop": ["data-shop.js"],
    "achievements": ["data-achievements.js"],
    "pets": ["data-cats.js", "data-dogs.js"],
    "map": ["data-map-areas.js"],
}
PAGE_LAZY = {"order-trend": ["ordertrend"], "shop": ["shop"], "achievements": ["achievements"], "pet": ["pets"], "map": ["map"]}
needs = re.search(r"var LAZY_NEEDS = \{([\s\S]*?)\};", read("new-ui/js/hatopi-data.js"))
if not needs or sorted(re.findall(r"^\s*(\w+):", needs.group(1), re.M)) != sorted(LAZY):
    fail("LAZY の名前が new-ui/js/hatopi-data.js の LAZY_NEEDS とちがいます")
lazy_files = [f for fs in LAZY.values() for f in fs]
for f in lazy_files:
    if f not in data_files:
        fail("あとから読むデータのファイルがありません: " + f)
LAZY_JSON = json.dumps({k: [site_url("js/" + f) for f in v] for k, v in LAZY.items()}, ensure_ascii=False, separators=(",", ":"))


def page_data_files(page):
    own = [f for k in PAGE_LAZY.get(page, []) for f in LAZY[k]]
    return [f for f in data_files if f not in lazy_files or f in own]   # 並び（本体 → 追加のデータ）はそのまま


core_scripts = [
    "./js/hatopi-store.js?v=" + ver("js/hatopi-store.js"),
    "./new-ui/js/hatopi-data.js?v=" + ver("new-ui/js/hatopi-data.js"),
    "./new-ui/js/hatopi-cutouts.js?v=" + ver("new-ui/js/hatopi-cutouts.js"),
    "./new-ui/js/app.js?v=" + ver("new-ui/js/app.js"),
]
css_url = "./new-ui/css/app.css?v=" + ver("new-ui/css/app.css")
# ダークモードの人が開いたとき、本体（ページの最後で読む）が動くまで明るい画面が一瞬出ないように、
# 保存されているテーマ（darkMode：今のサイトと同じ保存名）を <head> の中で先に当てておく（applyTheme と同じ決め方）
THEME_EARLY = ('<script>try{var d=localStorage.getItem("darkMode");'
               'if(d==="true")document.documentElement.setAttribute("data-theme","dark");'
               'else if(d==="false")document.documentElement.setAttribute("data-theme","light");}catch(e){}</script>')
# ヘッダーのマーク（ブランドの絵）も、本体が動く前から出しておく
brand = re.search(r'var BRAND_ICON = "([^"]+)";', main_js)
if not brand or brand.group(1).startswith("data:"):
    fail("ヘッダーのマークの画像が見つかりません")
if markup.count('<img id="brandBadgeImg" alt="" src="">') != 1:
    fail("ヘッダーのマークの場所が見つかりません")
markup = markup.replace('<img id="brandBadgeImg" alt="" src="">', '<img id="brandBadgeImg" alt="" src="%s">' % brand.group(1))
fonts = re.search(r'<link href="https://fonts\.googleapis\.com[^>]*>', proto_head)
if not fonts:
    fail("フォントの読みこみが見つかりません")


# ── 5. それぞれのページの今の <head> から、残すものを拾う ──
def kept_head(page):
    s = read(page + ".html")
    head = s[s.find("<head>") + 6:s.find("</head>")]
    head = re.sub(r"<style[\s\S]*?</style>", "", head)
    keep = []
    for t in re.finditer(r'<script type="application/ld\+json">[\s\S]*?</script>|<!--[\s\S]*?-->|<(meta|link|title)\b[^>]*>(?:[^<]*</title>)?', head):
        tag = t.group(0)
        if tag.startswith("<!--"):
            if re.search(r"OGP|X\(Twitter\)|構造化", tag):
                keep.append(tag)
            continue
        if tag.startswith("<script"):
            keep.append(tag)
            continue
        if tag.startswith("<title"):
            keep.append(tag)
            continue
        if tag.startswith("<meta"):
            if re.search(r'charset=|name="viewport"|name="hatopi-urls"', tag):
                continue
            keep.append(tag)
            continue
        rel = re.search(r'rel="([^"]+)"', tag)
        if rel and rel.group(1) in ("icon", "apple-touch-icon", "manifest", "canonical"):
            keep.append(tag)
    if not any(k.startswith("<title") for k in keep):
        fail(page + ".html にタイトルがありません")
    return keep


def build_page(page):
    keep = kept_head(page)
    lines = ['<!DOCTYPE html>', '<html lang="ja">', '<head>', '<meta charset="UTF-8">',
             # 画面の端（iPhone のノッチなど）まで使う。拡大しない設定は今のページと同じ
             '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">']
    lines += keep
    lines += ['', '<!-- 新しい画面（new-ui/build/make_site.py が作る。直すときは new-ui/prototype.html を直して作りなおす） -->',
              '<meta name="hatopi-urls" content="real">',
              THEME_EARLY,
              fonts.group(0),
              '<link rel="stylesheet" href="%s">' % css_url,
              '</head>', '<body>', markup.strip("\n"), '']
    lines += ['<script src="%s"></script>' % site_url("js/" + f) for f in page_data_files(page)]
    lines += ['<script>window.HATOPI_LAZY=%s;</script>' % LAZY_JSON]
    lines += ['<script src="%s"></script>' % u for u in core_scripts]
    lines += ['</body>', '</html>', '']
    return "\n".join(lines)


for p in PAGES:
    write(p + ".html", build_page(p))

# ── 6. service-worker.js：新しい画面のファイルを、アプリ化したときに先に入れておく一覧に足す ──
BEGIN, END = "  // >>> 新UI（new-ui/build/make_site.py が書く）", "  // <<< 新UI"
entries = ['"%s",' % u for u in [css_url] + core_scripts + ["./locales/new-ui-%s.json?v=%s" % (l, nu_ver) for l in LANGS]]
# 新しい画面が読むデータで、まだ一覧に無いもの
# （この一覧の中のものは数えない。数えると、2回目に流したときに一覧から消えてしまう）
listed = set(re.findall(r'"\./([^"?]+)', re.sub(re.escape(BEGIN) + r"[\s\S]*?" + re.escape(END), "", sw)))
entries += ['"./js/%s",' % f for f in data_files if "js/" + f not in listed]
block = BEGIN + "\n" + "\n".join("  " + e for e in entries) + "\n" + END
if BEGIN in sw:
    sw = re.sub(re.escape(BEGIN) + r"[\s\S]*?" + re.escape(END), lambda _: block, sw)
else:
    anchor = '  "./manifest.json",\n'
    if sw.count(anchor) != 1:
        fail("service-worker.js の一覧の終わりが見つかりません")
    sw = sw.replace(anchor, anchor + block + "\n")
write("service-worker.js", sw)

print("pages", len(PAGES), "| data files", len(data_files), "(あとから読む %d)" % len(lazy_files), "| removed data copies", len(stripped),
      "(%d KB)" % (sum(n for _, n in stripped) // 1024))
print("app.css %d KB, app.js %d KB" % (os.path.getsize(os.path.join(ROOT, "new-ui/css/app.css")) // 1024,
                                       os.path.getsize(os.path.join(ROOT, "new-ui/js/app.js")) // 1024))
