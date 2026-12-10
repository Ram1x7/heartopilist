"""自前の切り抜きで消えているのに、BiRefNetは被写体と判断している部分（＝欠けの候補）を数える"""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import cut
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
deleted = {os.path.splitext(p)[0]: p for st, p in lines if st == "D"}
srcof = {}
for st, p in lines:
    if st == "M": srcof[p] = p
    elif st == "A": srcof[p] = deleted[os.path.splitext(p)[0]]
done = json.load(open("detect.json")) if os.path.exists("detect.json") else {}
rels = sys.argv[1:] or [p for p in srcof if os.path.exists("bmask/" + p + ".png")]
for rel in rels:
    if rel in done: continue
    _, _, alpha, _ = cut("orig/" + srcof[rel])
    bm = np.asarray(Image.open("bmask/" + rel + ".png").convert("L")).astype(float) / 255
    subj = (alpha > 0.5) | (bm > 0.5)
    miss = (bm > 0.6) & (alpha < 0.3)
    miss = ndi.binary_opening(miss, iterations=1)
    lab, n = ndi.label(miss)
    big = sorted([int(x) for x in ndi.sum(miss, lab, range(1, n + 1))], reverse=True) if n else []
    done[rel] = {"miss": int(sum(b for b in big if b >= 30)), "maxcomp": big[0] if big else 0, "subj": int(subj.sum())}
    json.dump(done, open("detect.json", "w"))
    print(rel, done[rel], flush=True)
