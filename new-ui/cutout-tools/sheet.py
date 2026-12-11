"""比較シート：元画像 | 既存の切り抜き | 新しい切り抜き（濃い背景の上に表示し、残り・欠けを見やすくする）"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
R = "/home/user/heartopilist/"
def on(bgcol, im, T):
    bg = Image.new("RGBA", (T, T), bgcol)
    bg.alpha_composite(im.convert("RGBA").resize((T, T), Image.LANCZOS))
    return bg.convert("RGB")
def make(rels, newdir, out, T=150, cols=2, withold=True):
    per = 3 if withold else 2
    rows = (len(rels) + cols - 1) // cols
    W = cols * (T * per + 10)
    sheet = Image.new("RGB", (W, rows * (T + 16)), "white")
    d = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
    except Exception: font = None
    for i, rel in enumerate(rels):
        r, c = divmod(i, cols)
        x = c * (T * per + 10); y = r * (T + 16)
        o = Image.open("orig/" + rel).convert("RGB").resize((T, T))
        sheet.paste(o, (x, y))
        k = 1
        if withold and os.path.exists(R + rel):
            sheet.paste(on((40, 70, 90, 255), Image.open(R + rel), T), (x + T, y)); k = 2
        npath = os.path.join(newdir, rel)
        if os.path.exists(npath):
            sheet.paste(on((40, 70, 90, 255), Image.open(npath), T), (x + T * k, y))
        d.text((x + 2, y + T + 1), rel.replace("images/", ""), fill=(0, 0, 0), font=font)
    sheet.save(out)
if __name__ == "__main__":
    make(sys.argv[3:], sys.argv[1], sys.argv[2])
