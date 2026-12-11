import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
rels = [p for st, p in lines if st in ("M", "A")]
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
T, C, R = 150, 6, 7
os.makedirs("grids", exist_ok=True)
stats = []
for rel in rels:
    a = np.asarray(Image.open("new/" + rel).convert("RGBA"))[..., 3]
    lab, n = ndi.label(a > 20)
    sizes = sorted(ndi.sum(a > 20, lab, range(1, n + 1)), reverse=True) if n else []
    extra = sum(sizes[1:])
    stats.append((rel, n, int(extra)))
flag = [s for s in stats if s[2] > 150]
print("multi-blob", len(flag)); [print(s) for s in flag]
N = C * R
for gi in range(0, len(rels), N):
    sheet = Image.new("RGB", (C * T, R * (T + 16)), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for j, rel in enumerate(rels[gi:gi + N]):
        r, c = divmod(j, C)
        bg = Image.new("RGBA", (T, T), (40, 70, 90, 255))
        bg.alpha_composite(Image.open("new/" + rel).convert("RGBA").resize((T, T), Image.LANCZOS))
        sheet.paste(bg.convert("RGB"), (c * T, r * (T + 16)))
        d.text((c * T + 2, r * (T + 16) + T + 1), rel.replace("images/", ""), fill=(0, 0, 0), font=font)
    sheet.save("grids/g%02d.png" % (gi // N))
print(len(rels), "sheets", (len(rels) + N - 1) // N)
