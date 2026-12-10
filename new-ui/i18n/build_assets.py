"""言語ごとの翻訳ファイル assets/i18n-<言語>.js を作る。
t：本サイトの locales/<言語>.json（weather_* などの既存のキー）＋新UIの文言（nu_*・ja:*）
d：本サイトの data の ○○I18n（build_data_i18n.mjs の出力）"""
import json, glob, importlib.util, os
P='/tmp/claude-0/-home-user-heartopilist/b927939a-d5e0-588d-a647-a632f540b975/scratchpad/'
REPO='/home/user/heartopilist/'
LANGS=['en','zh-CN','zh-TW','ko','th']
st=json.load(open(P+'i18n/strings.json',encoding='utf-8'))
tr={}
for f in sorted(glob.glob(P+'i18n/tr/b*.py')):
    sp=importlib.util.spec_from_file_location('m',f); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m); tr.update(m.TR)
missing=[]
for li,l in enumerate(LANGS):
    t=json.load(open(REPO+f'locales/{l}.json',encoding='utf-8'))
    for k in st:
        short=k[3:] if k.startswith('nu_') else k
        if short in tr:
            v=tr[short][li]
            t[k]=v
        elif li==0: missing.append(k)
    nu={k:t[k] for k in st if k in t}
    os.makedirs(REPO+'new-ui/i18n/new-strings',exist_ok=True)
    json.dump(nu,open(REPO+f'new-ui/i18n/new-strings/{l}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    # 本サイトで新UIが読む、新しい文言の訳（今の locales/<言語>.json に足して使う）
    json.dump(nu,open(REPO+f'locales/new-ui-{l}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    d=json.load(open(P+f'i18n/data/data-i18n-{l}.json',encoding='utf-8'))
    js='window.HATOPI_ASSET=window.HATOPI_ASSET||{};HATOPI_ASSET["i18n-%s"]=%s;\n'%(l, json.dumps({'data':{'t':t,'d':d}},ensure_ascii=False,separators=(',',':')))
    open(P+f'assets/i18n-{l}.js','w',encoding='utf-8').write(js)
    print(l, 'keys', len(t), 'bytes', len(js.encode()))
print('untranslated (Japanese shown):', len(missing))
