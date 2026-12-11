# 天気の修正（CSV）を js/data-weather.js に入れる。使いかた: python3 apply.py <csv> [--write]
import csv, json, re, sys
sys.path.insert(0, "/home/user/heartopilist/new-ui/build")
from wx_rule import block_cat
P = "/home/user/heartopilist/js/data-weather.js"
src = open(P, encoding="utf-8").read()
# 今のデータを読む（JSON の部分）
m = re.search(r"(const weatherData =\s*)(\{[\s\S]*?\n\})(;)", src)
data = json.loads(m.group(2))
SAME = {"小雨": "弱い雪", "大雨": "大雪", "豪雨": "豪雪"}
rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8-sig")))
changed = {}  # date -> {hh: (old,new)}
bad = []
for r in rows:
    d, hh = r["日付"], r["開始時刻（日本時間）"][:2]
    old, new = r["変更前の天気"], r["変更後の天気"]
    cur = data[d]["hourly"][hh]
    if cur != old: bad.append((d, hh, "今は", cur, "CSVの変更前は", old))
    changed.setdefault(d, {})[hh] = (old, new)
if bad:
    print("変更前の天気が今のデータと合わないもの:", bad); sys.exit(1)
report = []
for d, ch in changed.items():
    day = data[d]
    for hh, (o, n) in ch.items(): day["hourly"][hh] = n
    for i, w in enumerate(["00-06", "06-12", "12-18", "18-24"]):
        hours = [str(i * 6 + k).zfill(2) for k in range(6)]
        if not any(h in ch for h in hours): continue
        oldw = day["windows"][w]
        hs = [day["hourly"][h] for h in hours]
        only_rain_to_snow = all(SAME.get(ch[h][0]) == ch[h][1] for h in hours if h in ch) and all(h in ch for h in hours)
        if only_rain_to_snow and oldw in SAME: neww, how = SAME[oldw], "同じ強さの雪へ"
        else: neww, how = block_cat(hs), "決まりで決めなおし"
        day["windows"][w] = neww
        report.append("%s %s: %s → %s（%s）  1時間ごと: %s" % (d, w, oldw, neww, how, ",".join(hs)))
print("\n".join(report))
print("直した1時間ごとの天気:", sum(len(v) for v in changed.values()), "件 /", len(changed), "日")
if "--write" in sys.argv:
    # 元のファイルの書きかた（2つずつ字下げ・キーの順番）のまま、直した日だけ書きかえる
    out = src
    for d in changed:
        blk = re.search(r'(  "%s": \{\n)([\s\S]*?\n  \})' % re.escape(d), out)
        body = blk.group(2)
        for w, v in data[d]["windows"].items():
            body = re.sub(r'("%s": )"[^"]*"' % re.escape(w), lambda mm: mm.group(1) + json.dumps(v, ensure_ascii=False), body, count=1)
        hp = body.index('"hourly"')
        head, tail = body[:hp], body[hp:]
        for hh, v in data[d]["hourly"].items():
            tail = re.sub(r'(\n      "%s": )"[^"]*"' % hh, lambda mm: mm.group(1) + json.dumps(v, ensure_ascii=False), tail, count=1)
        out = out[:blk.start(2)] + head + tail + out[blk.end(2):]
    open(P, "w", encoding="utf-8").write(out)
    print("書きかえました")
