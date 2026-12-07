#!/usr/bin/env python3
"""Writes data/digest.md: the items first seen in the last 24 hours, ready to paste or send
as a newsletter issue. It does not send anything."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
d = Path(__file__).resolve().parent.parent / "data"
cut = (datetime.now(timezone.utc) - timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ")
def sec(name, title, n):
    items = [i for i in json.loads((d / name).read_text())["items"] if i.get("first_seen", i["date"]) >= cut][:n]
    if not items: return ""
    out = ["## " + title, ""]
    for i in items:
        out.append("- [%s](%s) (%s)" % (i["title"].replace("[", "(").replace("]", ")"), i["url"], i["source"]))
        if i.get("blurb") and name == "research.json": out.append("  " + i["blurb"])
    return "\n".join(out) + "\n"
body = sec("research.json", "New research", 10) + "\n" + sec("news.json", "In the news", 10)
body += "\n---\nCurated links, not medical advice. Please consult a qualified doctor about your health.\n"
if not (sec("research.json", "x", 1) or sec("news.json", "x", 1)):
    body = "No new items in the last 24 hours. Skip today's issue.\n"
(d / "digest.md").write_text(body)
print(body)
