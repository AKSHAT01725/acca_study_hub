NAVO SUBJECT ADD KARVA MATE
1. Ek vaar:  pip install pdfplumber
2. pm.json ni copy banavo (dakhla tarike fr.json) ane badlo:
   code, name, kit, pdf (PDF file nu naam/path)
   page_offset = PDF viewer no page number MINUS page par chhapelo number
   question_pages / answer_pages = page par chhapela numbers
   first / last = e section no pehlo ane chhello question (ke case) number
   expected = total individual questions (kit na index mathi ganvu)
   type: standalone (chhuta MCQ) | cases (case study) | written
3. Website ni copy (backup) rakho.
4. python add_subject.py "website-folder-path" fr.json
5. "NOT SAVED" aave to e list jovo, page range / numbers sudharo ane fari chalavo.
6. "SAVED" pachi local check karo, GitHub Desktop thi push karo.

LIMITS: Kaplan exam kit jeva layout mate banavelu chhe. Scanned (photo vali) PDF par nahi chale.
AA template tarike vaparay chhe, etle aa.html delete na karvu.
"expected" count sachu hoy to pan thoda questions ane answers aankh thi check karva.
