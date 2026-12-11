import json, io, base64, os, glob
from PIL import Image
ROOT="/home/user/heartopilist"; B=os.path.dirname(os.path.abspath(__file__))
m=json.load(open(os.path.join(B,"map.json"),encoding="utf-8"))
imgs={}
def enc(path, size):
    im=Image.open(path).convert("RGBA"); im.thumbnail((size,size), Image.LANCZOS)
    b=io.BytesIO(); im.save(b,"WEBP",quality=80,method=4)
    return "data:image/webp;base64,"+base64.b64encode(b.getvalue()).decode()
def find(folder, key):
    c=glob.glob(os.path.join(ROOT,"images/map",folder,key+".*"))
    return c[0] if c else None
for folder, lst in [("npc","mapNpcs"),("shops","mapShops"),("events","mapEvents"),("animals","mapAnimals")]:
    for x in m[lst]:
        p=find(folder,x["key"])
        if p and (folder+"/"+x["key"]) not in imgs: imgs[folder+"/"+x["key"]]=enc(p,72)
for x in m["mapPois"]:
    if x.get("icon"):
        k=x["icon"]; imgs[k]=enc(os.path.join(ROOT,k),72)
imgs["bus-stop"]=enc(os.path.join(ROOT,"images/map/bus-stop.webp"),56)
imgs["map"]="data:image/webp;base64,"+base64.b64encode(open(os.path.join(ROOT,"images/map/map.webp"),"rb").read()).decode()
js="window.HATOPI_ASSET=window.HATOPI_ASSET||{};HATOPI_ASSET.map="+json.dumps({"data":m,"img":{"map:"+k:v for k,v in imgs.items()}},ensure_ascii=False,separators=(",",":"))+";\n"
open(os.path.join(B,"assets","map.js"),"w",encoding="utf-8").write(js)
print("map", len(js), len(imgs))
