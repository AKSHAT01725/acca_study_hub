import pdfplumber

with pdfplumber.open("ATX_Exam_Kit.pdf") as doc:
    for i, page in enumerate(doc.pages):
        text = page.extract_text() or ""
        lines = text.splitlines()

        for line in lines:
            upper = line.upper()
            if (
                "PRACTICE QUESTIONS – SECTION" in upper
                or "PRACTICE QUESTIONS - SECTION" in upper
                or "ANSWERS TO PRACTICE QUESTIONS – SECTION" in upper
                or "ANSWERS TO PRACTICE QUESTIONS - SECTION" in upper
            ):
                print(f"PDF PAGE {i+1}: {line.strip()}")
