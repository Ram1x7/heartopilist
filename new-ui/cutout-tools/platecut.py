# 使いかた: STEP=3.0 python3 platecut.py <出力フォルダ> <元画像...>（背景つきの元画像から、皿を残して切り抜く）
"""皿などの消えた部分を戻す切り抜き（第7案：影の色の決まりを使う）
床の影は、どの画像も同じ青みの灰色（約 200,206,218）が背景色にとけこむ形で描かれている。
  背景の目印：外枠からたどった背景色の範囲 ＋ はっきりした影（背景色→影の色の線の上にあって、十分暗い）
  被写体の目印：cut.py で残した部分 ＋ 背景色→影の色の線から外れた色 ＋ 背景より明るいところ
この2つの目印から、縁の強さ（色の変わりかた）の上で領域を広げ、ぶつかったところを境目にする（watershed）。
皿は縁がはっきりしているので被写体側に、影のぼんやりしたふちは背景側に入る。"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.segmentation import watershed
from skimage.filters import sobel
sys.path.insert(0, '/home/user/heartopilist/new-ui/cutout-tools')
from cut import cut, frame
from pymatting import estimate_foreground_ml
SH = np.array([200., 206., 218.])
STEP = float(os.environ.get('STEP', '3.0'))
MINAREA = int(os.environ.get('MINAREA', '600'))
def fixcut(src, tol=2.0):
    rgb, F, alpha, info = cut(src)
    a = rgb.astype(np.float32); B = np.array(info.get('B', [247, 246, 246]), np.float32)
    nearbg = np.abs(a - B).max(2) <= tol
    lab, n = ndi.label(nearbg)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    truebg = np.isin(lab, list(border))
    d = SH - B; dd = float(d @ d)
    t = np.clip(((a - B) @ d) / dd, 0, 1.2)
    resid = np.abs(a - (B + t[..., None] * d)).max(2)
    onseg = resid <= 4.0
    # 床の影：影の色の線の上にあって、背景から縁をこえずに（なだらかに）つながっているところ。
    # 皿の白・青みの部分は、色は影と同じでも、背景との間に縁（輪郭）があるので、つながらない
    g = np.zeros(a.shape[:2], np.float32)
    for dy, dx in [(0, 1), (1, 0), (1, 1), (1, -1)]:
        dif = np.abs(a - np.roll(np.roll(a, dy, 0), dx, 1)).max(2)
        g = np.maximum(g, dif); g = np.maximum(g, np.roll(np.roll(dif, -dy, 0), -dx, 1))
    softseg = (onseg & (g <= STEP)) | truebg
    lab2, n2 = ndi.label(softseg)
    floor = np.isin(lab2, list(set(np.unique(lab2[truebg])) - {0}))
    shadow_core = onseg & (t >= 0.3) & floor
    lum = a.mean(2); blum = B.mean()
    # 床につながらない、ある程度広くて平らなところ（皿の内側など）も被写体の目印にする
    flat_inner = (g <= STEP) & ~floor & ~truebg
    lab3, n3 = ndi.label(flat_inner)
    if n3:
        sizes = ndi.sum(np.ones_like(lab3), lab3, range(1, n3 + 1))
        flat_inner = np.isin(lab3, [i + 1 for i, s_ in enumerate(sizes) if s_ >= MINAREA])
    obj_mark = (alpha > 0.6) | (resid >= 9) | (lum >= blum + 3) | flat_inner
    bg_mark = (truebg | shadow_core) & ~obj_mark
    markers = np.zeros(a.shape[:2], np.int32); markers[bg_mark] = 1; markers[obj_mark] = 2
    sa = np.stack([ndi.gaussian_filter(a[..., c], 0.8) for c in range(3)], 2)
    grad = np.max([sobel(sa[..., c]) for c in range(3)], 0)
    ws = watershed(grad, markers)
    obj = ws == 2
    add = obj & (alpha < 0.5) & ~truebg
    # 細い取りのこし（影のふちの線など）は足さない：ある程度の太さのかたまりにつながる部分だけ
    opened = ndi.binary_opening(add, iterations=3)
    add = ndi.binary_propagation(opened, mask=add)
    alpha2 = np.maximum(alpha, add.astype(np.float32))
    solid = alpha2 > 0.5
    holes = ndi.binary_fill_holes(solid) & ~solid & ~truebg & ~shadow_core
    alpha2 = np.where(holes, 1.0, alpha2)
    added = alpha2 > alpha + 0.5
    if added.any():
        sm = ndi.gaussian_filter(alpha2, 0.7)
        edge = ndi.binary_dilation(added, iterations=2) & ~ndi.binary_erosion(added, iterations=1)
        alpha2 = np.where(edge & ~(alpha > 0.5), np.maximum(alpha, sm), alpha2)
        F2 = estimate_foreground_ml(rgb / 255.0, np.clip(alpha2, 0, 1))
        F = np.where(ndi.binary_dilation(added, iterations=3)[..., None], F2, F)
    return rgb, F, np.clip(alpha2, 0, 1), {'added': int(added.sum())}
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for src in sys.argv[2:]:
        rgb, F, alpha, info = fixcut(src)
        frame(F, alpha).save(os.path.join(out, os.path.basename(os.path.splitext(src)[0]) + '.png'))
        print(os.path.basename(src), info, flush=True)
