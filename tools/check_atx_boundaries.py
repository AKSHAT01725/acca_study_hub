import pdfplumber

pages = [47, 48, 49, 130, 131, 132, 133, 134,
         209, 210, 211, 212, 213,
         450, 451, 452, 453, 454,
         706, 707, 708, 709, 710, 719, 720, 721]

with pdfplumber.open("ATX_Exam_Kit.pdf") as doc:
    for n in pages:
        if n <= len(doc.pages):
            text = doc.pages[n-1].extract_text() or ""
            print(f"\n{'='*20} PDF PAGE {n} {'='*20}")
            print(text[:700])
