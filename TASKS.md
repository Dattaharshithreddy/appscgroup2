# Task checklist

Status on 2026-12-10. This file is the persistent list of what is done and what remains. Nothing pending is shown in the app as finished; the in-app Content audit and `docs/CONTENT_REPORT.md` are generated from the same data.

## Done and tested
- [x] Syllabus: all 47 topics carry the official wording, checked against the APPSC syllabus PDF supplied on 2026-12-10
- [x] Lessons with all sections, flashcards and Telugu glossary for all 47 topics (current affairs is taught through the dated feed)
- [x] 615 written practice questions with a reason for every wrong option (15 per topic), plus question generators for M2, M3, M4
- [x] Previous-year papers transcribed from scans of the real booklets and keyed from the APPSC final keys supplied on 2026-12-11: 2024 (139 usable), 2019 (139), 2017 (147). 20 questions that APPSC deleted or gave two answers for are shown without a key; 5 figure questions were not transcribed. The 2017 key is APPSC's published key plus its final decision of 28 March 2017 as reported by Sakshi Education. The 2019 key is for Set A and was mapped to the Series C booklet by matching question text
- [x] Current affairs Jan to 8 Dec 2026: 490 entries with status and source link, 120 questions, monthly revision lists
- [x] Full-length mocks for the Screening Test and both Mains papers
- [x] App screens: onboarding, home, exam info, syllabus, lesson reader (3 depths), search, planner with rescheduling, current affairs, daily quiz, question bank, tests, previous papers, results and analytics, mistake notebook, flashcards and spaced revision, weak-topic training, CPT practice, bookmarks and notes, offline content and updates, reminders, settings, sources and freshness, backup and restore, content audit
- [x] 36 unit tests (`npm test`) and 57 end-to-end checks (`npm run e2e`, report in `docs/E2E_REPORT.md`)
- [x] Android project (Capacitor) and GitHub Actions workflow that builds the debug APK and publishes it to the `latest` release

## Not done
- [ ] Install the APK on a real phone and check it there (the app was tested only in desktop Chrome at phone size); reminders, file export and sharing are untested on a device
- [ ] Review by a subject expert. Every lesson and practice-question key was written by an AI model; previous-paper explanations too (their answers are official). Lessons for ST4, ST5, CP2, CP3, CP4 and all previous-paper transcriptions were produced by parallel agents and only format-checked, not read line by line
- [ ] Confirm notification number, exam date, vacancies, negative marking and CPT rules against the official notification
- [ ] Mains pools are exactly 75 questions per section plus previous-paper questions, so Mains mocks repeat; more questions are needed for variety
- [ ] Telugu translation of lessons and questions (today: labels, topic names, glossaries only)
- [ ] Current affairs after 8 Dec 2026, and time-sensitive figures inside lessons (budgets, capacities, rankings) need refreshing before the exam
- [ ] App icon and release signing (the build is a debug APK with the default icon)
