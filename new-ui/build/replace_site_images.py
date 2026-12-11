"""今の本サイトの画像を、新しい切り抜き（new-ui/cutouts）に置きかえる。

  ・元が PNG の画像 → 同じ名前・同じ大きさで上書きする（参照しているページは直さなくてよい）
  ・元が JPG の画像（素材・作物と花の種）→ JPG は背景を透明にできないので、同じ名前の .png を足し、
    js/data-foods.js・js/data-crops.js・js/data-flowers.js の参照だけ .jpg → .png にする（元の JPG は残す）
  ・一覧のカードで使う小さい画像（images/thumb/○○/xxx.jpg）も、新しい切り抜きから作りなおす
    （今と同じ 240px・背景 #f6f6f6 の JPG）
  ・ペットのエサの画像（images/petfoods/xxx.PNG）は、図鑑に同じ名前の品目があれば、その切り抜きにする
    （新UIのペットのページと同じ。図鑑に無いもの（エサ袋など）はそのまま）

使いかた: python3 new-ui/build/replace_site_images.py
"""
import io, json, os, re, subprocess
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CUT = os.path.join(ROOT, "new-ui", "cutouts", "images")
THUMB_BG = (246, 246, 246)

def write_if_changed(path, data):
    if os.path.exists(path) and open(path, "rb").read() == data: return False
    open(path, "wb").write(data); return True

def png_bytes(im):
    b = io.BytesIO(); im.save(b, "PNG", optimize=True); return b.getvalue()

def thumb_bytes(im):
    im = im.convert("RGBA")
    bg = Image.new("RGBA", im.size, THUMB_BG + (255,))
    t = Image.alpha_composite(bg, im).convert("RGB").resize((240, 240), Image.LANCZOS)
    b = io.BytesIO(); t.save(b, "JPEG", quality=80, optimize=True, progressive=True); return b.getvalue()

def find_original(rel):  # rel: "fish/001"
    d = os.path.join(ROOT, "images", os.path.dirname(rel))
    c = [f for f in os.listdir(d) if os.path.splitext(f)[0] == os.path.basename(rel) and os.path.isfile(os.path.join(d, f))]
    return os.path.join(d, c[0]) if len(c) == 1 else None

stats = {"png_overwritten": 0, "png_added_for_jpg": 0, "thumbs": 0, "petfoods": 0}
jpg_to_png = {}   # "./images/materials/x.jpg" → "./images/materials/x.png"
cut_by_rel = {}
for dirpath, _, files in os.walk(CUT):
    for f in sorted(files):
        if not f.endswith(".webp"): continue
        rel = os.path.relpath(os.path.join(dirpath, f), CUT)[:-5]
        cut_by_rel[rel] = os.path.join(dirpath, f)
for rel, src in sorted(cut_by_rel.items()):
    orig = find_original(rel)
    if not orig: print("元の画像が無い", rel); continue
    o = Image.open(orig); size = o.size
    im = Image.open(src).convert("RGBA")
    if im.size != size: im = im.resize(size, Image.LANCZOS)
    ext = os.path.splitext(orig)[1]
    if ext.lower() == ".png":
        if write_if_changed(orig, png_bytes(im)): stats["png_overwritten"] += 1
    else:
        newp = os.path.splitext(orig)[0] + ".png"
        if write_if_changed(newp, png_bytes(im)): stats["png_added_for_jpg"] += 1
        jpg_to_png["./images/" + rel + ext] = "./images/" + rel + ".png"
    th = os.path.join(ROOT, "images", "thumb", rel + ".jpg")
    if os.path.exists(th):
        if write_if_changed(th, thumb_bytes(Image.open(src))): stats["thumbs"] += 1

# データの参照を .jpg → .png に
for name in ["data-foods.js", "data-crops.js", "data-flowers.js"]:
    p = os.path.join(ROOT, "js", name); s = open(p, encoding="utf-8").read(); n = 0
    for a, b in jpg_to_png.items():
        k = s.count('"' + a + '"')
        if k: s = s.replace('"' + a + '"', '"' + b + '"'); n += k
    open(p, "w", encoding="utf-8").write(s)
    print(name, "参照を直した数", n)

# ペットのエサ：図鑑に同じ名前の品目があれば、その切り抜き（新UIと同じ対応。表記ゆれは PET_NAME_ALIAS）
PET_NAME_ALIAS = {"シーフードリゾート": "シーフードリゾット", "タフ・ガーナード": "タブ・ガーナード", "イチゴジャム": "いちごジャム"}
js = subprocess.run(["node", "-e", r"""
const fs=require('fs'),vm=require('vm'),c=vm.createContext({});
for(const f of ['fish','bugs','birds','sand','snow','shell','kabotya','foods','crops','flowers','dogs','cats'])
  vm.runInContext(fs.readFileSync('js/data-'+f+'.js','utf8').replace(/^(const|let) /mg,'var '),c);
const by={};for(const k of ['fishData','bugData','birdData','sandData','snowData','shellData','kabotyaData','foodsData','cropData','flowerData'])
  for(const it of c[k]){ const img=(it.img||it.image||'').replace(/^\.\//,''); if(img && !(it.name in by)) by[it.name]=img; }
const pets=[...c.dogFoods,...c.catFoods].map(x=>({img:x.img.replace(/^\.\//,''),name:x.name.jp}));
console.log(JSON.stringify({by,pets}));"""], cwd=ROOT, capture_output=True, text=True, check=True).stdout
d = json.loads(js)
done = set()
for p in d["pets"]:
    if p["img"] in done: continue
    linked = d["by"].get(PET_NAME_ALIAS.get(p["name"], p["name"]))
    if not linked: continue
    rel = re.sub(r"^images/", "", os.path.splitext(linked)[0])
    if rel not in cut_by_rel: continue
    dst = os.path.join(ROOT, p["img"])
    if not os.path.exists(dst): continue
    size = Image.open(dst).size
    im = Image.open(cut_by_rel[rel]).convert("RGBA")
    if im.size != size: im = im.resize(size, Image.LANCZOS)
    if write_if_changed(dst, png_bytes(im)): stats["petfoods"] += 1
    th = os.path.join(ROOT, "images", "thumb", os.path.splitext(p["img"][len("images/"):])[0] + ".jpg")
    if os.path.exists(th) and write_if_changed(th, thumb_bytes(Image.open(cut_by_rel[rel]))): stats["thumbs"] += 1
    done.add(p["img"])
json.dump(jpg_to_png, open(os.path.join(ROOT, "new-ui", "build", "jpg-to-png.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
print(stats, "ペットのエサで切り抜きにしたもの", len(done))
