import sys, os
from PIL import Image, ImageDraw
from review_miss import srcof
T=300
rels=sys.argv[2:]
sh=Image.new("RGB",(T*5,len(rels)*T),"white")
for i,rel in enumerate(rels):
    o=Image.open("orig/"+srcof[rel]).convert("RGB"); sh.paste(o.resize((T,T)),(0,i*T))
    for j,(d,col) in enumerate([("final",(40,70,90,255)),("newm",(40,70,90,255)),("final",(250,200,60,255)),("newm",(250,200,60,255))]):
        bg=Image.new("RGBA",(T,T),col); bg.alpha_composite(Image.open(d+"/"+rel).convert("RGBA").resize((T,T),Image.LANCZOS))
        sh.paste(bg.convert("RGB"),(T*(j+1),i*T))
sh.save(sys.argv[1])
