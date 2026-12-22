# Gym Tracker

A mobile-first, offline-first **Progressive Web App** to log gym workouts, track progress and keep
a food diary.
Built to be used one-handed between sets on an iPhone, installed from Safari to the Home Screen.
No backend, no accounts and no App Store: all data stays on the device (IndexedDB), and it is hosted
for free on GitHub Pages.

> The UI is in Spanish (units in kg, Spanish date format).

**Design**: a dark "training log" look: condensed uppercase Archivo for titles and
numbers, IBM Plex Mono for labels and data, square corners and hairline rules. One loud
colour, an electric lime, marks the key action, progress and whatever is active; calendar
categories and macros use a small palette checked for contrast and colour blindness (colour is
never the only cue). Fonts are self-hosted (latin subset) so the app stays fully offline.

## Screenshots

_Coming soon._

<!--
| Active workout | Progress | History |
| --- | --- | --- |
| ![](docs/workout.png) | ![](docs/progress.png) | ![](docs/history.png) |
-->

## Features

- **Active workout**: start a workout, pick exercises (search + muscle-group filter), log sets
  (reps, kg, optional RPE). "Add set" copies the previous set in one tap.
- **"Last time" panel**: under each exercise you see the sets from the previous session in which you
  did that exercise.
- **Crash-proof**: the workout in progress is saved to IndexedDB on every change, so closing the app
  loses nothing.
- **Home screen**: a big tile with the routine day that is next (start it, or a free workout,
  in one tap); quick-log buttons for an expense, the current meal, a task and body weight;
  today's agenda with tasks to tick off; summary tiles that open their screen (week and streak,
  calories and macros, today's spending and the month's balance, the weekly body map, body
  weight trend, last workout with "Repeat"); and a grid with every other screen.
- **Close the day** ("Cierre del día"): one sheet with everything about a day, to fill in at
  night in a few minutes instead of going tab by tab: the workout (or mark a rest day), food per
  meal, expenses and income (or "nothing spent"), the day's tasks (tick them, or move open
  one-off tasks to tomorrow), mood, energy, sleep and a note, and an optional body weight. What
  you logged during the day is already there and can be changed; every answer saves at once. A
  progress strip shows what is left. On the home screen it is the first card from 19:00 (and
  until 04:00, when it still means yesterday), and further down the rest of the day. Past days
  can be completed too.
- **Calendar / planner**: a month view (coloured chips per category, like Google Calendar) and
  an agenda for the next 60 days. Add events with or without a time, tasks with a checkbox or
  notes; repeat them daily, weekly or monthly (each occurrence of a repeating task is ticked
  separately). Categories: Training, Food, Shopping, Personal, Other, with a filter. Logged
  workouts appear on their day automatically. Today's items show on the home screen, where you
  can tick tasks off.
- **Expenses & income** (Agenda → Gastos): log what you spend and earn by hand (no bank
  connection): amount, category and an optional note. See the balance for a day, a Monday–Sunday
  week or a month, with spending per day and per category. Amounts are stored in cents, so
  totals never drift. "Apuntar gasto" on the home screen logs an expense in a couple of taps,
  and each calendar day shows its money.
- **Wellbeing journal** (Agenda → Bienestar, and "How are you today?" on the home screen):
  mood and energy (1–5), hours slept and one line about the day, saved on every tap. A 30-day
  heat map, and patterns found in your own data once there are enough days on each side (at
  least 3): how sleep relates to strength (estimated 1RM vs your usual level per exercise),
  training to mood, and sleep to energy. Shown as trends, not causes.
- **Goals** that fill themselves from what you already log: a lift (heaviest set, most reps,
  longest time or distance), body weight (to lose or gain), savings (income minus expenses since
  the goal was set) or a number of workouts, with an optional deadline.
- **Search everything** from the home screen: recipes (also by ingredient), exercises, routines,
  foods, calendar items and notes, expenses, workouts and journal notes, accents ignored; each
  result opens the right screen and day.
- **Simple navigation**: one fixed bottom bar (Today · Training · Agenda · Diet · Progress); Training,
  Agenda and Diet have tabs at the top (Routines | History; Calendar | Expenses | Wellbeing; Diary | Recipes |
  Foods | Targets). While a
  workout is running, a bar on every screen takes you back to it.
- **Routine builder**: a short questionnaire (multiple choice) generates a routine for your goals —
  strength, powerlifting, hypertrophy, power, running, hybrid and CrossFit, which can be combined
  (e.g. powerlifting + strength, hypertrophy + running) with a primary goal — plus days per week,
  session length, level, available equipment, muscles to prioritise and joints to protect. Sessions
  are sized to fit the chosen time, and the result is a normal routine you can edit.
- **Time and distance exercises** (planks, intervals, runs, rowing…) are logged in seconds or
  metres instead of reps × kg.
- **Routines**: four built-in templates for a machine gym (Full Body, Upper/Lower, Push/Pull/Legs,
  5-day split) that you copy and edit, or build your own. Each exercise has target sets and a rep
  range, the app suggests the next day, and uses double progression: when you hit the top of the
  range in every set, the next session suggests +2.5 kg.
- **Muscle map**: front/back body figure shaded by weekly sets per muscle (primary muscles count 1,
  secondary ½), for your training and for each routine's planned volume.
- **Fast logging**: one-tap "add set" that repeats the previous set (or last time's), multi-select
  exercise picker with recent exercises, repeat any past workout.
- **Rest timer**: starts when you log a set and floats above the navigation on every screen,
  with −15 / +15 s (remembered per exercise), skip, 3-2-1 beeps and a final beep (Web Audio,
  unlocked by the tap that logs the set). It stores its end time, so it stays right after the
  app is backgrounded or reloaded. Default rest, auto-start and sound are set in Settings.
- **History**: workouts by date with a summary (exercises, sets, total volume). Edit or delete any
  workout.
- **Summary dashboard**: this month vs last month (workouts, sets, volume, average duration),
  weekly streak, a training calendar heatmap, and workouts/volume per week.
- **Weekly sets per muscle** over the last 12 weeks, against the usual 10–20 sets range.
- **Progress per exercise** (filterable by 3 months / 6 months / 1 year / all): chart over time for max weight, estimated 1RM (Epley:
  `weight × (1 + reps / 30)`) and session volume (Σ reps × kg), plus personal records.
  Bodyweight exercises track reps; timed ones the longest set and total time; distance ones
  total and longest distance plus best pace (min/km).
- **Body weight** log with a chart.
- **Nutrition**:
  - A food diary by meal, with calories and macros against daily targets.
  - Targets are calculated with Mifflin-St Jeor (activity level and goal) or set by hand.
  - Food comes from a built-in database of ~130 common Spanish foods, your own foods, or
    [Open Food Facts](https://world.openfoodfacts.org). You can search Open Food Facts or **scan
    a barcode** with the camera (ZXing compiled to WebAssembly, self-hosted and lazy-loaded,
    because iOS Safari has no `BarcodeDetector`).
  - 57 fit recipes, many of them cheap (estimated cost per serving from approximate Spanish
    supermarket prices), for 1 or 2 people, with macros computed from their ingredients. The app
    suggests the ones that
    fit what is left of the day.
  - Rate recipes (1–5 stars plus a note), filter favourites and sort by rating, price or protein.
    You can also save **your own version** of a recipe with different ingredients or amounts.
  - A foods page to browse the built-in database and edit or delete your own foods and saved
    products.
  - Recent foods remember the last amount you logged, and you can copy the previous day.
- **Custom exercises**: add, edit and delete (with a warning if they have recorded sets). Ships with
  ~80 common free-weight, machine, cable, conditioning and cardio, machine and cable exercises.
- **Backups**: export/import all data (calendar, expenses, journal and goals included, backup format 8) as JSON (validated, with confirmation before overwriting) and
  export sets as CSV. Reminder if the last export is older than 14 days.
- **Persistent storage** requested via `navigator.storage.persist()`; its status is shown in Settings.
- **Installable & offline** thanks to a precaching service worker.

## Tech stack

| Concern     | Choice                                                           |
| ----------- | ---------------------------------------------------------------- |
| Build / dev | [Vite](https://vite.dev) + React + TypeScript (strict)           |
| Storage     | [Dexie.js](https://dexie.org) on IndexedDB + `dexie-react-hooks` |
| PWA         | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (Workbox)    |
| Charts      | [Recharts](https://recharts.org) (lazy-loaded)                   |
| Barcodes    | `barcode-detector` ponyfill + `zxing-wasm` (lazy-loaded)         |
| Styling     | Tailwind CSS v4                                                  |
| Typography  | Archivo (variable width) + IBM Plex Mono, self-hosted (OFL)      |
| Routing     | React Router (`HashRouter`, so GitHub Pages never 404s)          |
| Tests       | Vitest (+ `fake-indexeddb` for the data layer)                   |
| Quality     | ESLint + Prettier, GitHub Actions CI                             |

## Project structure

```
src/
├── db/            Dexie schema (versioned), seed data, repository (all writes), queries
├── data/          Built-in routines, foods and recipes
├── lib/           Pure, unit-tested logic: calculations, nutrition, Open Food Facts parsing,
│                  backup validation, CSV, formatting
├── hooks/         Small React hooks
├── components/    UI building blocks (set editor, exercise picker, charts, dialogs…)
├── pages/         One file per screen
└── App.tsx        Routes + bottom navigation
scripts/
└── generate-icons.mjs   Dependency-free PNG icon generator
```

## Getting started

Requirements: Node.js 20+ (CI uses 24).

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests
npm run lint         # ESLint
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build locally
npm run icons        # regenerate the PNG icons in public/
```

## Trying it on an iPhone

### 1. Quick test on your local network

```bash
npm run dev -- --host
```

Open `http://<your-computer-ip>:5173` in Safari on the iPhone (same Wi-Fi network). Find the IP with
`hostname -I` (Linux), `ipconfig` (Windows) or `ipconfig getifaddr en0` (macOS).

> This is plain HTTP, so the **service worker, offline mode and persistent storage won't work**
> (browsers only enable them on HTTPS or `localhost`). It's good enough to try the UI.

### 2. Real install (HTTPS via GitHub Pages)

1. Create a GitHub repository and push this project to the `main` branch.
2. In the repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` runs lint, tests and the build, and deploys. When
   it finishes, the app is live at `https://<user>.github.io/<repo>/`.
4. On the iPhone, open that URL in **Safari** → **Share** → **Add to Home Screen**.
5. Open it from the Home Screen icon. It runs full-screen and works offline.

## Deployment details

- The site is served from a sub-path, so `vite.config.ts` reads the base path from the `BASE_PATH`
  environment variable. The workflow sets it to `/<repo-name>/`; locally it defaults to `/`.
  The PWA manifest's `start_url` and `scope` use the same value.
- If you deploy to a user site (`<user>.github.io` repository), set `BASE_PATH: /` in the workflow.
- `HashRouter` keeps every route under `index.html` (`/#/historial`), so reloads never hit a 404.
- New versions are picked up automatically: the service worker updates in the background and the
  next launch uses the new build.

## Data & backups

All data lives in IndexedDB **on the device only**. iOS may evict website data from Safari tabs that
aren't used for a while; installing the app to the Home Screen and granting persistent storage
greatly reduces that risk, but **exporting a JSON backup regularly** (Settings → Export) is still
the safest option. On iPhone the export opens the share sheet, so you can save it to Files or
iCloud Drive.

- **Weekly reminder**: a week after the last backup (or after the first thing you log, of any
  kind), a card on the home screen saves a new one in one tap.
- **Start from zero** (Settings): deletes everything logged (workouts, food, weight, agenda, money,
  journal, goals) and keeps the setup (exercises, routines, own foods, nutrition targets and
  settings), e.g. to start the year without test data.

Tested with a full year of data (about 200 workouts, 3,700 sets, 2,800 food entries and 900
money movements): every screen settles in under a second with the CPU slowed down 4×. Unit tests
run in the `Europe/Madrid` time zone and cover New Year, ISO week 53 and both daylight-saving
changes.

Products found on Open Food Facts are saved on the device, so they can be logged offline next time.
Only the search terms or the barcode are sent to Open Food Facts; nothing personal leaves the device.

The Dexie schema is versioned (`src/db/db.ts`) so future versions can migrate existing data.

## Roadmap

Planned:

- [ ] Weekly nutrition charts
- [ ] Notifications (calendar reminders)
- [ ] Week view and drag-to-reschedule in the calendar
- [ ] Monthly budgets and recurring expenses (rent, subscriptions)
- [ ] Optional cloud sync
- [ ] HealthKit / Apple Watch integration
