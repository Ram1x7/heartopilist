"""merge.py と同じ組み合わせ方。素材・種の元画像は .jpg なので、透明度を残すため PNG 形式で保存する（ファイル名はそのまま）"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from merge import merged
out = sys.argv[1]
rels = [l.strip() for l in open(sys.argv[2]) if l.strip()]
for rel in rels:
    dst = os.path.join(out, rel)
    if os.path.exists(dst): continue
    im, _, _ = merged(rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, format="PNG"); print(rel, flush=True)
