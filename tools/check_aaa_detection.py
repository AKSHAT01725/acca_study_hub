import pdfplumber, re
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
sections = [
    ("A questions", 24, 95, 1, 17),
    ("B questions", 96, 197, 18, 68),
    ("Specimen questions", 772, 781, 1, 3),
]
for name, start, end, first, last in sections:
    prev = first - 1
    found = []
    for no in range(start, end + 1):
        page = p.pages[no - 1]
        for l in page.extract_text_lines():
            t = l["text"].strip()
            if not (45 < l["top"] < page.height - 40) or "KAPLAN" in t:
                continue
            m = re.match(r'^(\d{1,3})(?:\s+(.*))?$', t)
            if m and l["x0"] < 130:
                v = int(m[1])
                if prev < v <= last:
                    prev = v
                    found.append((v, no, t[:100]))
    print("\n" + name, "FOUND", len(found), "EXPECTED", last-first+1)
    for item in found:
        print(item)
p.close()
