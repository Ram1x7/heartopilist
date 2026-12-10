# 全件の比較シート（1枚48件：元画像｜既存｜新）を作る
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sheet import make
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
rels = [p for st, p in lines if st in ("M", "A")]
srcmap = {}
deleted = {os.path.splitext(p)[0]: p for st, p in lines if st == "D"}
os.makedirs("sheets", exist_ok=True)
# A（JPG→PNG）は元画像のパスが違うので、比較用に orig 側へリンクを作る
for st, p in lines:
    if st == "A":
        d = "orig/" + p
        if not os.path.exists(d): os.symlink(os.path.abspath("orig/" + deleted[os.path.splitext(p)[0]]), d)
N = 40
for i in range(0, len(rels), N):
    make(rels[i:i+N], "new", "sheets/s%02d.png" % (i // N), T=118, cols=2)
print(len(rels), (len(rels) + N - 1) // N)
