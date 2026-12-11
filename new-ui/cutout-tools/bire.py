# 難しい画像用：BiRefNetの柔らかいマスクをそのまま透明度に使い、縁の背景色をmattingで除去
import sys, os, numpy as np
from PIL import Image
from rembg import new_session, remove
from pymatting import estimate_foreground_ml
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import frame
S = new_session("birefnet-general")
out = sys.argv[1]
for rel in sys.argv[2:]:
    rgb = np.asarray(Image.open("orig/" + rel).convert("RGB"))
    m = np.asarray(remove(Image.fromarray(rgb), session=S, only_mask=True)).astype(np.float64) / 255
    m[m < 0.04] = 0
    lab, n = ndi.label(m > 0.1)
    if n > 1:
        areas = ndi.sum(np.ones_like(m), lab, range(1, n+1)); big = areas.max()
        for i, ar in enumerate(areas, 1):
            if ar < 0.01 * big: m[lab == i] = 0
    F = estimate_foreground_ml(rgb / 255.0, m)
    os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
    frame(F, m).save(os.path.join(out, rel))
    print(rel, flush=True)
