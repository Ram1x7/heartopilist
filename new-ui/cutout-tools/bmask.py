"""BiRefNet のマスクだけを保存する（全画像用。メモリ節約のため一定件数ごとにプロセスを入れ替えて呼ぶ）"""
import sys, os, numpy as np
from PIL import Image
from rembg import new_session, remove
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
deleted = {os.path.splitext(p)[0]: p for st, p in lines if st == "D"}
jobs = []
for st, p in lines:
    if st == "M": jobs.append((p, p))
    elif st == "A": jobs.append((p, deleted[os.path.splitext(p)[0]]))
order = {"fish":0,"birds":1,"bugs":2,"shells":3,"sands":4,"snows":5,"kabotya":6,"foods":7,"flowers":8,"crops":9}
jobs.sort(key=lambda j: order.get(j[0].split("/")[1], 99))
todo = [j for j in jobs if not os.path.exists(os.path.join("bmask", j[0] + ".png"))][:int(sys.argv[1])]
if not todo: print("ALLDONE"); sys.exit(0)
S = new_session("birefnet-general")
for dst, src in todo:
    rgb = Image.open("orig/" + src).convert("RGB")
    m = remove(rgb, session=S, only_mask=True)
    os.makedirs(os.path.dirname(os.path.join("bmask", dst + ".png")), exist_ok=True)
    m.save(os.path.join("bmask", dst + ".png")); print(dst, flush=True)
