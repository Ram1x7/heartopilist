"""欠け候補の確認シート：元画像 | 今の切り抜き(final) | 組み合わせ版(newm) ＋ 欠け候補を赤で示した元画像"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
deleted = {os.path.splitext(p)[0]: p for st, p in lines if st == "D"}
srcof = {}
for st, p in lines:
    if st == "M": srcof[p] = p
    elif st == "A": srcof[p] = deleted[os.path.splitext(p)[0]]
def on(im, T, col=(40, 70, 90, 255)):
    bg = Image.new("RGBA", (T, T), col)
    bg.alpha_composite(im.convert("RGBA").resize((T, T), Image.LANCZOS))
    return bg.convert("RGB")
def missmap(rel, T):
    o = Image.open("orig/" + srcof[rel]).convert("RGB")
    bm = np.asarray(Image.open("bmask/" + rel + ".png").convert("L").resize(o.size)) / 255
    a = np.asarray(o).astype(float)
    # BiRefNet が被写体と判断した範囲を明るく、それ以外を暗く
    out = a * (0.35 + 0.65 * bm[..., None])
    return Image.fromarray(out.astype(np.uint8)).resize((T, T))
def make(rels, out, T=170, cols=2, newdir="newm"):
    per = 4
    rows = (len(rels) + cols - 1) // cols
    W = cols * (T * per + 12)
    sheet = Image.new("RGB", (W, rows * (T + 16)), "white")
    d = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
    for i, rel in enumerate(rels):
        r, c = divmod(i, cols)
        x = c * (T * per + 12); y = r * (T + 16)
        sheet.paste(Image.open("orig/" + srcof[rel]).convert("RGB").resize((T, T)), (x, y))
        sheet.paste(missmap(rel, T), (x + T, y))
        sheet.paste(on(Image.open("final/" + rel), T), (x + 2 * T, y))
        if os.path.exists(os.path.join(newdir, rel)):
            sheet.paste(on(Image.open(os.path.join(newdir, rel)), T), (x + 3 * T, y))
        d.text((x + 2, y + T + 1), rel.replace("images/", ""), fill=(0, 0, 0), font=font)
    sheet.save(out)
if __name__ == "__main__":
    make(sys.argv[3:], sys.argv[1], newdir=sys.argv[2])
