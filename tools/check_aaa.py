import pdfplumber

p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
off = 23
ranges = [
    ("A questions", 1, 72, 1, 17),
    ("A answers", 175, 416, 1, 17),
    ("B questions", 73, 174, 18, 68),
    ("B answers", 417, 748, 18, 68),
    ("Specimen questions", 749, 758, 1, 3),
    ("Specimen answers", 759, 784, 1, 3),
]

for name, a, b, first, last in ranges:
    prev = first - 1
    found = []
    for no in range(a + off, b + off + 1):
        page = p.pages[no - 1]
        for line in page.extract_text_lines():
            t = line["text"].strip()
            parts = t.split(maxsplit=1)
            if (45 < line["top"] < page.height - 40
                and "KAPLAN" not in t
                and parts and parts[0].isdigit()
                and line["x0"] < 130):
                v = int(parts[0])
                if prev < v <= last:
                    found.append(v)
                    prev = v
    print(name, "count:", len(found), "numbers:", found)

p.close()
