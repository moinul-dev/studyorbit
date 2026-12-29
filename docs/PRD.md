# StudyOrbit — PRD (VibeForge phases 1–8, scaled)

## 1. PRD
- **Product:** StudyOrbit — Smart Student Planner. A free, private, offline-capable
  study planner for students anywhere in the world.
- **Users:** school, college and university students; self-learners preparing for exams.
- **Problem:** tasks, timetable, focus sessions, notes and progress live in five
  different apps; most planners need an account and send data to a server.
- **Must-haves:** dashboard, task manager (subtasks/tags/repeat), week + month planner,
  exam countdown, rule-based smart study plan generator, focus timer with ambient sound,
  progress analytics (heatmap/streak/badges), notes with markdown-lite + flashcards,
  command palette, onboarding, light/dark, PWA offline, export/import backup.
- **Non-goals:** accounts, cloud sync, tracking, paid tiers, fake "AI" claims.
  The study-plan generator is honest local rule-based scheduling, labelled as such.

## 2. Design
Own identity: "orbital notebook" — warm paper, ink-teal, coral and amber accents,
serif display type, hand-drawn-feel orbit rings. Not a generic dark-navy/purple
gradient. Light + dark, mobile-first, bottom nav on phones, visible focus states,
`prefers-reduced-motion` respected.

## 3. Architecture ($0 stack)
Static site: `index.html` + `styles.css` + `app.js`, no build step, no dependencies.
Hosted on Cloudflare Pages free tier. PWA: `manifest.webmanifest` + `sw.js`.

## 4. Database
None on a server. All data in the browser's `localStorage` under `studyorbit.v1`:
profile, subjects, tasks, notes, focus sessions, exams, theme. Export/import JSON
for backup and moving devices.

## 5. API
None. No network calls after first load (service worker caches the app shell).

## 6. Agent / guardrails
No secrets anywhere in the repo. No analytics, no third-party requests, no
copyrighted audio (all sounds synthesized with WebAudio).

## 7. README/docs
`README.md` (features, live link, privacy), this PRD, `docs/PLAN.md`.

## 8. Plan
Build → local serve → desktop/mobile screenshots light+dark → flow tests →
Cloudflare Pages deploy + custom subdomain → GitHub public repo → portfolio card →
Note index. See `docs/PLAN.md`.
