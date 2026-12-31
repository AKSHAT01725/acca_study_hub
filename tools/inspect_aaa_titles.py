import pdfplumber
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for n in range(24, 96):
    page = p.pages[n-1]
    for x in page.extract_text_lines():
        t = x["text"].strip()
        if 45 < x["top"] < page.height-40 and x["x0"] < 100:
            parts = t.split(maxsplit=1)
            if len(parts) == 2 and parts[0].isdigit() and len(parts[0]) <= 2:
                print(n, round(x["x0"]), repr(t[:120]))
p.close()
