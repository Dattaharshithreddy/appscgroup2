# Task checklist

Status on 2026-12-10. This file is the persistent list of what is done and what remains. Nothing pending is shown in the app as finished; the in-app Content audit and `docs/CONTENT_REPORT.md` are generated from the same data.

## Done and tested
- [x] Syllabus: all 47 topics carry the official wording, checked against the APPSC syllabus PDF supplied on 2026-12-10
- [x] Lessons with all sections, flashcards and Telugu glossary for all 47 topics (current affairs is taught through the dated feed)
- [x] 1,960 written practice questions (65 per Screening topic since the fact-bank pass) with a reason for every wrong option: originally 45 per Screening topic (including multi-statement and match-the-following questions in the style of the 2024 paper), 30 per Mains topic, 15 per CPT topic; plus question generators for M2, M3, M4. Mental Ability answers were computed by script
- [x] Final independent fact-check of all Screening lessons and 900 Screening questions (2026-12-11): no wrong answer keys found; about 35 small corrections to statements, reasons and lesson text
- [x] Scheduled task "APPSC Group 2 weekly current affairs" (Sundays 18:52 IST until 21 Feb 2027) researches the week, adds checked entries, revision points and 10 questions, and pushes them to the repo; installed apps pick them up on the next update check
- [x] Screening lessons expanded (2026-12-11) to roughly 2,000-3,500 words of detailed text each, with sub-headings, 20-25 key facts, chronology, comparison tables and 25 flashcards; Mental Ability lessons have 13-28 worked examples each
- [x] Second-pass fact check of every lesson and question file by independent AI agents (2026-12-11); about 30 corrections applied
- [x] Fact bank in all 20 Screening lessons (2026-12-11): 90-170 extra fine-detail lines per topic, including points past papers asked that lessons lacked, plus 20 more questions per topic (400 in all). Every new line and question was checked by a separate agent: about 30 corrections, 5 doubtful lines deleted, 2 wrong keys fixed. Shown in the lesson reader under the Fact bank tab
- [x] Telugu summary and quick sheet in every lesson (AI-written, not reviewed)
- [x] Automatic headline feed: `.github/workflows/feed.yml` refreshes `content-dist/feed.json` every six hours from news RSS feeds; the app downloads it on launch and shows it under Current affairs > Latest headlines
- [x] App logo, launcher icons and splash screen; back and forward buttons, Android back key, previous/next topic buttons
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
- [ ] Telugu for the full lesson text and for questions (today: labels, topic names, glossary, summary and quick sheet)
- [ ] Curated current affairs after 8 Dec 2026 depend on the weekly scheduled task running successfully; between runs the app has only the unchecked headline feed. Time-sensitive figures inside lessons (budgets, capacities, rankings) are also frozen
- [ ] Three feed sources (PIB, Indian Express x2) refuse automated requests; the feed runs on The Hindu and Times of India only. GitHub pauses scheduled workflows after 60 days without repository activity
- [ ] Release signing for the Play Store (the build is a debug APK; a signing key must be created and kept secret by the owner)
