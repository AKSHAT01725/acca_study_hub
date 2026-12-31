import pdfplumber, re
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for no in list(range(24, 96)) + list(range(96, 197)):
    page = p.pages[no-1]
    for l in page.extract_text_lines():
        t = l["text"].strip()
        if 45 < l["top"] < page.height-40 and l["x0"] < 110:
            m = re.match(r'^(\d{1,2})\s+(.+)$', t)
            if m and "KAPLAN" not in t and "Walk in the footsteps" not in t:
                print(no, round(l["x0"]), round(l["top"]), repr(t[:120]))
p.close()
