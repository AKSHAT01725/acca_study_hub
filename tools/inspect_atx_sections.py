import pdfplumber

pdf = "ATX_Exam_Kit.pdf"

terms = [
    "PRACTICE QUESTIONS – SECTION A",
    "PRACTICE QUESTIONS - SECTION A",
    "PRACTICE QUESTIONS – SECTION B",
    "PRACTICE QUESTIONS - SECTION B",
    "ANSWERS TO PRACTICE QUESTIONS – SECTION A",
    "ANSWERS TO PRACTICE QUESTIONS - SECTION A",
    "ANSWERS TO PRACTICE QUESTIONS – SECTION B",
    "ANSWERS TO PRACTICE QUESTIONS - SECTION B"
]

with pdfplumber.open(pdf) as doc:
    for i, page in enumerate(doc.pages):
        text = page.extract_text() or ""
        upper = text.upper()
        for term in terms:
            if term in upper:
                print(f"\nPDF PAGE {i+1}: {term}")
                print(text[:1000])
