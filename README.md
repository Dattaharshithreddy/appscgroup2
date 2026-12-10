# APPSC Group 2 - 60-day preparation app

An offline-first Android app (React + TypeScript, wrapped with Capacitor) for the APPSC Group-II examination. All progress stays on the phone. There is no account, no server and no API key in the app.

**Read `TASKS.md` first: it lists what is finished and what is still pending.** All 47 syllabus topics have a lesson and practice questions, and three previous-year papers are included. None of it has been reviewed by a subject expert yet.

## Get the APK
Every push to `main` runs `.github/workflows/android.yml`, which tests, builds and publishes a debug APK:

- Releases page -> **Latest debug build** -> `appsc-group2-debug.apk`
- or Actions -> latest run -> Artifacts

On the phone: download the file, open it, allow "install unknown apps" for your browser or file manager, then install.

## Build it yourself
```
npm ci
npm test            # validates content, runs unit tests
npm run build       # content bundle + type check + web build
npm run e2e         # browser test of the built app (needs Chrome and Playwright)
npx cap sync android
cd android && ./gradlew assembleDebug    # needs JDK 21 and the Android SDK
```

## Adding content
- Lesson: `content/lessons/<TOPIC>.md` with the sections `Simple, Detailed, Key facts, Compare, Mnemonics, Confusions, Traps, Current link, Quick sheet, Flashcards` (and optional `Chronology`, `Telugu`).
- Questions: `content/questions/<TOPIC>.txt`. One block per question: `@ concept`, the question, `* correct option`, three `- wrong option ~ why it is wrong`, `= explanation`.
- Current affairs: `content/ca/YYYY-MM.json`.
- Run `npm run content`. It refuses to build on a malformed question, a duplicate, or a missing section, and rewrites `docs/CONTENT_REPORT.md` and `content-dist/`. Installed apps download `content-dist/bundle.json` from this repository when the user checks for updates.

Rules the content follows: no question is labelled as a previous-year question unless it is imported from an official paper and key; every current-affairs entry carries its source and a confidence status; pending topics are shown as pending.
