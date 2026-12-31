import pdfplumber
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for n in range(24, 96):
    page = p.pages[n - 1]
    for x in page.extract_text_lines():
        t = x["text"].strip()
        if 45 < x["top"] < page.height - 40 and x["x0"] < 150:
            if any(word in t.upper() for word in ["GROUP", "CO ", "LIMITED", "PLC", "LLP"]):
                print("PAGE", n, "x", round(x["x0"]), "y", round(x["top"]), repr(t[:150]))
p.close()
