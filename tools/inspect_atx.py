import pdfplumber

pdf = "ATX_Exam_Kit.pdf"

with pdfplumber.open(pdf) as doc:
    print("Total PDF pages:", len(doc.pages))
    for i in range(min(12, len(doc.pages))):
        text = doc.pages[i].extract_text() or ""
        print(f"\n--- PDF PAGE {i+1} ---")
        print(text[:1200])

