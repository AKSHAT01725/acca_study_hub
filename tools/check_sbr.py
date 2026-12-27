import pdfplumber

p = pdfplumber.open("SBR_Exam_Kit.pdf")

for start, end in [(20, 30), (165, 180), (610, 635), (690, 700)]:
    for i in range(start - 1, end):
        text = p.pages[i].extract_text() or ""
        print(f"\n--- PDF PAGE {i+1} ---")
        print(text[:1000])

