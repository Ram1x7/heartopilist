"""本サイトの天気アイコン設定（js/icons.js・js/weather-master.js）を試作に取り込む。
画像はwebpに変換して埋め込み、天気名→アイコン・見え方の大きさの補正値も本サイトから自動で取り出す。"""
import re, io, base64, json
from PIL import Image
R = "/home/user/heartopilist/"
P = "hatopi-base-ui-prototype.html"
icons = open(R + "js/icons.js", encoding="utf-8").read()
blk = icons[icons.index("const ICON_IMAGE_SRC"):icons.index("};", icons.index("const ICON_IMAGE_SRC"))]
src = dict(re.findall(r'(weather\w+): "([^"]+)"', blk))
wm = open(R + "js/weather-master.js", encoding="utf-8").read()
mblk = wm[wm.index("const WEATHER_MASTER"):wm.index("};", wm.index("const WEATHER_MASTER"))]
name2key = {n: k for n, k in re.findall(r'"([^"]+)":\s*\{[^}]*gameIcon:\s*"(\w+)"', mblk)}
base = float(re.search(r"const WEATHER_ICON_BASE_FIT = ([\d.]+);", wm).group(1))
fblk = wm[wm.index("const WEATHER_ICON_FIT"):wm.index("};", wm.index("const WEATHER_ICON_FIT"))]
fit = {k: float(v) for k, v in re.findall(r"(weather\w+): ([\d.]+)", fblk)}
scale = float(re.search(r"const WEATHER_ICON_IMG_SCALE = ([\d.]+);", wm).group(1))
def enc(path):
    im = Image.open(R + path).convert("RGBA"); im.thumbnail((112, 112), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=88, method=4)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
css = ["/* 天気アイコン（本サイト js/icons.js と同じ画像。背景サイズで絵柄の見え方の大きさを雨アイコン基準にそろえる＝本サイトの WEATHER_ICON_FIT と同じ） */"]
datauri = {}
for k, p in src.items():
    if p not in datauri: datauri[p] = enc(p)
    pct = min(1.0, base / fit.get(k, base)) * 100
    css.append('.wi-%s{ background-image:url("%s"); background-size:%.1f%%; }' % (k, datauri[p], pct))
s = open(P, encoding="utf-8").read()
# 旧アイコンのCSS（蛍石・オークは残す）を削除
lines = s.split("\n"); out = []; inserted = False
for l in lines:
    m = re.match(r"^\.wi-([a-z]+)\{", l)
    if m and m.group(1) not in ("hotaruishi", "oku"):
        if not inserted: out.extend(css); inserted = True
        continue
    if re.match(r"^\.wi-weather\w+\{", l): continue  # 再実行時の重複防止
    if l.startswith("/* 天気アイコン（本サイト js/icons.js と同じ画像"):
        continue
    out.append(l)
if not inserted:
    i = next(i for i, l in enumerate(out) if l.startswith(".wi{"))
    out[i+1:i+1] = css
s = "\n".join(out)
# 天気名→アイコンの対応（本サイトの WEATHER_MASTER の gameIcon と同じ）
a = s.index("var WEATHER_ICON_CLASS = {"); b = s.index("};", a) + 2
s = s[:a] + "var WEATHER_ICON_CLASS = " + json.dumps(name2key, ensure_ascii=False) + ";\nvar WEATHER_ICON_IMG_SCALE = %s;" % scale + s[b:]
open(P, "w", encoding="utf-8").write(s)
print(len(name2key), "names;", len(src), "icon keys;", "base", base, "scale", scale)
