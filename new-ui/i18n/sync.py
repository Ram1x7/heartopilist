"""試作の中で使われている翻訳キーと strings.json をそろえる（使われていないキーは消し、手で書いたキーは足す）。
ja: で始まるキー（TJ）は、今日やること・定時クエストの名前、蛍石・オークの場所の名前から作る。"""
import re, json, sys
P='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/'
s=open(P+'hatopi-base-ui-prototype.html',encoding='utf-8').read()
p=P+'i18n/strings.json'; st=json.load(open(p,encoding='utf-8'))
used={}
for m in re.finditer(r'T\("(nu_[0-9a-z_]+x?)",\s*(["\'])((?:[^\\]|\\.)*?)\2', s): used.setdefault(m.group(1), m.group(3).replace("\\'","'"))
for m in re.finditer(r'<(\w+)[^>]*\bdata-t="(nu_[0-9a-z_]+)"[^>]*>([^<]*)<', s): used.setdefault(m.group(2), m.group(3))
for m in re.finditer(r'aria-label="([^"]*)" data-t-aria="(nu_[0-9a-z_]+)"', s): used.setdefault(m.group(2), m.group(1))
# TJ の対象
for line in s.split('\n'):
    if line.startswith('var DAILY_QUESTS') or line.startswith('var DAILY_UPDATES'):
        for nm in re.findall(r'"name": "([^"]+)"', line): used['ja:'+nm]=nm
for nm in ['温泉山-遺跡','不思議な松林','遺跡','松林']: used['ja:'+nm]=nm
added=[k for k in used if k not in st]
for k in added: st[k]={'ja':used[k],'ctx':'manual'}
for k in [k for k in st if k not in used]: st.pop(k)
for k in used:
    if st[k]['ja']!=used[k] and not k.startswith('ja:'): st[k]['ja']=used[k]
json.dump(st,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('added',len(added),'total',len(st))
