import sys, os
from PIL import Image
from rembg import new_session, remove
S = new_session("birefnet-general")
for rel in sys.argv[1:]:
    m = remove(Image.open("orig/" + rel).convert("RGB"), session=S, only_mask=True)
    os.makedirs(os.path.dirname("bmask/" + rel + ".png"), exist_ok=True)
    m.save("bmask/" + rel + ".png"); print(rel, flush=True)
