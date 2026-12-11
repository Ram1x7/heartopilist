import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import cut, frame
out = sys.argv[1]
for rel in sys.argv[2:]:
    t = time.time()
    rgb, F, alpha, info = cut("orig/" + rel)
    os.makedirs(os.path.dirname(os.path.join(out, rel)), exist_ok=True)
    frame(F, alpha).save(os.path.join(out, rel))
    print(rel, round(time.time() - t, 1), flush=True)
