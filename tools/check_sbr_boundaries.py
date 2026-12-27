import pdfplumber

p = pdfplumber.open("SBR_Exam_Kit.pdf")

for n in [49, 50, 199, 200, 201, 202, 665, 666, 667]:
    print(f"\n--- PDF PAGE {n} ---")
    print((p.pages[n-1].extract_text() or "")[:1800])
