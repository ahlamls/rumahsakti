# 🛰️ rumahsakti — tiny service status wallboard

A minimal, self-hosted service monitor built for repurposing old smartphones (with browser support) to show service monitoring of your HTTP based projects. It polls your endpoints on a schedule, shows live status on a hacker-style dashboard, and keeps trying to reconnect if the server disappears for hours.

## ✨ What you get
- Live dashboard with projects → services, emojis, and change flash.
- Server-side health checks with per-service timeouts/thresholds and cached statuses.
- Resilient front-end polling (timeouts, watchdog, visibility/online wake-ups, service worker pings).
- SQLite persistence with auto-seed demo data on first run.
- Simple admin API guarded by a shared password header.

## 🔧 Stack
- Node.js + Express
- SQLite (file DB)
- Vanilla JS front end + Bootstrap skin
- Service worker for lightweight online/offline signals

## 🚀 Quick start
Requirements: Node 18+ recommended.

```bash
npm install
# optionally copy .env example
cp .env.example .env  # create your own if needed
npm run dev           # uses nodemon
# or
npm start
```

By default it listens on `0.0.0.0:21337`. First boot seeds demo projects/services into `data.sqlite`.

## ⚙️ Configuration (.env)
| Key | Default | Notes |
| --- | --- | --- |
| `PORT` | 21337 | HTTP port |
| `HOST` | 0.0.0.0 | Bind address |
| `POLL_INTERVAL_MS` | 10000 | How often the server runs health checks |
| `ADMIN_PASSWORD` | RoemahSakt!1337 | Shared secret for admin API (`x-admin-password` or `Authorization: Bearer ...`) |
| `DB_PATH` | ./data.sqlite | SQLite file location |

## 🖥️ Frontend (public/index.html)
- Polls `/api/config` to align with server cadence.
- Fetches `/api/projects` with an 8s abortable timeout; updates status banner and service cards.
- Watchdog timer every 30s forces a re-poll if timers were throttled or data is stale (5 min).
- Listens to `visibilitychange` and `online/offline` to resume quickly when a device wakes or reconnects.
- Service worker (`public/sw.js`) reports `"online"`/`"offline"` when API fetches fail/succeed.

## 🗄️ Data model
- `projects (id, name, icon)`
- `services (id, project_id, name, url, expected_code, expected_response, match_type, timeout_ms, slow_threshold_ms, icon, enabled)`

## 🩺 Health checking (src/status.js)
- Scheduler runs every `POLL_INTERVAL_MS`.
- Each service respects its own `timeout_ms`; aborted fetch marks warn/down.
- Failure counter: <5 fails → `warn`, ≥5 → `down`. Slow responses over `slow_threshold_ms` are `warn`.
- Optional body matching: `exact`, `substring`, or `regex` against `expected_response`.
- Cached statuses served to the dashboard via `/api/projects`.

## 🔐 Admin API (requires header)
All routes live under `/api/admin` and require `x-admin-password: <ADMIN_PASSWORD>` (or `Authorization: Bearer ...`).

- `GET /api/admin/projects` — list projects
- `POST /api/admin/projects` — create `{ name, icon? }`
- `PUT /api/admin/projects/:id` — update `{ name, icon }`
- `DELETE /api/admin/projects/:id` — remove project (cascades services)
- `GET /api/admin/projects/:projectId/services` — list services
- `POST /api/admin/projects/:projectId/services` — create service (supports expected/match/threshold/timeout/icon/enabled)
- `PUT /api/admin/services/:id` — partial update; clears cached status
- `DELETE /api/admin/services/:id` — delete; clears cached status

Public routes:
- `GET /api/config` — `{ pollIntervalMs }`
- `GET /api/projects` — `{ projects: [...] }` with status snapshots

## 🧪 Usage tips
- Tune per-service `timeout_ms` and `slow_threshold_ms` to your infra.
- Keep `POLL_INTERVAL_MS` reasonable; the frontend auto-adapts to whatever the server reports.
- Host behind HTTPS if exposing publicly; the admin password is a shared secret.

## 📦 Deploy notes
- Single process, no build step. Suitable for a tiny VM/container/edge box.
- Persist `data.sqlite` (or point `DB_PATH` to mounted storage) to keep your projects/services.
- For Smartphone with Browser support, point a kiosk browser at `/` and let the watchdog handle reconnects.

## 🙌 Credits
Built for lightweight, always-on service status walls. PRs/issues welcome once this lands on GitHub.***
