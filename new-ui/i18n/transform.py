"""試作の画面の文言（日本語の文字列）を T(キー, 日本語) に置きかえ、翻訳する文言の一覧（strings.json）を作る。
- 日本語のときの表示は変わらない（T は日本語をそのまま返す）
- 処理に使っている日本語（比較・indexOf・辞書のキー・天気名の表など）は置きかえない
- プライバシーポリシー・利用規約は日本語のみ（置きかえない）
使い方: python3.13 transform.py in.html out.html strings.json
"""
import sys, re, json, hashlib

src, dst, out_json = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src, encoding='utf-8').read()
start = s.index('<script>\n(function(){')
end = s.index('</script>', start)
head, body, tail = s[:start], s[start:end], s[end:]
lines = body.split('\n')

JP = re.compile(r'[぀-ヿ㐀-鿿！-｠]')
LIT = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'')
# 日本語のままにする範囲（行の始まりの目印）
SKIP_FROM = ['function renderPrivacy(){', 'function renderTerms(){', '// i18n:skip-start']
SKIP_UNTIL = ['function renderContact(){', '// i18n:skip-end']
STOP_AT = '/* ---------- 改行の調整（BudouX'
LOGIC_FUNCS = ('weatherIconHTMLByName(', 'weatherImg(', 'questIconSrc(', 'npcFaceSrc(', 'taskIconSrc(', 'nameScript(')
ATTRS = ('aria-label', 'title', 'placeholder', 'alt')

strings = {}
def key_for(ja, prev, nxt):
    core = ja.strip()
    basis = core if len(core) > 4 else core + '|' + prev[-14:] + '|' + nxt[:14]
    return 'nu_' + hashlib.sha1(basis.encode('utf-8')).hexdigest()[:10]

def unescape(raw, q):
    return raw.replace('\\' + q, q).replace('\\\\', '\\').replace('\\n', '\n')

def wrap_segment(raw, q, prev, nxt, ctx):
    ja = unescape(raw, q)
    k = key_for(ja, prev, nxt)
    if k in strings and strings[k]['ja'] != ja:
        k = k + 'x'
    strings.setdefault(k, {'ja': ja, 'ctx': ctx.strip()[:160]})
    return 'T("' + k + '",' + q + raw + q + ')'

def transform_literal(lit, prev, nxt, ctx):
    q = lit[0]; raw = lit[1:-1]
    if not JP.search(raw):
        return lit
    # 文字列をタグの中と外に分ける
    parts = re.split(r'(<[^>]*>)', raw)
    if len(parts) == 1:
        return wrap_segment(raw, q, prev, nxt, ctx)
    out = []
    buf = ''  # 文字列のまま残す部分
    pieces = []
    for p in parts:
        if p.startswith('<') and p.endswith('>'):
            # タグの中の表示用の属性だけ置きかえる
            def attr_sub(m):
                name, val = m.group(1), m.group(2)
                if JP.search(val):
                    return ('ATTR', name, val)
                return None
            pos = 0; tagbuf = ''
            for m in re.finditer(r'\b(' + '|'.join(ATTRS) + r')="([^"]*)"', p):
                if JP.search(m.group(2)):
                    tagbuf += p[pos:m.start(2)]
                    pieces.append(('lit', buf + tagbuf)); buf = ''; tagbuf = ''
                    pieces.append(('t', m.group(2)))
                    pos = m.end(2)
            buf += tagbuf + p[pos:]
        elif JP.search(p):
            # 前後の空白は文字列側に残す
            mm = re.match(r'^(\s*)(.*?)(\s*)$', p, re.S)
            buf += mm.group(1)
            pieces.append(('lit', buf)); buf = ''
            pieces.append(('t', mm.group(2)))
            buf += mm.group(3)
        else:
            buf += p
    pieces.append(('lit', buf))
    exprs = []
    for kind, v in pieces:
        if kind == 'lit':
            if v != '': exprs.append(q + v + q)
        else:
            exprs.append(wrap_segment(v, q, prev, nxt, ctx))
    if not exprs:
        return lit
    expr = '+'.join(exprs)
    return '(' + expr + ')' if len(exprs) > 1 else expr

skipping = False
stopped = False
changed = 0
for i, ln in enumerate(lines):
    if stopped: break
    if ln.startswith(STOP_AT): stopped = True; break
    if any(ln.startswith(x) for x in SKIP_FROM): skipping = True
    if any(ln.startswith(x) for x in SKIP_UNTIL): skipping = False
    if skipping or len(ln) > 3000: continue
    st = ln.strip()
    if st.startswith('//') or st.startswith('/*') or st.startswith('*'): continue
    # 日本語をキーにした表（データ）の行はそのまま
    if re.search(r'["\'][^"\'\n]*[぀-ヿ一-鿿][^"\'\n]*["\']\s*:', ln) and not re.search(r'\?\s*["\'][^"\']*["\']\s*:', ln):
        continue
    # 行末コメントは対象外
    code = ln
    cpos = None
    for m in re.finditer(r'//', ln):
        # 文字列の中の // は除く（簡易：手前の引用符の数で判断）
        before = ln[:m.start()]
        if before.count('"') % 2 == 0 and before.count("'") % 2 == 0 and not before.rstrip().endswith(':'):
            cpos = m.start(); break
    if cpos is not None:
        code, comment = ln[:cpos], ln[cpos:]
    else:
        comment = ''
    out = []; last = 0
    for m in LIT.finditer(code):
        lit = m.group(0)
        prev = code[max(0, m.start() - 40):m.start()]
        nxt = code[m.end():m.end() + 20]
        skip = False
        if not JP.search(lit): skip = True
        elif re.search(r'(===|!==|==|!=|case)\s*$', prev) or re.match(r'\s*(===|!==|==|!=)', nxt): skip = True
        elif re.search(r'(indexOf|includes|split|replace|test|match|startsWith|endsWith|lastIndexOf|join)\(\s*$', prev): skip = True
        elif any(prev.rstrip().endswith(f) for f in LOGIC_FUNCS): skip = True
        elif re.search(r'\[\s*$', prev) and re.match(r'\s*\]', nxt): skip = True   # x["日本語"]
        elif re.match(r'\s*:', nxt) and not re.search(r'\?\s*$', prev): skip = True  # 辞書のキー
        if skip:
            continue
        out.append(code[last:m.start()]); out.append(transform_literal(lit, prev, nxt, code)); last = m.end(); changed += 1
    out.append(code[last:])
    lines[i] = ''.join(out) + comment

open(dst, 'w', encoding='utf-8').write(head + '\n'.join(lines) + tail)
json.dump(strings, open(out_json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('literals changed', changed, 'keys', len(strings), 'jp chars', sum(len(v['ja']) for v in strings.values()))
