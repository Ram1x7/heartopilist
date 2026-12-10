"""ベージュのシルエットアイコン（「◯◯なら何でも」など）用：クリーム色の地とベージュ色の差で切り抜く。
シルエットの中の細い明るい線（模様）は穴埋めして元の色のまま残す。"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import frame
BG = np.array([250, 238, 220.]); SIL = np.array([229, 210, 177.])
def silcut(src):
    a = np.asarray(Image.open(src).convert("RGB")).astype(float)
    v = BG - SIL
    t = ((BG - a) @ v) / (v @ v)
    alpha = np.clip((t - 0.2) / 0.55, 0, 1)
    m = alpha > 0.5
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 40])
    filled = ndimage.binary_fill_holes(keep)
    holes = filled & ~keep
    alpha = np.where(holes, 1.0, alpha)
    # 残した塊に接していない縁のにじみは消す
    near = ndimage.binary_dilation(filled, iterations=2)
    alpha = np.where(near, alpha, 0)
    F = a / 255
    edge = (alpha < 0.98) & ~holes
    F[edge] = SIL / 255
    return frame(F, alpha)
if __name__ == "__main__":
    out = sys.argv[1]
    for rel in sys.argv[2:]:
        frame_im = silcut("orig/" + rel)
        os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
        frame_im.save(os.path.join(out, rel), format="PNG"); print(rel)
