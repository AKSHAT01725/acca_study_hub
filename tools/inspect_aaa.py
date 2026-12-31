import pdfplumber
p = pdfplumber.open("tools/AAA_Exam_Kit.pdf")
for n in [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 200, 220, 240, 260, 280, 300, 320, 340, 360, 380, 400, 420, 440, 460, 480, 500, 520, 540, 560, 580, 600, 620, 640, 660, 680, 700, 720, 740]:
    page = p.pages[n - 1]
    lines = [x for x in page.extract_text_lines() if 45 < x["top"] < page.height - 40 and x["text"].strip()[:1].isdigit()]
    if lines:
        print("\nPDF PAGE", n)
        for x in lines[:5]:
            print("x=", round(x["x0"]), "y=", round(x["top"]), repr(x["text"][:100]))
p.close()
