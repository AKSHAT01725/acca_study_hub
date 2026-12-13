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
