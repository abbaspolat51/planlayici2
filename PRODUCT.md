# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

One React Native (Expo 54) codebase ships three equal targets: the Android app (APK), the web version (GitHub Pages) and the Windows desktop app (`desktop/`, an Electron-style shell that loads the web build). The phone and the computer are equally important: wide-screen layouts are first-class, not stretched phone screens.

## Users

- **People trying to put their life in order.** They plan their day, keep routines, track tasks, meals, money and books, and stay focused with the pomodoro timer.
- **Language learners.** They follow the English and German section and the 6-month individual program.
- **Students and the teachers who follow them.** They use teacher–student groups to share progress.
- **Teams.** A team leader and members use groups for races, shared pomodoro and tracking each other.

## Product Purpose

Planlayıcı brings a person's whole day into one place, on both phone and computer, with Firebase keeping them in sync. That covers tasks, routines, the calendar, the hourly weekly schedule, study, language learning, food, money, books and goals. It succeeds when the user keeps coming back daily and their routine chains, study time and language program actually move forward.

## Positioning

It is a single Turkish-language daily planner that also holds a structured 6-month language program, with FSRS cards, a reading log, writing, listening and speaking. Groups add accountability between teachers and students and inside teams. It also carries a daily verse and hadith with sourced translations.

## Operating Context

- Daily use on the phone, with notifications, the pomodoro bell and vibration, and the phone calendar sync. Longer work sessions happen at the computer, in the browser or the desktop app.
- The user updates the app by uploading the project to GitHub. GitHub Actions builds the APK, the web version and the Windows installer.
- Data lives in Firebase (Auth plus Firestore) under `firestore.rules`.

## Capabilities and Constraints

- **Tasks:** priority colours, headings and Günlük İşler.
- **Planning:** routine chains, the main calendar, the hourly weekly schedule, pomodoro and the study archive (ders ambarı).
- **Tracking:** food and calories, money, books and goals. Phone calendar link and notifications.
- **Groups:** race, teacher–student and shared pomodoro.
- **Language section:** English and German. FSRS review, lessons, review texts (A1–A2), TTS, speaking recordings and placement/exit tests. The 6-month program is opt-in (`src/lang/program.js`, `src/screens/LangProgram.js`); when it is off, the old 3-step plan runs.
- **Profile and settings:** profile, settings and import from the old planner.
- Every existing feature stays. Redesigns may change how things look but never remove functionality.
- Lesson order and the Firestore data structure are fixed, because user progress is keyed by lesson index.
- Official copyrighted word lists are never bundled; users import them by pasting.
- Open: review texts for B1–C2.

## Brand Commitments

- Name: **Planlayıcı**.
- The interface is Turkish only. English and German appear only as learning content.
- Selectable themes (Klasik, Yumuşak, Okyanus) remain, and the user chooses.
- The daily verse and hadith stay, with a respectful spiritual tone. Verses use the Diyanet İşleri meali (api.alquran.cloud). Hadiths come from HadeethEnc with their source book and authenticity grade (sahih and hasen only).

## Evidence on Hand

- Real feature set and copy in `src/screens/`, the README and the release notes.
- No testimonials, user counts or ratings exist. Do not fabricate them.

## Product Principles

1. **The whole day in one place.** New work strengthens the daily loop; it never fragments it.
2. **Phone and computer are equals.** Every screen must work well at phone width and at desktop width.
3. **Progress is sacred.** Never break lesson order, synced data or routine chains.
4. **Turkish first, respectful in tone.** Clear, plain Turkish, and a dignified treatment of religious content.
5. **The user owns the look.** Themes are a user choice, not something the designer decides.
