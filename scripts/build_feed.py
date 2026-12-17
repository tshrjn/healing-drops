#!/usr/bin/env python3
"""Daily feed builder for Healing Drops. Standard library only.
Writes data/news.json and data/research.json. Links, headlines, dates and
the first lines of abstracts only. No summaries are generated."""
import json, re, html, sys, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone
from pathlib import Path

UA = {"User-Agent": "Mozilla/5.0 (healing-drops feed builder)"}
MAX_NEWS, MAX_RESEARCH, BLURB = 60, 60, 280

def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def clean(s, n=BLURB):
    s = html.unescape(re.sub(r"<[^>]+>", "", html.unescape(s or "")))
    s = re.sub(r"\s+", " ", s).strip()
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "..."

def iso(dt):
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt = min(dt, datetime.now(timezone.utc))  # clamp future-dated issues
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def rss(url, source=None):
    root = ET.fromstring(get(url))
    out = []
    for it in root.iter("item"):
        title = clean(it.findtext("title"), 200)
        link = (it.findtext("link") or "").strip()
        try:
            d = iso(parsedate_to_datetime(it.findtext("pubDate")))
        except Exception:
            continue
        src = source
        s = it.find("source")
        if s is not None and s.text:
            src = s.text.strip()
            title = re.sub(r"\s+-\s+" + re.escape(src) + r"$", "", title)
        out.append({"title": title, "url": link, "source": src or "", "date": d,
                    "blurb": "" if s is not None else clean(it.findtext("description"))})
    return out

def safe(fn, *a):
    try:
        return fn(*a)
    except Exception as e:
        print("WARN", a[0][:70], e, file=sys.stderr)
        return []

TOPIC = re.compile(r"homeo?path|homoeo?path|homoeo|homeo", re.I)
BLOCK = re.compile(r"\b(arrest\w*|held for|molest\w*|rape\w*|assault\w*|harass\w*|police|crime|murder|mephedrone|narcotic\w*|drug bust|drug trafficking|drug seizure|court|high court|supreme court|verdict|lawsuit|bail|fir|seniority|admission\w*|counsel+ing|vacant seats?|cut-?off|neet|recruitment|vacanc\w*|registration|tender|quack\w*|pseudo-?scien\w*|debunk\w*|fraud\w*|scam\w*|fake|bogus|ban(ned)?|misinformation|unethical|dangerous|death|dies|died|killed|ima raises|allopathy|mbbs|bams|bums|bhms admissions?|protest\w*|strike|salary|pay scale|hc|police case|criminal case|court case|certified|seats?|intake|modern medicine|wholesale\w*|poison\w*|allopathic|practice to|call\s*:\s*\d+|view [A-Za-z0-9]{8,})\b", re.I)

def relevant(it):
    t = it["title"]
    if (it.get("source") or "").strip().lower() in ("legal 500", "european open science", "instagram", "facebook", "youtube", "justdial", "practo"):
        return False
    return bool(TOPIC.search(t)) and not BLOCK.search(t)

RBLOCK = re.compile(r"(^correction to|^erratum|letter to the editor|^response to|\bmisinformation\b|\babuses?\b|\bunethical\b|\bregulat(ion|ory|ing|ed)\b|\blegal\b|\blegislat\w*|\bpolic(y|ies)\b|\blaw\b|\blaws\b|\bquack\w*|\bpseudo-?scien\w*|\bdebunk\w*|\bfraud\w*|\bstakeholder\w*|public health system|\bintegration\b|\bgovernance\b|\bethic\w*|traditional and complementary|\breimburse\w*|\binsurance\b|national health|health ?care system)", re.I)

def research_ok(it):
    if not TOPIC.search(it["title"] + " " + it["blurb"]):
        return False
    return not RBLOCK.search(it["title"])

def news():
    items = []
    for q in ("homeopathy", "homoeopathy OR homeopathic"):
        u = "https://news.google.com/rss/search?" + urllib.parse.urlencode(
            {"q": q + " when:7d", "hl": "en-IN", "gl": "IN", "ceid": "IN:en"})
        items += safe(rss, u)
    items += safe(rss, "https://hpathy.com/feed/", "Hpathy")
    return [i for i in items if relevant(i)]

def pubmed():
    base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
    term = "(homeopathy[Title/Abstract] OR homoeopathy[Title/Abstract] OR homeopathic[Title/Abstract] OR homoeopathic[Title/Abstract])"
    ids = json.loads(get(base + "esearch.fcgi?" + urllib.parse.urlencode(
        {"db": "pubmed", "term": term, "retmax": 50, "sort": "date", "retmode": "json"})))["esearchresult"]["idlist"]
    if not ids:
        return []
    root = ET.fromstring(get(base + "efetch.fcgi?" + urllib.parse.urlencode(
        {"db": "pubmed", "id": ",".join(ids), "retmode": "xml"}), 40))
    out = []
    for a in root.iter("PubmedArticle"):
        pmid = (a.findtext(".//PMID") or "").strip()
        title_el = a.find(".//ArticleTitle")
        if not pmid.isdigit() or title_el is None:
            continue
        title = clean("".join(title_el.itertext()), 220)
        abst = " ".join("".join(t.itertext()) for t in a.iterfind(".//Abstract/AbstractText"))
        journal = a.findtext(".//Journal/Title") or "PubMed"
        d = None
        months = {"jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
                  "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12}
        for path in (".//ArticleDate", ".//PubDate", ".//DateCompleted"):
            e = a.find(path)
            yr_raw = (e.findtext("Year") or "").strip() if e is not None else ""
            if yr_raw.isdigit():
                yr = int(yr_raw)
                m_raw = (e.findtext("Month") or "1").strip()
                m = int(m_raw) if m_raw.isdigit() else months.get(m_raw[:3].lower(), 1)
                if not 1 <= m <= 12:
                    m = 1
                day_raw = (e.findtext("Day") or "1").strip()
                day = int(day_raw) if day_raw.isdigit() else 1
                try:
                    d = datetime(yr, m, day)
                except ValueError:
                    try:
                        d = datetime(yr, m, 1)
                    except ValueError:
                        d = None
                break
        if not d:
            continue
        out.append({"title": title, "url": "https://pubmed.ncbi.nlm.nih.gov/%s/" % pmid,
                    "source": journal, "date": iso(d), "blurb": clean(abst)})
    return out

def europepmc():
    q = '(TITLE_ABS:"homeopathy" OR TITLE_ABS:"homoeopathy" OR TITLE_ABS:"homeopathic" OR TITLE_ABS:"homoeopathic") AND (SRC:MED OR SRC:PPR)'
    u = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + urllib.parse.urlencode(
        {"query": q, "format": "json", "pageSize": 40, "sort": "P_PDATE_D desc", "resultType": "core"})
    out = []
    for r in json.loads(get(u, 40)).get("resultList", {}).get("result", []):
        pmid_val = str(r.get("pmid") or "").strip()
        if r.get("source") == "MED" and pmid_val.isdigit():
            url = "https://pubmed.ncbi.nlm.nih.gov/%s/" % pmid_val
        elif r.get("doi"):
            url = "https://doi.org/" + urllib.parse.quote(str(r["doi"]).strip(), safe="/:._-()")
        else:
            continue
        d = r.get("firstPublicationDate") or r.get("firstIndexDate")
        if not d:
            continue
        out.append({"title": clean(r.get("title"), 220), "url": url,
                    "source": r.get("journalTitle") or (r.get("journalInfo") or {}).get("journal", {}).get("title") or "Europe PMC",
                    "date": iso(datetime.fromisoformat(d[:10])),
                    "blurb": clean(r.get("abstractText"))})
    return out

def dedupe(items, cap):
    seen, out = set(), []
    for it in sorted(items, key=lambda x: x["date"], reverse=True):
        key = re.sub(r"\W+", "", it["title"].lower())[:80]
        if not key or key in seen or it["url"] in seen or not it["url"]:
            continue
        seen.add(key); seen.add(it["url"])
        out.append(it)
    return out[:cap]

def write(path, items, old):
    # keep history: merge with previous file so entries do not vanish between runs
    prev = json.loads(old.read_text()).get("items", []) if old.exists() else []
    prev = [i for i in prev if (relevant(i) if path == "news" else research_ok(i))]
    now = iso(datetime.now(timezone.utc))
    known = {i["url"]: i.get("first_seen") for i in prev}
    for i in items:
        i["first_seen"] = known.get(i["url"]) or now
    for i in prev:
        i.setdefault("first_seen", i.get("date"))
    merged = dedupe(items + prev, 400)
    old.write_text(json.dumps({"updated": iso(datetime.now(timezone.utc)), "items": merged},
                              ensure_ascii=False, indent=1) + "\n")
    print(path, len(merged))

if __name__ == "__main__":
    d = Path(__file__).resolve().parent.parent / "data"
    d.mkdir(exist_ok=True)
    n = news()
    r = [i for i in safe(lambda u: pubmed(), "pubmed") + safe(lambda u: europepmc(), "europepmc") if research_ok(i)]
    if n: write("news", n, d / "news.json")
    if r: write("research", r, d / "research.json")
    if not n and not r:
        sys.exit("no data fetched")
