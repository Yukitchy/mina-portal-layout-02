#!/usr/bin/env python3
"""統合ポータルの実データを1回だけ取り出して data.js にする（公開ボード用スナップショット）。
人名は頭文字、メールアドレスは削除。  python3 tools/snap.py"""
import json, re, html, urllib.request, os
H = os.path.expanduser("~")
OUT = os.path.join(os.path.dirname(__file__), "..", "data.js")
get = lambda u: urllib.request.urlopen(u, timeout=15).read().decode()

def mask(s):
    s = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "", s)
    s = re.sub(r"\b(?!(?:Hi|New|Thank|Message)\b)([A-Z])[a-z]+ (?!Message)([A-Z])[a-z]+\b", r"\1.\2.", s)
    s = re.sub(r"\b([A-Z])[A-Za-z]+(さん)", r"\1.\2", s)
    return re.sub(r"\s{2,}", " ", s).strip()

txt = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

# メール室
m = open(H + "/approval-center/mail.html", encoding="utf-8").read()
gen = re.search(r"生成: ([\d\- :]+)", m).group(1)
mail = []
for sec in re.findall(r"<section>(.*?)</section>", m, re.S):
    h = txt(re.search(r"<h2>(.*?)<span", sec, re.S).group(1)).split("—")[-1].strip()
    for t, s in re.findall(r'<div class="t">(.*?)</div><div class="s">(.*?)(?:<button|</div>)', sec, re.S):
        t = txt(t)
        mail.append({"sec": h, "t": mask(t.lstrip("🔴⏳⌄①② ")), "s": ("◎ 英文の返信下書きあり" if txt(s).startswith("◎案") else mask(txt(s)).lstrip("—/ "))[:120],
                     "hot": t.startswith("🔴"), "stale": t.startswith("⏳")})

# 順位表（4306 は描画済みHTMLなので文字から拾う）
seo = get("http://127.0.0.1:4306/")
st = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"<(style|script).*?</\1>", "", seo, flags=re.S))))
kp = re.findall(r"(クリック（28日）|表示回数（28日）|CTR|平均順位) ([\d,.%]+) 前期 ([\d,.%]+) ／ ([+▼▲\-\d.%]+)", st)
move = re.search(r"今日の1手 「(.+?)」 順位 ([\d.]+) 表示 ([\d,]+)", st)
cand = re.findall(r"([\d.]+) ([a-z][a-z \-']+?) (\d+)表示 ・ (\d+)クリック", st[st.find("次の候補"):st.find("推移")])
goals = re.findall(r"(\S+?の語で表示あり|ブランド以外のクリック（28日）|攻め筋の語で10位以内) ([\d,]+) /(\d+)", st)
items = json.load(open(H + "/affiliate-kit/factory/seo/backlog.json", encoding="utf-8"))["items"]
rank = {"pending": [i["id"] for i in items if i.get("status") == "todo" and not i.get("go")],
        "waiting": sum(1 for i in items if i.get("status") == "waiting"),
        "done": sum(1 for i in items if i.get("status") == "done"),
        "move": {"kw": move.group(1), "pos": move.group(2), "impr": move.group(3)},
        "kpis": [dict(zip(("l", "v", "prev", "d"), k)) for k in kp],
        "cand": [{"pos": p, "kw": k.strip(), "impr": int(i), "clk": int(c)} for p, k, i, c in cand][:5],
        "goals": [{"l": l, "v": int(v.replace(",", "")), "max": int(x)} for l, v, x in goals],
        "updated": re.search(r"最終更新 ([\d\- :]+)", st).group(1).strip()}

# 記事別人気
a = get("http://127.0.0.1:4306/articles.html")
D, _ = json.JSONDecoder().raw_decode(a[a.index("const D=") + 8:])
arts = sorted(D["articles"], key=lambda x: -(x.get("impr_per_day") or 0))
props = json.load(open(H + "/affiliate-kit/factory/seo/dashboard/proposals.json", encoding="utf-8"))
art = {"fetched": D["fetched_at"], "range": D["range_28"],
       "impr": sum(x.get("impressions_28") or 0 for x in D["articles"]),
       "clk": sum(x.get("clicks_28") or 0 for x in D["articles"]),
       "count": len(D["articles"]),
       "top": [{"title": x["title"], "thumb": x.get("thumb"), "type": x.get("type"), "kind": x.get("kind"),
                "ipd": x.get("impr_per_day"), "impr": x.get("impressions_28"), "clk": x.get("clicks_28")} for x in arts[:8]],
       "pending": [{k: p.get(k) for k in ("rule", "type", "query", "title", "evidence", "todo", "impr")}
                   for p in props if not p.get("ledgered") or p.get("mine")]}

data = {"mail": {"gen": gen, "items": mail}, "rank": rank, "articles": art}
open(OUT, "w", encoding="utf-8").write("window.D=" + json.dumps(data, ensure_ascii=False) + ";\n")
print({k: len(v) for k, v in {"mail": mail, "rank": rank["pending"], "articles": art["pending"]}.items()},
      "kpis", len(kp), "cand", len(rank["cand"]), "goals", len(rank["goals"]))
