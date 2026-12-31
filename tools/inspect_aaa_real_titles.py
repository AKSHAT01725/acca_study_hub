import pdfplumber
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for start, end, name in [(24, 95, "A"), (96, 197, "B")]:
    print("\n--- SECTION", name, "---")
    for no in range(start, end + 1):
        page = p.pages[no - 1]
        for l in page.extract_text_lines():
            t = l["text"].strip()
            if 45 < l["top"] < page.height - 40 and l["x0"] < 110:
                if "Walk in the footsteps" in t or any(x in t.upper() for x in ["HART", "MAGENTA", "HAMMER", "ENCORE", "BURTON & CO"]):
                    print(no, round(l["x0"]), round(l["top"]), repr(t[:140]))
p.close()
