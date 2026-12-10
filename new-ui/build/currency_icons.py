import json,os,re,io,base64
from PIL import Image
R='/home/user/heartopilist/images/currency'
imgs={}
for f in sorted(os.listdir(R)):
    n,ext=os.path.splitext(f)
    if ext.lower()!='.png': continue
    im=Image.open(os.path.join(R,f)).convert('RGBA'); im.thumbnail((48,48),Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',quality=85,method=4)
    imgs[n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
print(len(imgs), sum(len(v) for v in imgs.values()))
p='hatopi-base-ui-prototype.html'
s=open(p,encoding='utf-8').read()
old=re.search(r'var CUR_IMG = \{.*?\};\n',s).group(0)
master=json.loads(old[len('var CUR_IMG = '):-2]).get('master')
if master: imgs['master']=master
new='var CUR_IMG = '+json.dumps(imgs,separators=(',',':'))+';\n'
pairs=[("展示会パス","tenjikaipass"),("フェスコイン","fescoin"),("マーメイドの魚寄せ装置","mermaid_shippo"),("(?<!トレンド)(?<!フェス)コイン|コイン","coin"),("願い星","negaiboshi"),("シェフ特製サラダ","chef_salad"),("コーヒー豆","coffee_mame"),("ハート石","heart_ishi"),("稲の種","ine_seed"),("小麦の種","seed_wheat"),("かぼちゃの種","seed_kabotya"),("良質肥料","@ryoshitsu_hiryo"),("牛乳","milk"),("可愛いパンダのシャボン玉液","kawaii_panda"),("黒顔パンダのシャボン玉液","kuro_panda"),("無垢な蛍石","muku_hotaruishi"),("虹の花火ツリー","niji_hanabi"),("レインボー育成パウダー","rainbow_powder"),("良質木材","ryoshitsu_mokuzai"),("染色剤","senshokuzai"),("修理箱","shuribako"),("低木の枝","teiboku_eda"),("月の水晶","tsuki_houseki"),("ツルツルオーク","tsurutsuru_oak"),("あずき","azuki"),("(?<!良質)肥料|肥料","hiryo"),("肉","niku"),("りんご","ringo"),("栄養剤","eiyouzai"),("レインボー花束","rainbow_hanataba"),("サプライズガチャ","surprise_gacha")]
lines=[]
for pat,key in pairs:
    rx,word=(pat.split("|")+[pat])[:2]
    k='overrides.ryoshitsu_hiryo || "ryoshitsu_hiryo"' if key.startswith('@') else '"%s"'%key
    lines.append('    .replace(/%s/g, c(%s)+"%s")'%(rx,k,word))
inject='''// 実サイト js/currency-icons.js の injectCurrencyIcons と同じ置換順（テキストはエスケープ済みで渡す）
function curInline(name){ return CUR_IMG[name] ? '<img class="currency-icon" src="'+CUR_IMG[name]+'" alt="">' : ""; }
function injectCurrencyIcons(text, overrides){
  if(!text) return text;
  overrides = overrides || {};
  var c = curInline;
  return text
'''+"\n".join(lines)+''';
}
function codeReward(text){ return injectCurrencyIcons(escHTML(text), { ryoshitsu_hiryo:"r_hiryo" }); }
function giftIcon(size){ var s = size || 20; return '<svg class="gift-ico" viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="9.5" width="17" height="10.5" rx="1.6"/><path d="M3.5 9.5h17M12 9.5v10.5"/><path d="M12 9.5c-1.5-4-6-5-6-2 0 1.6 2 2 6 2Z"/><path d="M12 9.5c1.5-4 6-5 6-2 0 1.6-2 2-6 2Z"/></svg>'; }
'''
s=s.replace(old,new+inject,1)
reps=[
("""      + '<span class="ico">🎁</span>'
      + '<span class="main"><div class="t1">'+escHTML(c.code)+'</div><div class="t2">'+escHTML(c.reward)+""",
 """      + '<span class="ico code-ico">'+giftIcon(22)+'</span>'
      + '<span class="main"><div class="t1">'+escHTML(c.code)+'</div><div class="t2">'+codeReward(c.reward)+"""),
("""<span class="dot">🎁</span><div><div class="t1">ギフトコード '+escHTML(c.code)+'</div><div class="t2">'+escHTML(c.reward)+'</div>""",
 """<span class="dot code-ico">'+giftIcon(20)+'</span><div><div class="t1">ギフトコード '+escHTML(c.code)+'</div><div class="t2">'+codeReward(c.reward)+'</div>"""),
("""(e.detail ? '<div class="ev-detail">'+escHTML(e.detail)+'</div>' : '')""",
 """(e.detail ? '<div class="ev-detail">'+injectCurrencyIcons(escHTML(e.detail))+'</div>' : '')"""),
("""  var icon = it.type === "code" ? "🎁" : it.type === "gacha" ? "🎰" : "📅";""",
 """  var icon = it.type === "code" ? '<span class="code-ico">'+giftIcon(20)+'</span>' : it.type === "gacha" ? "🎰" : "📅";"""),
("""    push("code", "ギフトコード "+c.code, "コード期限（"+c.reward+"）", c.expiry);""",
 """    push("code", "ギフトコード "+c.code, "コード期限（"+codeReward(c.reward)+"）", c.expiry);"""),
]
for a,b in reps:
    assert s.count(a)==1,a[:60]; s=s.replace(a,b)
s=s.replace(".cal-ev-dot{",".currency-icon{ width:1.25em; height:1.25em; object-fit:contain; vertical-align:-0.28em; margin:0 1px 0 2px; }\n.code-ico{ color:var(--acc); display:inline-flex; align-items:center; justify-content:center; }\n.cal-ev-dot{",1)
open(p,'w',encoding='utf-8').write(s)
