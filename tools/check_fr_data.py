import re, json

with open("../practice/fr.html", encoding="utf-8") as f:
    s = f.read()

match = re.search(r'<script id="kit" type="application/json">(.*?)</script>', s, re.S)
d = json.loads(match.group(1))

q = d.get("questions", [])
w = d.get("b", [])

print("Objective questions:", len(q))
print("Written questions:", len(w))
print("Objective image blocks:", sum("img" in b for x in q for b in x.get("stemBlocks", [])))
print("Written image blocks:", sum("img" in b for x in w for b in x.get("blocks", [])))
print("First objective question:", q[0].get("stemBlocks", [])[:2] if q else "None")
