"""素材・種の確認シート：元画像 | 組み合わせ版(暗背景) | 組み合わせ版(黄背景)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
def on(im, T, col):
    bg = Image.new("RGBA", (T, T), col)
    bg.alpha_composite(im.convert("RGBA").resize((T, T), Image.LANCZOS))
    return bg.convert("RGB")
rels = [l.strip() for l in open(sys.argv[2]) if l.strip()]
start, n = int(sys.argv[3]), int(sys.argv[4]); rels = rels[start:start+n]
T, cols = 150, 4; per = 3
rows = (len(rels) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (T*per + 10), rows * (T + 16)), "white")
d = ImageDraw.Draw(sheet); font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 11)
for i, rel in enumerate(rels):
    r, c = divmod(i, cols); x = c*(T*per+10); y = r*(T+16)
    sheet.paste(Image.open("orig/"+rel).convert("RGB").resize((T, T)), (x, y))
    im = Image.open("newms/"+rel)
    sheet.paste(on(im, T, (40,70,90,255)), (x+T, y)); sheet.paste(on(im, T, (250,225,120,255)), (x+2*T, y))
    d.text((x+2, y+T+1), f"{start+i} " + rel.replace("images/", ""), fill=(0,0,0), font=font)
sheet.save(sys.argv[1])
