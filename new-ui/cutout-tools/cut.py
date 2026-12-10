"""背景切り抜き（やり直し版）
元画像は単色（247,246,246）の背景に被写体＋柔らかい床影が乗っている。
 1. 背景色との差分で「背景」「確実に被写体（背景より明るい／色が濃い／十分暗い）」を決める
 2. AIモデル（isnet）の高確信部分も被写体の種に加える
 3. 勾配画像上の watershed で、影（なだらか）と被写体（輪郭がはっきり）を分ける
 4. 境界の数pxだけ closed-form matting で半透明を推定し、縁の背景色を取り除く
 5. 被写体の長辺を575pxにして640x640の中央に配置（前回と同じ配置）
"""
import sys, os, io, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.segmentation import watershed
from skimage.filters import sobel
from pymatting import estimate_alpha_cf, estimate_foreground_ml

_session = None
def model_mask(rgb):
    global _session
    from rembg import new_session, remove
    if _session is None:
        _session = new_session("isnet-general-use")
    m = remove(Image.fromarray(rgb), session=_session, only_mask=True)
    return np.asarray(m).astype(np.float32) / 255.0

def cut(path, params=None):
    p = dict(bright=2.5, chroma=18, dark=70, model_hi=0.85, band=2, open_r=0, model_bg=0.3, model_shadow=0.05, shadow_chroma=45, shadow_tex=3.0)
    if params: p.update(params)
    rgb = np.asarray(Image.open(path).convert("RGB"))
    a = rgb.astype(np.float32)
    h, w, _ = a.shape
    border = np.concatenate([a[:3].reshape(-1,3), a[-3:].reshape(-1,3), a[:,:3].reshape(-1,3), a[:,-3:].reshape(-1,3)])
    B = np.median(border, 0)
    noise = float(np.median(np.abs(border - B).max(1))) * 1.4826
    thr = max(1.5, 4.0 * noise, float(np.percentile(np.abs(border - B).max(1), 99)) + 0.5)
    diff = a - B
    lum = diff.mean(2)
    absd = np.abs(diff).max(2)
    chroma = a.max(2) - a.min(2)
    bchroma = B.max() - B.min()

    # 背景：背景色とほぼ同じで、画像の外周とつながっている部分
    mm = model_mask(rgb)
    near = (absd <= thr) & (mm < p["model_bg"])
    lab, _ = ndi.label(near)
    edge_labels = np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))
    bg_seed = np.isin(lab, edge_labels[edge_labels > 0])
    # 床の影：背景より暗く、色味が背景とほぼ同じで、AIモデルも被写体と見ていない部分
    # （影は青みがかっていることが多いので、色味は「暖色でない」ことで判定する）
    warm = (a[..., 0] - a[..., 2]) - (B[0] - B[2])
    L = a.mean(2)
    loc_std = np.sqrt(np.maximum(ndi.uniform_filter(L*L, 5) - ndi.uniform_filter(L, 5)**2, 0))
    shadow_like = (lum < 0) & (warm < 3) & (chroma < p["shadow_chroma"]) & (mm < p["model_shadow"]) & (loc_std < p["shadow_tex"])
    # 被写体に囲まれた小さな隙間（花束の茎の間など）に見えている背景
    enclosed_bg = (absd <= thr) & (mm < p["model_bg"]) & ~bg_seed
    labe, ne = ndi.label(enclosed_bg)
    if ne:
        es = ndi.sum(enclosed_bg, labe, range(1, ne+1))
        enclosed_bg = np.isin(labe, 1 + np.where((es >= 12) & (es < 0.02 * h * w))[0])
    bg_seed |= enclosed_bg
    # 明るい縁（皿のふち等）にぐるっと囲まれた、なめらかな面は影ではなく皿の内側として扱う
    labs, ns = ndi.label(shadow_like)
    for i in range(1, ns+1):
        comp = labs == i
        if (comp & bg_seed).any() or comp.sum() < 200: continue
        ring = ndi.binary_dilation(comp, iterations=4) & ~comp
        if (lum[ring] > p["bright"]).mean() >= 0.6:
            shadow_like[comp] = False
    bg_seed |= shadow_like

    fg_seed = (lum > p["bright"]) | ((chroma - bchroma) > p["chroma"]) | (-lum > p["dark"]) | (mm > p["model_hi"])
    fg_seed &= ~bg_seed
    # 小さな孤立ノイズは種にしない
    fg_seed = ndi.binary_opening(fg_seed, iterations=1)
    lab2, n2 = ndi.label(fg_seed)
    if n2:
        sizes = ndi.sum(fg_seed, lab2, range(1, n2+1))
        keep = np.isin(lab2, 1 + np.where(sizes >= 30)[0])
        fg_seed = keep

    markers = np.zeros((h, w), np.int32)
    markers[bg_seed] = 1
    markers[fg_seed] = 2
    grad = sobel(a.mean(2) / 255.0) + 0.5 * sobel(chroma / 255.0)
    seg = watershed(grad, markers) == 2
    holes = ndi.binary_fill_holes(seg) & ~seg
    labh, nh = ndi.label(holes)
    for i in range(1, nh+1):
        comp = labh == i
        if bg_seed[comp].mean() < 0.3: seg |= comp

    # 境界だけ matting
    band = p["band"]
    fg = ndi.binary_erosion(seg, iterations=band)
    bgm = ~ndi.binary_dilation(seg, iterations=band)
    trimap = np.full((h, w), 0.5)
    trimap[fg] = 1.0
    trimap[bgm] = 0.0
    img = (a / 255.0).astype(np.float64)
    alpha = estimate_alpha_cf(img, trimap)
    alpha = np.clip(alpha, 0, 1)
    alpha[bgm] = 0; alpha[fg] = 1
    # 本体から離れた小さなかけら・画像の端に触れているもの（枠線やノイズ）を取り除く
    labc, nc = ndi.label(alpha > 0.1)
    if nc > 1:
        idx = range(1, nc+1)
        areas = np.array(ndi.sum(np.ones_like(alpha), labc, idx))
        mmean = np.array(ndi.mean(mm, labc, idx))
        big = areas.max()
        touch = set(np.unique(np.concatenate([labc[0], labc[-1], labc[:,0], labc[:,-1]]))) - {0}
        for i, (ar, mv) in enumerate(zip(areas, mmean), start=1):
            if (i in touch and ar < big) or (ar < 0.01 * big and mv < 0.5):
                alpha[labc == i] = 0
    F = estimate_foreground_ml(img, alpha)
    return rgb, F, alpha, dict(B=B.tolist())

def frame(F, alpha, size=640, side=575):
    ys, xs = np.where(alpha > 0.03)
    y0, y1, x0, x1 = ys.min(), ys.max()+1, xs.min(), xs.max()+1
    rgba = np.dstack([np.clip(F*255, 0, 255), alpha*255]).astype(np.uint8)
    crop = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    cw, ch = crop.size
    s = side / max(cw, ch)
    nw, nh = max(1, round(cw*s)), max(1, round(ch*s))
    # 乗算済みでリサイズして縁の色にじみを防ぐ
    pm = np.asarray(crop).astype(np.float32)
    pm[..., :3] *= pm[..., 3:4] / 255.0
    pmi = Image.fromarray(pm.astype(np.uint8), "RGBA").resize((nw, nh), Image.LANCZOS)
    r = np.asarray(pmi).astype(np.float32)
    al = r[..., 3:4]
    r[..., :3] = np.where(al > 0, r[..., :3] * 255.0 / np.maximum(al, 1), 0)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(Image.fromarray(np.clip(r, 0, 255).astype(np.uint8), "RGBA"), ((size-nw)//2, (size-nh)//2))
    return out

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    rgb, F, alpha, info = cut(src)
    frame(F, alpha).save(dst)
