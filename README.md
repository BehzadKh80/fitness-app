# Fitness

A cross-platform workout tracker. Log exercises, build routines, run guided
training sessions, and watch your progress — all backed by a local SQLite
database. It runs as a **native desktop app** (Tauri) and the same UI can also be
served as a **web app** that talks to a small HTTP API.

## Features

**Exercises**
- Built-in exercise library plus your own custom movements
- Muscle group, equipment, and instructions per exercise
- Attach a how-to **link or uploaded image/video** for each exercise
- Detail view with personal records (top weight, reps, set volume, **estimated
  1RM**) and a progress chart

**Routines**
- Reusable routines with target sets/reps, drag-and-drop ordering

**Workouts**
- Start blank or from a routine; log sets with reps, weight, **RPE, set type
  (warm-up/drop/failure), and per-set notes**
- "Last time" hints from your previous session for progressive overload
- Built-in **rest timer** (auto-starts on set completion, with a chime) and a
  **plate calculator**
- One-tap **repeat** of a past workout

**Progress & Dashboard**
- Body metrics (weight, body fat) and measurements (waist, hips, chest, arm, thigh)
- Per-exercise progress (max weight / volume) and a **muscle-group balance** chart
- Dashboard with stats, a **training-activity streak heatmap**, and goal tracking

**Personalization & data**
- Profile with avatar, kg/lb units, light/dark/system theme, switchable accent color
- Weekly-workout and target-weight goals, optional daily reminders
- **Export / import** your entire database as JSON

## Tech stack

| Layer | Tech |
|---|---|
| Desktop shell | [Tauri 2](https://tauri.app) (Rust) |
| Backend logic | Rust + [rusqlite](https://github.com/rusqlite/rusqlite) (bundled SQLite), `rusqlite_migration` |
| Frontend | React 19, TypeScript, [Vite](https://vite.dev) |
| UI | [Mantine 9](https://mantine.dev) + `@mantine/charts`, Tabler icons |
| Data fetching | [TanStack Query](https://tanstack.com/query) |
| Routing | React Router 7 |
| Web API server | [Axum](https://github.com/tokio-rs/axum) (`server/`) |

## Architecture

The frontend is transport-agnostic: pages call hooks (`src/api/hooks.ts`) which
call an API client (`src/api/client.ts`). That client picks one of two
implementations at load time based on `isTauri()`:

```
React UI ──► hooks (TanStack Query) ──► client.ts (selector)
                                          ├─ desktop: invoke()  ──► Rust commands ──► SQLite (local fitness.db)
                                          └─ web:     fetch()    ──► HTTP server (server/) ──► SQLite
```

- **Desktop mode** (`npm run tauri dev`): the UI runs inside the Tauri webview and
  calls Rust commands over IPC, which read/write a local `fitness.db` in the OS
  app-data directory.
- **Web mode** (a browser): the UI calls a REST API. The matching server lives in
  [`server/`](./server/README.md).

Both transports are kept in lockstep by shared TypeScript interfaces
(`src/api/contracts.ts`). User settings (profile, theme, units, goals) live in
`localStorage`, not the database.

> See [`CLAUDE.md`](./CLAUDE.md) for deeper architecture notes and the rule that the
> Rust models, TS types, and command registrations must stay in sync.

## Project structure

```
src/                     React frontend
  api/                   client (tauri + http transports), hooks, types, contracts
  components/            shared UI (AppLayout, RestTimer, PlateCalculator, …)
  pages/                 Dashboard, Exercises, Routines, Workouts, Progress, Settings
  settings.tsx           user settings context (localStorage)
  theme.ts               Mantine theme + accent palettes
src-tauri/               Rust desktop backend
  src/commands/          Tauri command handlers (exercises, routines, workouts, metrics, backup)
  src/migrations.rs      append-only SQLite migrations
  src/models.rs          serde structs mirrored by src/api/types.ts
server/                  Standalone Axum HTTP API for web mode
```

## Prerequisites

- [Node.js](https://nodejs.org) 18+ and npm
- [Rust](https://rustup.rs) (stable)
- Tauri OS dependencies — see the [Tauri prerequisites guide](https://tauri.app/start/prerequisites/)

## Getting started

Install frontend dependencies:

```bash
npm install
```

### Desktop app (recommended)

```bash
npm run tauri dev
```

Tauri launches Vite and opens the native window. Data is stored locally; no server
needed.

### Web app + API server

Run the API server:

```bash
cd server
API_TOKEN=your-secret cargo run --release   # listens on :8080
```

Point the frontend at it and start the dev server (project root):

```bash
echo 'VITE_API_BASE_URL=http://localhost:8080' > .env   # see .env.example
npm run dev
```

Open the printed `localhost` URL in a browser. See [`server/README.md`](./server/README.md)
for auth and configuration details.

## Building

```bash
npm run build          # type-check + bundle the web frontend into dist/
npm run tauri build     # produce native desktop installers
```

The web `dist/` is a static bundle you can host anywhere (it runs in web mode and
needs the API server reachable at `VITE_API_BASE_URL`).

## Scripts

| Command | What it does |
|---|---|
| `npm run tauri dev` | Run the full desktop app |
| `npm run dev` | Run the frontend only (web mode) |
| `npm run build` | Type-check (`tsc`) and build the web bundle |
| `npm run tauri build` | Build desktop installers |
| `npx tsc --noEmit` | Type-check without building |

There is no test runner; `tsc` and `cargo` are the correctness gates.

## Data & storage

- The database is a SQLite file (`fitness.db`) in the platform app-data directory
  (desktop) or wherever the server's `DATABASE_PATH` points (web).
- Schema changes are **append-only migrations** (`src-tauri/src/migrations.rs`),
  applied automatically on startup.
- Uploaded exercise media and profile avatars are stored inline as data URLs
  (media in the DB, avatar in `localStorage`).
- Back up or move your data with **Settings → Data → Export / Import**.
