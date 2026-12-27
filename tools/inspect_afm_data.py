import re, json
from html.parser import HTMLParser

class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capture = False
        self.data = ""
    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("id") == "kit":
            self.capture = True
    def handle_endtag(self, tag):
        if tag == "script" and self.capture:
            self.capture = False
    def handle_data(self, data):
        if self.capture:
            self.data += data

p = Parser()
with open("../practice/afm.html", encoding="utf-8") as f:
    for line in f:
        p.feed(line)

print("Embedded data length:", len(p.data))
data = json.loads(p.data)
print("Objective questions:", len(data.get("questions", [])))
print("Written questions:", len(data.get("b", [])))

for q in data.get("b", [])[:5]:
    print(q.get("n"), q.get("title"), "Blocks:", len(q.get("blocks", [])), "Answers:", len(q.get("answer", [])))

print("\nLast written question:")
if data.get("b"):
    q = data["b"][-1]
    print(q.get("n"), q.get("title"))
