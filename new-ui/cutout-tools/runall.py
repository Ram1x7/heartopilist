import sys, os, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import cut, frame
lines = [l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
deleted = {os.path.splitext(p)[0]: p for st, p in lines if st == "D"}
jobs = []
for st, p in lines:
    if st == "M": jobs.append((p, p))
    elif st == "A": jobs.append((p, deleted[os.path.splitext(p)[0]]))
t0 = time.time()
W, K = int(sys.argv[1]), int(sys.argv[2])
for i, (dst, src) in enumerate(jobs):
    if i % W != K: continue
    out = os.path.join("new", dst)
    if os.path.exists(out): continue
    try:
        rgb, F, alpha, info = cut("orig/" + src)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        frame(F, alpha).save(out)
    except Exception as e:
        print("FAIL", dst, repr(e), flush=True)
    if i % 50 == 0: print(i, len(jobs), round(time.time() - t0), flush=True)
print("DONE", len(jobs), round(time.time() - t0), flush=True)
