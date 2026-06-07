# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A cross-platform fitness tracker built as a **Tauri 2** desktop app: a React 19 + TypeScript frontend (Vite) talking to a Rust backend that owns a local SQLite database. Tracks exercises, routines, workouts (sets), and body metrics, with per-exercise progress charts.

## Commands

```bash
npm run tauri dev      # Run the full desktop app (Tauri launches Vite + the Rust shell)
npm run build          # Type-check (tsc) AND bundle the frontend (vite build)
npx tsc --noEmit       # Front-end type-check only — the de-facto lint gate
cargo check            # Rust type-check (run from src-tauri/)
cargo build            # Compile the Rust backend (from src-tauri/)
```

- **There is no test runner and no ESLint configured.** Correctness is enforced by `tsc` and `cargo`. `tsconfig` has `noUnusedLocals`/`noUnusedParameters` on, so an unused import or variable is a build error — fix these, don't leave them.
- `npm run dev` alone serves the frontend in a plain browser, but every `invoke()` call fails there because the Tauri runtime/SQLite backend isn't present. Use `npm run tauri dev` for anything touching data.
- Shell commands in this environment are proxied by `rtk`; `cargo`/`git` output may be summarized (e.g. `cargo build (1 crates compiled)`). That's the proxy, not an error.

## Architecture

### The IPC contract spans four files — keep them in sync

Data crosses the JS↔Rust boundary via Tauri commands. A single feature's shape lives in four places that must agree:

1. **`src-tauri/src/models.rs`** — serde structs (`Exercise`, `NewExercise`, …). Source of truth.
2. **`src-tauri/src/commands/<area>.rs`** — `#[tauri::command]` functions doing the SQL.
3. **`src-tauri/src/lib.rs`** — every command must be listed in `generate_handler![]` or it's invisible to the frontend.
4. **`src/api/types.ts`** — hand-written TypeScript mirror of the Rust structs (the file says so at the top).
5. **`src/api/client.tauri.ts`** — thin `invoke<T>("command_name", args)` wrappers (and `client.http.ts` for the web equivalent — see "Dual transport" below).

Adding/changing a command means editing all of these. `invoke()` argument **keys are camelCase** (`workoutId`, `startedAt`); Tauri maps them to the snake_case Rust parameters automatically.

### Backend data layer

- One SQLite connection lives behind `AppDb(pub Mutex<Connection>)` (`src-tauri/src/db.rs`), registered as Tauri managed state in `lib.rs` `setup`. Commands take `state: State<AppDb>` and `state.0.lock().unwrap()` to get the connection.
- The DB file is `fitness.db` in the platform app-data dir, created on first run with `foreign_keys = ON`.
- **Migrations** (`src-tauri/src/migrations.rs`): an ordered `vec![M::up(...)]` applied via SQLite's `user_version`. **Append new migrations; never edit an existing one** — already-migrated databases won't re-run it. (Example: the `media_url` column was added as a second `M::up`, not by editing the first.)
- **Seed** (`src-tauri/src/seed.rs`): a built-in exercise library is upserted on every startup (these rows have `is_custom = 0`; user-created exercises are `is_custom = 1`).
- **Analytics/derived reads** live in `commands/metrics.rs`: `exercise_progress`, `exercise_records` (PRs + Epley est-1RM), `exercise_last_performance` (previous-session sets for the "last time" hint), and `muscle_volume`. Full-DB JSON `export_data`/`import_data` are in `commands/backup.rs` (generic, FK-ordered; import runs in one transaction with FKs off).

### Dual transport: desktop (Tauri IPC) vs. web (HTTP)

The same React build runs as the Tauri desktop app **and** as a plain web app. `src/api/client.ts` is a selector that re-exports `exercisesApi`/`routinesApi`/`workoutsApi`/`metricsApi` from one of two implementations, chosen once at load by `isWebMode` (`src/platform.ts`, derived from `isTauri()`):

- **`src/api/client.tauri.ts`** — `invoke()` IPC. Active inside the Tauri webview.
- **`src/api/client.http.ts`** — REST over `fetch` (`src/api/http.ts`), base URL from `VITE_API_BASE_URL` (see `.env.example`). Active in a browser.

Both are typed against the interfaces in **`src/api/contracts.ts`**, so the two transports can't drift — add a method to one and TS forces the other. `hooks.ts` and pages are transport-agnostic. **The HTTP server now lives in `server/`** (a standalone Axum crate — see `server/README.md`); run it and set `VITE_API_BASE_URL` to use web mode. It reuses copies of `models.rs`/`migrations.rs` (keep them in sync with `src-tauri/src`) and is single-user with bearer-token auth (`API_TOKEN`). Endpoint map (request bodies reuse the same camelCase JSON the commands accept): `GET/POST /exercises`, `GET/PUT/DELETE /exercises/:id`, `GET /exercises/:id/progress`, `GET /exercises/:id/records`, `GET /exercises/:id/last-performance?before=`; same pattern for `/routines`; `/workouts` plus `POST /workouts/:id/finish`, `POST /workouts/:workoutId/sets`, `PUT|DELETE /sets/:id`; `/body-metrics`; `GET /muscle-volume?days=`; `GET /export` + `POST /import`.

Opening external links is also mode-aware: use `openExternal()` from `src/platform.ts` (Tauri `openUrl` plugin vs `window.open`), **never import `@tauri-apps/plugin-opener` directly** — that would break the web build.

### Frontend data flow

- **TanStack Query wraps every backend call** in `src/api/hooks.ts`. Query keys are centralized in the `keys` object there. Mutations invalidate the relevant keys and surface success/error via `@mantine/notifications` (`toastSuccess`/`toastError`). Pages should consume these hooks rather than calling `client.ts` directly.
- **Routing** (`src/main.tsx`): `createBrowserRouter` with a single `AppLayout` (Mantine `AppShell`) wrapping nested page routes (`pages/`).
- **UI**: Mantine 9 components throughout; charts via `@mantine/charts` (Recharts). Icons from `@tabler/icons-react`.

### Settings & theming (client-side only — not in SQLite)

- `src/settings.tsx` holds a `SettingsProvider` context persisted to `localStorage` via `useLocalStorage` (key `fitness-settings`). Covers the user profile, units, accent color, default rest timer. Settings changes never hit the Rust backend.
- `src/theme.ts` `makeTheme(accentColor)` builds the Mantine theme by **remapping the selected accent palette onto the `brand` color name**. This is deliberate: the whole app hardcodes `color="brand"` and `--mantine-color-brand-*` CSS vars, so remapping `brand` is what makes accent switching recolor everything consistently. `main.tsx` rebuilds the theme via `useMemo` on `settings.accentColor`.

### Notable conventions

- **Exercise how-to media** is stored in the single `media_url` column as either an external URL or, for uploaded files, an inline `data:` URL (read client-side with `FileReader`). There is no filesystem plugin — uploads live in the DB. Shared rendering/detection lives in `src/components/ExerciseMedia.tsx`. External links are opened with `@tauri-apps/plugin-opener` (`openUrl`), which the `opener:default` capability in `src-tauri/capabilities/default.json` permits for http(s).
- Tauri plugin permissions are declared in `src-tauri/capabilities/default.json`; a new plugin API will silently fail at runtime until its permission is added there.
