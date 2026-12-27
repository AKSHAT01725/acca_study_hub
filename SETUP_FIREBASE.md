# Firebase setup (do once)

Project: `aa-exam-practice`  (config is already in `assets/js/firebase-config.js`)

1. **Authentication** → Get started → Sign-in method → enable **Email/Password**.
2. **Authentication → Settings → Authorized domains** → add `YOUR-NAME.github.io` (and your own domain later). `localhost` is there already.
3. **Firestore Database** → Create database (production mode, region e.g. `asia-south1`).
4. **Firestore → Rules** → paste the whole content of `firestore.rules` → **Publish**. (Phase 2 added rules for `submissions` and `results`, so publish this file again.)
5. **Make an admin** (once per admin):
   1. The person signs up normally on the website, then logs out.
   2. Firebase console → Authentication → Users → copy their **User UID**.
   3. Firestore → Start collection `admins` → Document ID = that UID → add any one field (e.g. `ok` = true) → Save.
   4. They log in again: an **Admin** button appears at the top, opening `admin.html`.
6. Push the folder to GitHub and test with 2 dummy students.

Notes
- Students log in with email + password. "Forgot password" sends a reset email from Firebase.
- Practice answers, topic ticks and usage time are saved in Firestore, so they stay after logout/login and on any device.
- Usage time counts only while the site is open, visible and the student is interacting (idle after 60 s stops counting).

## Section B marking (phase 2)
- Student writes a Section B answer and presses **Submit to tutor**. It is saved in Firestore (`submissions`); students cannot read it back.
- Admin page → **Marking** tab → open a submission → enter marks per part, feedback → **Save marks**, then **Save & release** (or **Release all marked**).
- Only after release does the student see marks, feedback and the model answer (the page checks every minute, or the student presses "Check for marks").
- **Withdraw release** hides the marks again. Saving new marks also withdraws the release, so release again.
- Admin → Students → click a student to see mocks, practice summary, Section B and daily usage.
- Section A (MCQ) mock scores still show to the student straight away. Timed mocks with release come in phase 3.

## Timed mock exams (phase 3)
One-time setup (everything stays on the FREE Spark plan; no Storage and no Blaze needed):
1. **Firestore → Rules**: paste the new `firestore.rules` again → Publish.
2. Make sure your admin account is in the `admins` collection.
3. Mock PDFs must be **10 MB or smaller** (compress big scans first). They are stored inside Firestore and are private.

Using it (Admin → **Timed mocks**):
- **New mock**: subject code (AA, PM, FM…), title, window opens/closes, duration in minutes, number of objective questions + answer key, written answer boxes + max marks, and the question paper PDF.
- When a student opens that subject while the window is open, a popup asks “Do you want to give this mock now?”. The paper is private: it can be read only after the student presses Start and only inside the window.
- The timer is checked by Firebase's server clock (rules), not the student's device. Answers autosave every few seconds. When time ends the mock closes itself and answers are saved; any save after time + 20 s is refused by the server.
- Click a mock → see every attempt. Objective questions are auto-marked from your key. Enter marks for written answers, then **Save & release** (or **Mark & release all ready**). Students see marks only after release.
- Unpublish (untick “Visible to students”) to hide a mock. **Edit / reschedule** changes times; students who already started keep their own deadline = min(start + duration, window close).

Limits to know: a student could photograph the screen; the site only makes copying harder (no download/print/right-click on the paper).

## Update 4 (mock area, worksheet, delete)
- **Firestore → Rules**: paste `firestore.rules` again and publish (it adds permission for admins to delete mock attempts).
- **Live Mocks** is now a tile inside every subject. All admin-scheduled mocks are listed there only. The subject tile shows "1 open now" and the start popup still appears when a mock is open.
- **Admin → Timed mocks → New mock**: the subject is now a dropdown of the 15 papers. The written part is a **worksheet**: add as many requirements as you need ("Requirement (a)", marks, optional question text). Each becomes its own answer box for the student, with a word count and a “Focus worksheet” button for a wider writing area. Marking is per requirement.
- **Delete mock**: open a mock → **Delete mock** → type DELETE. Tick the box to also remove all students' answers, marks and results. Old mocks created before this update still work (they show as “Written answer 1, 2…”).

## Update (Dec 23): unlock, Mock Exams, My Performance, adjustable split, detailed results
1. **Publish the new `firestore.rules`** (Firebase console → Firestore → Rules → paste → Publish). Required for unlock, practice and paper access after the window.
2. Replace the changed code files on GitHub (list in the delivery note). `assets/vendor/cloud.bundle.js` was rebuilt.
3. Marks released BEFORE this update have no per-answer detail. In Admin → mock → open the attempt → "Withdraw release" → "Save & release" again to give the student the full answer-by-answer view.
4. Per-mock switch "show under Mock Exams after the window closes" is in Edit mock (on by default, also for old mocks).

## Update (Dec 26): new admin panel
1. Publish the new `firestore.rules` (adds Suspend, Ban and Delete support; admins can delete usage records).
2. Suspend / Ban block the student at login and at the next page load, and stop their saves. Unsuspend / Unban restores access.
3. Delete removes the student's progress, usage, mock attempts, answers and marks. The Firebase login itself can only be removed in Firebase Console, Authentication, Users. Until you do, the email stays registered but the account is blocked as "deleted".

## Update (Dec 26): footer, About and legal pages
New pages: about-us, independence-disclaimer, terms, privacy, cookies, copyright, content-removal, contact, faq (all `.html`), plus `sitemap.xml` and `robots.txt`.
The footer lives in `assets/js/footer.js`. To change the support email, edit `CONTACT_EMAIL` at the top of that file and re-run nothing else: the legal pages call the same address, so also search the .html files for `info.accastudyhub@gmail.com` and replace it.
Student-only footer links (Practice Questions, Mock Examinations, Student Dashboard, level shortcuts) show only when a student is logged in.
The legal texts are templates. Have them reviewed by a lawyer before relying on them.

## Update (Dec 27): admin sections, doubts, settings
New admin sections: Doubts, Banned students, Subjects, Analytics, Settings, plus "Add student" on the Students page.
New student feature: "Ask a Doubt" tile on every subject page, and an optional announcement banner.
You MUST publish the new `firestore.rules` (new collections: `doubts`, `settings`; admins may now create student profiles; sign-ups can be switched off).
Add student uses a second Firebase app instance so the admin stays logged in. Email/password sign-in must be enabled (it already is).
