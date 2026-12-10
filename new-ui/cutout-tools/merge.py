"""自前の切り抜き（皿など白い大きな部分に強い）と BiRefNet のマスク（白い模様・細部に強い）を合わせる。
どちらかが被写体と判断した部分は残す（透明度は大きい方）。色は合わせた透明度で推定し直す。"""
import sys, os, numpy as np
from PIL import Image
from pymatting import estimate_foreground_ml
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import cut, frame
def merged(rel, bmask_dir="bmask"):
    src = "orig/" + rel
    rgb, F, alpha, info = cut(src)
    bm = np.asarray(Image.open(os.path.join(bmask_dir, rel + ".png")).convert("L")).astype(np.float64) / 255
    bm[bm < 0.04] = 0
    a = np.maximum(alpha, bm)
    F2 = estimate_foreground_ml(np.asarray(Image.open(src).convert("RGB")) / 255.0, a)
    return frame(F2, a), alpha, bm
if __name__ == "__main__":
    out = sys.argv[1]
    for rel in sys.argv[2:]:
        im, _, _ = merged(rel)
        os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
        im.save(os.path.join(out, rel)); print(rel, flush=True)
