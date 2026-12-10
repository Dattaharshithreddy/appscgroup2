# Task checklist

Status on 2026-12-10. This file is the persistent list of what is done and what remains. Nothing pending is shown in the app as finished; the in-app Content audit and `docs/CONTENT_REPORT.md` are generated from the same data.

## Done and tested
- [x] Exam configuration with sources and verification level (`content/exam.json`) - secondary sources only
- [x] Syllabus mapped to 47 topics with Telugu titles (`content/syllabus.txt`) - wording from a secondary summary
- [x] Content pipeline with validation and report (`npm run content`)
- [x] Lessons with all sections, flashcards and Telugu glossary: H1, H2, G1, G3, S1, S3, M1, M2, M3, M4, CP1
- [x] 120 written practice questions with a reason for every wrong option: H1, H2, G1, G3, S1, S3, M1, CP1
- [x] Question generators with worked solutions: M2, M3, M4
- [x] Current affairs Jan to 8 Dec 2026: 490 entries with status and source link, 120 questions, monthly revision lists
- [x] App: onboarding, home, exam info, syllabus, lesson reader (3 depths), search, planner with rescheduling, current affairs (all/AP, daily/weekly/monthly), daily quiz, question bank, tests (topic, subject, mixed, weekly, current affairs, full Screening mock), results and analytics, mistake notebook, flashcards and spaced revision, weak-topic training, CPT practice (Part A test, typing, spreadsheet formulas), bookmarks and notes, offline content and updates, reminders, settings (dark mode, text size, language), sources and freshness, backup/export/restore, content audit
- [x] 36 unit tests (`npm test`) and 57 end-to-end checks (`npm run e2e`, report in `docs/E2E_REPORT.md`)
- [x] Android project (Capacitor) and GitHub Actions workflow that builds the debug APK (first run succeeded on 2026-12-10: 4.5 MB APK published to the `latest` release)

## Not done
- [ ] Install the APK on a real phone and check it there (never done from the build machine; the app was tested only in desktop Chrome at phone size)
- [ ] Confirm notification number, dates, CPT rules and syllabus wording against the official APPSC PDFs
- [ ] Import official Group 2 previous-year papers with final keys (0 imported)
- [ ] Screening lessons + 15 questions each: H3, H4, H5, H6, H7, G2, G4, G5, G6, S2
- [ ] Mains Paper I lessons + questions: AH1-AH5, IC1-IC5 (Mains mocks stay locked until then)
- [ ] Mains Paper II lessons + questions: EC1-EC5, ST1-ST5
- [ ] CPT lessons: CP2, CP3, CP4
- [ ] More written questions for H, G, S so that Screening mocks stop repeating those sections
- [ ] Review of all lessons and keys by a subject expert
- [ ] Telugu translation of lessons and questions (today: labels, topic names, glossaries only)
- [ ] Current affairs after 8 Dec 2026: add `content/ca/2026-12.json` entries, run `npm run content`, push; installed apps pick up `content-dist/` on the next update check
- [ ] App icon and release signing (the build is a debug APK with the default icon)
- [ ] Test reminders, file export and sharing on a real device (only the browser paths were tested)
