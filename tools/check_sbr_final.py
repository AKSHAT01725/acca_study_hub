import pdfplumber

p = pdfplumber.open("SBR_Exam_Kit.pdf")

for n in [26, 27, 106, 107, 108, 109, 176, 177, 178, 179, 642, 643, 644]:
    print(f"\n--- PDF PAGE {n} ---")
    print((p.pages[n-1].extract_text() or "")[:1300])
