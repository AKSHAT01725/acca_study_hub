#!/usr/bin/env python3
"""
ACCA Study Hub - PDF optimizer (run on YOUR computer, not on the server)

What it does to every PDF in the pdfs/ folder:
  1. Shrinks heavy scanned pages (re-compresses the page pictures at the same resolution)
  2. Adds a searchable / selectable text layer (OCR) to PDFs that are only pictures
  3. Prepares the file for fast opening on the web ("linearized")
Your originals are copied to a backup folder first, and a report (optimize_report.csv) is written.
You can stop it any time (Ctrl+C) and run it again: finished files are skipped.

Usage (from the website folder):
    python tools/optimize_pdfs.py                 # everything in pdfs/
    python tools/optimize_pdfs.py --dry-run       # only show what it WOULD do
    python tools/optimize_pdfs.py --only fm-fm    # only files whose name contains "fm-fm"
    python tools/optimize_pdfs.py --quality 70    # picture quality 40-90 (default 65; higher = bigger files)
    python tools/optimize_pdfs.py --no-ocr        # skip the text layer
    python tools/optimize_pdfs.py --no-shrink     # skip picture re-compression
"""
import argparse, csv, glob, io, json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path

def add_windows_paths():
    """Make Tesseract / Ghostscript findable on Windows even if the installer did not add them to PATH."""
    if os.name != 'nt':
        return
    cands = [r'C:\Program Files\Tesseract-OCR', r'C:\Program Files (x86)\Tesseract-OCR']
    cands += glob.glob(r'C:\Program Files\gs\gs*\bin') + glob.glob(r'C:\Program Files (x86)\gs\gs*\bin')
    for c in cands:
        if os.path.isdir(c) and c.lower() not in os.environ.get('PATH', '').lower():
            os.environ['PATH'] = c + os.pathsep + os.environ['PATH']

def need(module, pip_name=None):
    try:
        return __import__(module)
    except ImportError:
        sys.exit('Missing Python package "%s". Run:  pip install ocrmypdf pypdf pikepdf pillow' % (pip_name or module))

def human(n):
    return '%.1f MB' % (n / 1048576.0)

def has_text(path, pypdf):
    """True if the PDF already has selectable text (looks at up to 6 pages spread across the file)."""
    try:
        r = pypdf.PdfReader(str(path))
        n = len(r.pages)
        idx = sorted({min(n - 1, max(0, int(n * f))) for f in (0.1, 0.25, 0.4, 0.55, 0.7, 0.9)})
        good = 0
        for i in idx:
            try:
                t = (r.pages[i].extract_text() or '').strip()
            except Exception:
                t = ''
            if len(t) >= 40:
                good += 1
        return good >= max(1, int(len(idx) * 0.5 + 0.5))
    except Exception:
        return False

def shrink_images(src, dst, quality, pikepdf, Image):
    """Re-encode large JPEG page pictures. Same pixels / resolution, only lower JPEG quality."""
    pdf = pikepdf.open(src)
    seen, changed = set(), 0
    for page in pdf.pages:
        try:
            xo = page.Resources.get('/XObject')
        except Exception:
            xo = None
        if xo is None:
            continue
        for key in list(xo.keys()):
            obj = xo[key]
            if obj.get('/Subtype') != '/Image' or obj.objgen in seen:
                continue
            seen.add(obj.objgen)
            flt = obj.get('/Filter')
            if isinstance(flt, pikepdf.Array) and len(flt) == 1:
                flt = flt[0]
            if flt not in ('/DCTDecode', '/FlateDecode'):
                continue
            if obj.get('/ImageMask') or '/SMask' in obj or '/Mask' in obj:
                continue                                  # logos / transparent pictures: leave alone
            try:
                raw = obj.read_raw_bytes()
                if len(raw) < 60000:
                    continue
                if flt == '/DCTDecode':
                    im = Image.open(io.BytesIO(raw))
                else:
                    if int(obj.get('/BitsPerComponent', 8)) != 8:
                        continue
                    im = pikepdf.PdfImage(obj).as_pil_image()
                if im.mode not in ('RGB', 'L'):
                    continue
                buf = io.BytesIO()
                im.save(buf, 'JPEG', quality=quality, optimize=True)
                new = buf.getvalue()
                if len(new) < len(raw) * 0.9:
                    obj.write(new, filter=pikepdf.Name.DCTDecode)
                    for k in ('/DecodeParms', '/Decode'):
                        if k in obj:
                            del obj[k]
                    changed += 1
            except Exception:
                continue
    pdf.save(dst)
    pdf.close()
    return changed

def finalize(src, dst, pikepdf):
    """Linearize = 'fast web view': the first page can show before the whole file has downloaded."""
    pdf = pikepdf.open(src)
    pdf.save(dst, linearize=True)
    pdf.close()

def run_ocr(src, dst, jobs, lang):
    cmd = [sys.executable, '-m', 'ocrmypdf', '--skip-text', '--output-type', 'pdf', '--optimize', '1',
           '--jobs', str(jobs), '-l', lang, '--tesseract-timeout', '300', '--quiet', str(src), str(dst)]
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, (p.stderr or p.stdout or '').strip()[-400:]

def main():
    ap = argparse.ArgumentParser(description='Shrink, OCR and web-optimize the PDFs of the ACCA Study Hub')
    ap.add_argument('folder', nargs='?', default='pdfs')
    ap.add_argument('--backup', help='where originals are copied (default: a folder next to the website folder)')
    ap.add_argument('--quality', type=int, default=65)
    ap.add_argument('--lang', default='eng')
    ap.add_argument('--jobs', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument('--only', default='')
    ap.add_argument('--skip-ocr-names', default='handwritten,notes-by-jaimin', help='comma list: names containing these are not OCR-ed')
    ap.add_argument('--no-ocr', action='store_true')
    ap.add_argument('--no-shrink', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()

    add_windows_paths()
    pikepdf = need('pikepdf'); pypdf = need('pypdf'); PIL = need('PIL', 'pillow'); Image = PIL.Image
    if not a.no_ocr and not a.dry_run and not shutil.which('tesseract'):
        sys.exit('Tesseract (the OCR program) was not found. Install it (see OPTIMIZE_PDFS_WINDOWS.md), then open a NEW terminal window and try again.')

    root = Path(a.folder).resolve()
    if not root.is_dir():
        sys.exit('Folder not found: %s  (run this from the website folder)' % root)
    site = root.parent
    backup = Path(a.backup).resolve() if a.backup else site.parent / (site.name + '_pdf_backup')
    state_file = site / 'optimize_state.json'
    state = json.load(open(state_file)) if state_file.exists() else {}
    skip_names = [s.strip().lower() for s in a.skip_ocr_names.split(',') if s.strip()]

    files = sorted(p for p in root.rglob('*.pdf') if a.only.lower() in p.name.lower())
    print('Found %d PDF(s) in %s' % (len(files), root))
    print('Originals are backed up to: %s' % backup)
    rows, t_all = [], time.time()

    for n, f in enumerate(files, 1):
        rel = f.relative_to(root).as_posix()
        size0 = f.stat().st_size
        st = state.get(rel)
        if st and st.get('size_after') == size0 and not a.dry_run:
            print('[%d/%d] skip (already done)  %s' % (n, len(files), rel)); continue
        txt = has_text(f, pypdf)
        do_ocr = (not a.no_ocr) and (not txt) and not any(s in f.name.lower() for s in skip_names)
        plan = ['shrink pictures' if not a.no_shrink else '', 'OCR text layer' if do_ocr else ('(scan, OCR skipped)' if not txt else ''), 'fast web view']
        plan = ', '.join(x for x in plan if x)
        print('[%d/%d] %s  %s  | %s | %s' % (n, len(files), human(size0), rel, 'has text' if txt else 'NO TEXT (scan)', plan))
        if a.dry_run:
            rows.append([rel, human(size0), '', 'has text' if txt else 'scan', plan, 'dry-run']); continue

        t0 = time.time(); notes = []
        work = Path(tempfile.mkdtemp(prefix='accaopt_'))
        try:
            cur = f
            if not a.no_shrink:
                out = work / 'a.pdf'
                ch = shrink_images(cur, out, a.quality, pikepdf, Image)
                notes.append('%d pictures recompressed' % ch)
                cur = out
            if do_ocr:
                out = work / 'b.pdf'
                code, msg = run_ocr(cur, out, a.jobs, a.lang)
                if code in (0, 6) and out.exists():      # 6 = already had text on some pages
                    cur = out; notes.append('OCR done')
                else:
                    notes.append('OCR FAILED (%s)' % msg.replace('\n', ' ')[:160])
            final = work / 'c.pdf'
            finalize(cur, final, pikepdf)
            # safety checks before replacing the original
            a_pages = len(pikepdf.open(f).pages); b_pages = len(pikepdf.open(final).pages)
            if a_pages != b_pages:
                raise RuntimeError('page count changed (%d -> %d)' % (a_pages, b_pages))
            ocr_ok = any(x == 'OCR done' for x in notes)
            size1 = final.stat().st_size
            if size1 > size0 * 1.1 and not ocr_ok:
                notes.append('kept original (new file was bigger)'); status = 'unchanged'; size1 = size0
            else:
                bk = backup / rel
                bk.parent.mkdir(parents=True, exist_ok=True)
                if not bk.exists():
                    shutil.copy2(f, bk)
                tmp = f.with_suffix('.pdf.tmp')
                shutil.copyfile(final, tmp); os.replace(tmp, f)
                status = 'ok'
            state[rel] = {'size_before': size0, 'size_after': size1, 'ocr': ocr_ok, 'status': status}
            json.dump(state, open(state_file, 'w'), indent=1)
            print('        -> %s (%+.0f%%)  %s  [%.0fs]' % (human(size1), (size1 - size0) * 100.0 / size0, '; '.join(notes), time.time() - t0))
            rows.append([rel, human(size0), human(size1), 'has text' if txt else 'scan', '; '.join(notes), status])
        except KeyboardInterrupt:
            print('\nStopped. Run the same command again to continue.'); break
        except Exception as e:
            print('        !! problem: %s (original left untouched)' % e)
            rows.append([rel, human(size0), '', 'has text' if txt else 'scan', str(e), 'ERROR'])
        finally:
            shutil.rmtree(work, ignore_errors=True)

    rep = site / 'optimize_report.csv'
    with open(rep, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['file', 'before', 'after', 'type', 'notes', 'status']); w.writerows(rows)
    tot0 = sum(v['size_before'] for v in state.values()); tot1 = sum(v['size_after'] for v in state.values())
    print('\nDone in %.0f minutes. Report: %s' % ((time.time() - t_all) / 60, rep))
    if tot0:
        print('Total size of processed files: %s -> %s' % (human(tot0), human(tot1)))
    print('NEXT: run  python tools/build_library.py  then upload to GitHub (git add . / git commit / git push).')

if __name__ == '__main__':
    main()
