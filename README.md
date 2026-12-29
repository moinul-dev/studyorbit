# StudyOrbit — Smart Student Planner ◎

A free, private, offline-capable study planner for students anywhere in the world.
Plan tasks, run focus sessions, track progress, write notes and revise with flashcards —
**no account, no tracking, your data never leaves your device.**

**Live:** https://studyorbit.moinulstudio.xyz

![StudyOrbit dashboard](qa/desktop-light.png)

## Features

- **Dashboard** — greeting, daily goal ring, task completion, streak, weekly focus
  chart, exam countdown, and an interactive orbit where each planet is a subject
  (cursor-reactive, click a planet to jump to its tasks).
- **Task manager** — subtask checklists, estimate minutes, tags, daily/weekly repeat,
  overdue highlighting, search/filter/sort, bulk clear completed, undo delete.
- **Planner** — week view + month calendar, tap any day to add a task, exam/deadline
  countdowns, and a **smart study plan generator** (honest rule-based scheduling,
  no fake AI claims) that spreads revision up to your exam date.
- **Focus timer** — 25/5/15 presets + custom minutes, linked task & subject,
  auto-logged sessions, synthesized completion chime and ambient sounds
  (rain / white noise / calm tone — generated on-device, nothing downloaded),
  optional browser notifications, Space-bar shortcut.
- **Progress** — 12-week focus heatmap, weekly chart, time-by-subject donut,
  subject mastery, achievement badges, recent sessions, streaks.
- **Notes** — pin, search, subject filter, markdown-lite live preview, word count,
  autosave, export `.md`, and **flashcard mode**: write `Q:` / `A:` lines in a note
  and flip through them as cards.
- **Command palette** (`Ctrl/Cmd + K`) — navigate, add tasks/notes, start focus.
- **Preferences** — name, daily goal, subjects with colours, week start,
  JSON export/import backup, restore demo, clear all data.
- **PWA** — installable, works fully offline after first load.
- Animated "orbital poster" UI — living orbit canvas with planet trails and
  cursor reactions, staggered entrances, animated charts/counters, confetti on
  task completion; light + dark themes, mobile bottom navigation, focus states,
  reduced-motion support, dates/times in your own locale and timezone.

## Privacy

Everything is stored in your browser's `localStorage`. There is no server database,
no analytics and no third-party requests. Clearing browser data erases your planner —
use **Preferences → Export JSON** for backups.

## Tech

Vanilla HTML/CSS/JavaScript, zero dependencies, no build step. Canvas orbit,
WebAudio-synthesized sound, service worker offline cache. Hosted free on
Cloudflare Pages. See [`docs/PRD.md`](docs/PRD.md) for the product spec.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Built by [Moinul Studio](https://moinulstudio.xyz).
