import pdfplumber
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for start, end, name in [(198, 439, "A answers"), (440, 771, "B answers"), (782, 807, "Specimen answers")]:
    print("\n---", name, "---")
    for no in range(start, end + 1):
        page = p.pages[no-1]
        for l in page.extract_text_lines():
            t = l["text"].strip()
            if 45 < l["top"] < page.height-40 and l["x0"] < 130:
                if "ANSWER" in t.upper() or "WALK IN THE FOOTSTEPS" in t.upper():
                    print(no, round(l["x0"]), round(l["top"]), repr(t[:130]))
p.close()
