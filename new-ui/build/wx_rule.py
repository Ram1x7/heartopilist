# 6時間帯の代表天気を1時間ごとの天気から決める（既存の2026年9〜12月データの付け方を再現。488枠中469枠一致、
# 残りも同じカテゴリ内の強弱の違いのみ）
RAIN=['小雨','大雨','豪雨']; SNOW=['弱い雪','大雪','豪雪']
def block_cat(hs):
    s=set(hs)
    for n in ['虹','月虹']:
        if n in s: return n
    if any(x.startswith('流星雨') for x in hs): return '流星雨'
    if any(x.startswith('オーロラ') for x in hs): return 'オーロラ'
    for n in ['猛暑','花吹雪']:
        if n in s: return n
    v=[x for x in hs if x in SNOW]
    if v: return max(v,key=SNOW.index)
    if '天気雨' in s: return '天気雨'
    if '月雨' in s: return '月雨'
    v=[x for x in hs if x in RAIN]
    if v: return max(v,key=RAIN.index)
    return 'くもり' if hs.count('くもり')>=4 else '晴れ'
