import os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
lines=[l.split("\t") for l in open("changes.txt").read().strip().split("\n")]
rels=[p for st,p in lines if st in ("M","A")]
res=[]
for r in rels:
    a=np.asarray(Image.open("final/"+r).convert("RGBA"))[...,3]
    solid=a>128
    holes=ndi.binary_fill_holes(solid)&~solid
    lab,n=ndi.label(holes)
    if not n: continue
    sizes=ndi.sum(holes,lab,range(1,n+1))
    big=sizes[sizes>=40]
    if len(big): res.append((r,int(big.sum()),len(big)))
res.sort(key=lambda x:-x[1])
print(len(res))
for x in res: print(x)
open("holes_list.txt","w").write("\n".join(x[0] for x in res))
