import json, re, pdfplumber

cfg = json.load(open("afm.json", encoding="utf-8-sig"))
pdf = pdfplumber.open(cfg["pdf"])
OFF = cfg["page_offset"]

def cut(pages, first, last):
    found = {}
    prev = first - 1

    for no in range(pages[0] + OFF, pages[1] + OFF + 1):
        p = pdf.pages[no - 1]

        ls = [
            l for l in p.extract_text_lines()
            if 45 < l["top"] < p.height - 40
            and "KAPLAN" not in l["text"]
        ]

        for l in ls:
            t = l["text"].strip()
            m = re.match(r'^(\d{1,3})(?:\s+(.*))?$', t)

            if m and l["x0"] < 130:
                v, rest = int(m[1]), m[2] or ""
                header = (
                    prev < v <= min(prev + 1, last)
                    and re.match(r'[A-Z]{2}', rest)
                )

                if header:
                    found[v] = t
                    prev = v

        p.flush_cache()

    return found

total = 0

for sec in cfg["sections"]:
    q = cut(sec["question_pages"], sec["first"], sec["last"])
    a = cut(sec["answer_pages"], sec["first"], sec["last"])

    expected = list(range(sec["first"], sec["last"] + 1))
    missing_q = [n for n in expected if n not in q]
    missing_a = [n for n in expected if n not in a]

    print("\n" + sec["name"])
    print("Question headings detected:", len(q), "/", len(expected))
    print("Answer headings detected:", len(a), "/", len(expected))
    print("Missing questions:", missing_q)
    print("Missing answers:", missing_a)

    print("First question:", q.get(sec["first"]))
    print("Last question:", q.get(sec["last"]))
    print("First answer:", a.get(sec["first"]))
    print("Last answer:", a.get(sec["last"]))

    total += len(expected) - len(set(missing_q + missing_a))

pdf.close()
print("\nDiagnostic completed.")
