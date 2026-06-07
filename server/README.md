# fitness-server

Standalone HTTP API that backs the frontend's **web mode** (`VITE_API_BASE_URL`),
so the React app can run on a server and sync across devices instead of talking to
the Tauri desktop backend over IPC.

It implements the exact REST contract the web client (`src/api/client.http.ts`)
expects and reuses the **same SQLite schema** as the desktop app (`migrations.rs` is
kept in sync), so it can run against a fresh database or an existing `fitness.db`.

## Run

```bash
cd server
API_TOKEN=your-secret DATABASE_PATH=fitness.db BIND=0.0.0.0:8080 cargo run --release
```

Then point the frontend at it:

```bash
# in the project root .env
VITE_API_BASE_URL=http://localhost:8080
```

Open the web build (`npm run dev` / a deployed `dist/`) in a browser — `isTauri()`
is false there, so it uses the HTTP transport against this server.

## Auth

Every request (except `GET /health`) requires `Authorization: Bearer $API_TOKEN`
when `API_TOKEN` is set. If it is unset the server runs **unauthenticated** and
prints a warning — only acceptable on a trusted/local network.

> Note: the model is **single-user**. The schema has no per-user rows, so "sync"
> means multiple devices sharing one server + token, not separate accounts. Adding
> real multi-tenant accounts would require `user_id` columns across every table.

## Endpoints

`/health` (public); `GET/POST /exercises`, `GET/PUT/DELETE /exercises/:id`,
`GET /exercises/:id/{progress,records,last-performance}`; `/routines` (same shape);
`/workouts`, `GET/DELETE /workouts/:id`, `POST /workouts/:id/finish`,
`POST /workouts/:id/sets`, `PUT/DELETE /sets/:id`; `GET/POST /body-metrics`,
`DELETE /body-metrics/:id`; `GET /muscle-volume?days=`; `GET /export` + `POST /import`.

Request bodies match the desktop IPC payloads (mostly snake_case; `start_workout`
and `finish_workout` use camelCase `routineId`/`startedAt`/`finishedAt`).

## Keeping in sync with the desktop app

`server/src/models.rs` and `server/src/migrations.rs` are copies of the
`src-tauri/src` equivalents. When you change a schema or model there, mirror it
here, and add the matching handler in `server/src/handlers.rs`.
