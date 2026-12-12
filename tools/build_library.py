#!/usr/bin/env python3
"""
Rebuilds assets/data/library.json from the PDFs in pdfs/ . Run it after adding, renaming or deleting PDFs.

  pdfs/<paper-code>/<category>/<file>.pdf
      paper-code : aa, pm, fm, tx, ... or any NEW code you invent (a new subject appears automatically)
      category   : study-material | revision-notes | practice-questions | mock-exams
                   (a PDF placed directly in pdfs/<code>/ is treated as study-material)

Titles, descriptions and tags you edit in library.json are kept. New files get a title from the file name.
Optional extras:  pdfs/<code>/subject.json  ->  {"name": "Business Law", "topics": ["Contract", "Company law"]}
Needs Python 3.8+. Page counts use `pypdf` (pip install pypdf) or `pdfinfo`; thumbnails use `pdftoppm` (poppler) if installed.
"""
import json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDFS = os.path.join(ROOT, 'pdfs')
LIBF = os.path.join(ROOT, 'assets', 'data', 'library.json')
CATS = {'study-material': 'Study Material', 'revision-notes': 'Revision Notes', 'practice-questions': 'Practice Questions', 'mock-exams': 'Mock Exams'}
ACCA = {'bt': 'Business and Technology (BT)', 'ma': 'Management Accounting (MA)', 'fa': 'Financial Accounting (FA)', 'lw': 'Corporate and Business Law (LW)',
        'pm': 'Performance Management (PM)', 'tx': 'Taxation (TX)', 'fr': 'Financial Reporting (FR)', 'aa': 'Audit and Assurance (AA)', 'fm': 'Financial Management (FM)',
        'sbl': 'Strategic Business Leader (SBL)', 'sbr': 'Strategic Business Reporting (SBR)', 'afm': 'Advanced Financial Management (AFM)',
        'apm': 'Advanced Performance Management (APM)', 'atx': 'Advanced Taxation (ATX)', 'aaa': 'Advanced Audit and Assurance (AAA)'}
LIMIT = 100 * 1024 * 1024   # GitHub rejects files of 100 MB or more


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-') or 'file'


def page_count(path):
    try:
        from pypdf import PdfReader
        return len(PdfReader(path).pages)
    except Exception:
        pass
    if shutil.which('pdfinfo'):
        out = subprocess.run(['pdfinfo', path], capture_output=True, text=True).stdout
        m = re.search(r'Pages:\s+(\d+)', out)
        if m:
            return int(m.group(1))
    return 0


def make_thumb(path, out_base):
    if not shutil.which('pdftoppm'):
        return False
    r = subprocess.run(['pdftoppm', '-r', '36', '-f', '1', '-l', '1', '-jpeg', '-jpegopt', 'quality=70', '-singlefile', path, out_base], capture_output=True)
    return r.returncode == 0


def main():
    old = {}
    if os.path.isfile(LIBF):
        with open(LIBF, encoding='utf-8') as f:
            old = json.load(f)
    by_file = {d['file']: d for d in old.get('documents', [])}
    os.makedirs(os.path.join(PDFS, 'thumbs'), exist_ok=True)
    docs, subjects, extra, problems = [], dict(old.get('subjects', {})), [], []
    old_extra = {e['code'].lower(): e for e in old.get('extra', [])}
    for code in sorted(os.listdir(PDFS)):
        cdir = os.path.join(PDFS, code)
        if code == 'thumbs' or not os.path.isdir(cdir) or code.startswith('.'):
            continue
        code_l = code.lower()
        meta = {}
        mf = os.path.join(cdir, 'subject.json')
        if os.path.isfile(mf):
            with open(mf, encoding='utf-8') as f:
                meta = json.load(f)
        if code_l in ACCA:
            subjects[code_l] = ACCA[code_l]
        else:
            prev = old_extra.get(code_l, {})
            extra.append({'code': code_l, 'name': meta.get('name') or prev.get('name') or code.upper(), 'topics': meta.get('topics') or prev.get('topics') or []})
            subjects[code_l] = extra[-1]['name']
        for dirpath, _, files in os.walk(cdir):
            for fn in sorted(files):
                if not fn.lower().endswith('.pdf'):
                    continue
                full = os.path.join(dirpath, fn)
                rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
                parts = os.path.relpath(full, cdir).replace(os.sep, '/').split('/')
                prev = by_file.get(rel, {})
                cat = prev.get('cat') or (parts[0] if len(parts) > 1 and parts[0] in CATS else 'study-material')
                size = os.path.getsize(full)
                if size >= LIMIT:
                    problems.append('%s is %.0f MB: GitHub rejects files of 100 MB or more. Split it, e.g. qpdf in.pdf --pages . 1-300 -- part1.pdf' % (rel, size / 1048576))
                did = prev.get('id') or '%s-%s' % (code_l, slug(os.path.splitext(fn)[0]))
                thumb = prev.get('thumb') or 'pdfs/thumbs/%s.jpg' % did
                if not os.path.isfile(os.path.join(ROOT, thumb)):
                    make_thumb(full, os.path.join(ROOT, thumb[:-4]))
                if not os.path.isfile(os.path.join(ROOT, thumb)):
                    thumb = ''
                pages = prev.get('pages') if prev.get('size') == size and prev.get('pages') else page_count(full)
                docs.append({'id': did, 'subject': code_l, 'title': prev.get('title') or re.sub(r'\s+', ' ', os.path.splitext(fn)[0].replace('_', ' ')).strip(),
                             'desc': prev.get('desc', ''), 'cat': cat, 'group': CATS[cat], 'file': rel, 'pages': pages, 'size': size, 'thumb': thumb, 'tags': prev.get('tags', '')})
    ids = [d['id'] for d in docs]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        sys.exit('Duplicate ids: %s. Rename the files.' % ', '.join(sorted(dup)))
    keep = {c: subjects[c] for c in {d['subject'] for d in docs} | set(ACCA) & set(old.get('subjects', {}))}
    lib = {'subjects': keep, 'extra': extra, 'documents': docs}
    with open(LIBF, 'w', encoding='utf-8') as f:
        json.dump(lib, f, indent=1, ensure_ascii=False)
    print('library.json updated: %d PDFs in %d subjects (%d new-style subjects).' % (len(docs), len({d['subject'] for d in docs}), len(extra)))
    for p in problems:
        print('WARNING:', p)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
