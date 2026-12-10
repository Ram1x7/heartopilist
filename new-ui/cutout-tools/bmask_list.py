import sys, os
from PIL import Image
from rembg import new_session, remove
rels = [l.strip() for l in open(sys.argv[1]) if l.strip()]
todo = [r for r in rels if not os.path.exists("bmask/" + r + ".png")][:int(sys.argv[2])]
if not todo: print("ALLDONE"); sys.exit(0)
S = new_session("birefnet-general")
for rel in todo:
    m = remove(Image.open("orig/" + rel).convert("RGB"), session=S, only_mask=True)
    os.makedirs(os.path.dirname("bmask/" + rel + ".png"), exist_ok=True)
    m.save("bmask/" + rel + ".png"); print(rel, flush=True)
