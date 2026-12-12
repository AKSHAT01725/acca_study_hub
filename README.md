# ACCA Study Hub: static website for GitHub Pages

Independent student support platform • Not an ACCA authorised partner.

Pure **HTML + CSS + JavaScript** front end with a **Firebase** back end (login, saved progress, usage time, admin page). **Read `SETUP_FIREBASE.md` first.** No PHP and no server of your own. It runs on **GitHub Pages**
(or Netlify, Cloudflare Pages, any static host) exactly as it is.

## What is inside

| Feature | Details |
|---|---|
| Sign up / log in / forgot password | Firebase email + password; reset link by email; progress and AA practice saved in the cloud; `admin.html` shows students and daily usage |
| 15 ACCA papers | Knowledge, Skills and Strategic Professional rows with flip cards |
| Subject workspace | Syllabus topics with a saved progress bar |
| **AA Exam Practice** | 314 objective-test questions, 77 written scenarios, mocks, scoreboard, study planner (`practice/aa.html`) |
| **PDF libraries (58 PDFs)** | AA (33), PM (11), FM (14), grouped into *Study Notes* and *Smart Revision*, with search, filters and thumbnails |
| **Fast PDF viewer** | PDF.js with HTTP range requests: the first page appears without downloading the file, only nearby pages are drawn. Zoom, fit width/page, page jump, search (text PDFs), full screen, print, download, resume last page |
| Add PDFs / new subjects | Drop PDFs in a folder, run one script. No code changes (see below) |

## Put it on GitHub Pages (about 15 minutes)

1. Create a GitHub account and a new repository, e.g. `acca-study-hub` (**read the privacy note below first**).
2. Unzip this package. **Do not use the browser "upload files" button**: it rejects files over 25 MB and some PDFs are 26–37 MB. Use Git or GitHub Desktop:
   ```bash
   cd acca-study-hub-folder
   git init
   git add .
   git commit -m "ACCA Study Hub"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/acca-study-hub.git
   git push -u origin main
   ```
   The folder is about 520 MB. If the first push is interrupted, run `git push` again. (GitHub Desktop: *File → Add local repository → Publish repository*.)
3. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save.**
4. After a minute your site is live at `https://YOUR-NAME.github.io/acca-study-hub/`.
5. Optional: set your own contact e-mail for the "Ask a doubt" button in `assets/data/config.json` (`"support_email": "you@example.com"`).

Do **not** use Git LFS for the PDFs (GitHub Pages does not serve LFS files). No file here is near GitHub's 100 MB limit (largest 37.5 MB).

## Add more PDFs or a brand-new subject

```
pdfs/<paper-code>/<category>/<file>.pdf
   paper-code : aa, pm, fm, tx, bt, ...  or ANY new code (e.g. biz)
   category   : study-material | revision-notes | practice-questions | mock-exams
```
1. Copy the PDFs into the folder (create it if it does not exist). A PDF placed directly in `pdfs/<code>/` counts as study material.
2. For a new subject (not one of the 15 ACCA papers) add `pdfs/<code>/subject.json`: `{"name": "Business Law", "topics": ["Contract", "Company law"]}`. It then appears in a "More subjects" row automatically.
3. Run `python tools/build_library.py` (Python 3.8+; `pip install pypdf` for page counts; `poppler` gives thumbnails). It rewrites `assets/data/library.json` and keeps any titles/descriptions you edited.
4. `git add . && git commit -m "Add PDFs" && git push`.

Files of 100 MB or more are rejected by GitHub; the script warns you and prints a `qpdf` command to split them.
Mapping: *Study Notes* = study-material + practice-questions; *Smart Revision* = revision-notes + mock-exams.

## Test on your own computer

```bash
python tools/serve.py 8000      # then open http://localhost:8000
```
(`python -m http.server` has no byte-range support, so big PDFs would load slowly. `tools/serve.py` does.)

## Folder structure

```
index.html            app (login, 15 papers, subject workspace, PDF libraries)
viewer.html           PDF viewer page
practice/aa.html      AA exam practice engine
assets/css, js, img   styles, scripts, logos
assets/vendor/pdfjs   PDF.js (Apache-2.0) bundled: no CDN dependency for PDFs
assets/data           library.json (all PDFs), config.json
pdfs/<code>/…         the PDF files and pdfs/thumbs (thumbnails)
tools/                build_library.py, serve.py
docs/                 library manifest and notes
404.html, .nojekyll   GitHub Pages helpers
```

## Limits you must know (honest)

* **(Old note, now replaced by Firebase accounts, see SETUP_FIREBASE.md.)** Accounts were local to each browser. GitHub Pages cannot run a server, so sign-up data (with hashed passwords) lives in the student's own browser: no sync between devices, no admin list of students, and clearing the browser data removes the account. It is a convenience login, **not security**.
* **Privacy of the PDFs:** anyone who knows or guesses a PDF address can open it, logged in or not. A public repository makes the whole library public and downloadable. GitHub Pages from a *private* repository needs a paid GitHub plan. If you need real access control, use a server-based host with real accounts (the earlier PHP/MySQL package does that).
* **Copyright:** the Kaplan, BPP and ACCA kits, study texts and mock papers belong to their publishers. Only publish material you have the right to share.
* Scanned books have no text layer, so searching inside them is not possible (they still open and zoom normally).
* Progress and practice results are stored per browser (`localStorage`). The old tutor Google-Sheet sync and cloud sign-in were removed.
* Large books are split into parts (e.g. FM Study Text = 6 parts) to stay well under GitHub's file-size limits.

See `docs/LIBRARY_MANIFEST.md` for the list of documents, what was excluded, and the branding clean-up.
