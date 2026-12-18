"""Stáhne titulky finančních novinek (RSS) a sazbu ČNB do data/*.json. Spouští GitHub Action každou hodinu.
Ukládá se jen titulek, zdroj, datum a odkaz na článek."""
import json, os, re, sys, urllib.request, html
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone
import xml.etree.ElementTree as ET

# (zdroj, adresa, jen titulky o osobních financích?)
FEEDS = [
    ("Měšec.cz", "https://www.mesec.cz/rss/clanky/", False),
    ("Peníze.cz", "https://www.penize.cz/rss", False),
    ("E15", "https://www.e15.cz/rss", True),
    ("ČT24", "https://ct24.ceskatelevize.cz/rss/ekonomika", True),
    ("iDNES", "https://servis.idnes.cz/rss.aspx?c=ekonomikah", True),
]
KEY = re.compile(r"sazb|inflac|hypot|úrok|čnb|penz|důchod|invest|akci|burz|kurz|korun|eur[ao ]|daň|danov|pojišt|spoř|mzd|bank|ceny|zdraž|nemovit|byt|úvěr|půjč|dluh|fond|zlat|bitcoin|ekonomik|hdp|rozpoč|dávk|příspěv", re.I)
REPO = ["https://www.cnb.cz/cs/casto-kladene-dotazy/.galleries/vyvoj_repo_historie.txt",
        "https://www.cnb.cz/cs/faq/.galleries/vyvoj_repo_historie.txt"]
UA = {"User-Agent": "Mozilla/5.0 (compatible; ovb-kontakty-data/1.0)"}

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read()

def text(el, *names):
    for n in names:
        x = el.find(n)
        if x is not None:
            return (x.text or x.get("href") or "").strip()
    return ""

def parse_date(s):
    try:
        return parsedate_to_datetime(s).astimezone(timezone.utc)
    except Exception:
        try:
            return datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone(timezone.utc)
        except Exception:
            return None

os.makedirs("data", exist_ok=True)
items, ok = [], set()
for src, url, filt in FEEDS:
    if src in ok:
        continue
    try:
        root = ET.fromstring(get(url))
    except Exception as e:
        print("FEED FAIL", url, e)
        continue
    ns = "{http://www.w3.org/2005/Atom}"
    entries = root.findall(".//item") or root.findall(f".//{ns}entry")
    n = 0
    for it in entries[:15]:
        t = text(it, "title", f"{ns}title")
        link = text(it, "link", f"{ns}link")
        if not link:
            l = it.find(f"{ns}link")
            link = l.get("href") if l is not None else ""
        d = parse_date(text(it, "pubDate", f"{ns}updated", f"{ns}published", "{http://purl.org/dc/elements/1.1/}date"))
        if not t or not link.startswith("http"):
            continue
        t = html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
        if filt and not KEY.search(t):
            continue
        items.append({"t": t[:200], "src": src, "url": link, "d": d.strftime("%Y-%m-%d") if d else "", "ts": d.timestamp() if d else 0})
        n += 1
    print("FEED OK", url, n)
    if n:
        ok.add(src)

items.sort(key=lambda x: -x["ts"])
seen, out, per = set(), [], {}
for x in items:
    k = x["t"].lower()
    if k in seen or per.get(x["src"], 0) >= 8:
        continue
    per[x["src"]] = per.get(x["src"], 0) + 1
    seen.add(k)
    x.pop("ts")
    out.append(x)
now = datetime.now(timezone.utc).isoformat(timespec="seconds")
if out:
    json.dump({"updated": now, "items": out[:30]}, open("data/news.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)

for url in REPO:
    try:
        raw = get(url).decode("utf-8", "replace")
    except Exception as e:
        print("REPO FAIL", url, e)
        continue
    rows = [l.split("|") for l in raw.splitlines() if re.match(r"^\d{8}\|", l.strip())]
    if not rows:
        print("REPO EMPTY", url)
        continue
    rows.sort(key=lambda r: r[0])
    d, v = rows[-1][0], rows[-1][1].strip().replace(",", ".")
    prev = rows[-2][1].strip().replace(",", ".") if len(rows) > 1 else v
    json.dump({"updated": now, "repo": float(v), "prev": float(prev), "since": f"{d[:4]}-{d[4:6]}-{d[6:]}"},
              open("data/cnb.json", "w", encoding="utf-8"), ensure_ascii=False)
    print("REPO OK", d, v)
    break

# Kurzy EUR a USD: oficiální kurz ČNB (denní kurz devizového trhu), dnešní a předchozí vyhlášený
from datetime import timedelta
FX = "https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt"
def fx_day(day=None):
    url = FX + (f"?date={day:%d.%m.%Y}" if day else "")
    raw = get(url).decode("utf-8", "replace").splitlines()
    m = re.match(r"(\d{2})\.(\d{2})\.(\d{4})", raw[0].strip())
    rates = {}
    for l in raw[2:]:
        p = l.split("|")
        if len(p) == 5:
            rates[p[3]] = float(p[4].replace(",", ".")) / float(p[2].replace(",", "."))
    return (f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else ""), rates
try:
    d1, r1 = fx_day()
    d0, r0 = d1, r1
    base = datetime.strptime(d1, "%Y-%m-%d") if d1 else datetime.now()
    for back in range(1, 8):
        d0, r0 = fx_day(base - timedelta(days=back))
        if d0 and d0 != d1:
            break
    if "EUR" in r1 and "USD" in r1:
        json.dump({"updated": now, "date": d1, "prevDate": d0,
                   "EUR": {"v": r1["EUR"], "prev": r0.get("EUR", r1["EUR"])},
                   "USD": {"v": r1["USD"], "prev": r0.get("USD", r1["USD"])}},
                  open("data/fx.json", "w", encoding="utf-8"), ensure_ascii=False)
        print("FX OK", d1, r1["EUR"], r1["USD"])
    else:
        print("FX EMPTY")
except Exception as e:
    print("FX FAIL", e)
