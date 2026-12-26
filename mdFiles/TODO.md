# Ariunmur HSK — Status & TODO

## Current state

- HSK Chinese → Mongolian vocabulary app (Vue 3 + Express + PostgreSQL).
- Spaced-repetition study mode with persistent progress and favorites.
- Production DB migrated and verified; all API routes return `200`.
- Local development points at the production DB through an SSH tunnel.

## Local development

`.env` (gitignored) is configured as:

```
PORT=3001
PG_HOST=127.0.0.1
PG_PORT=5433
PG_DATABASE=ariunmurdb
PG_USER=node_user
PG_PASSWORD=<server value>
```

Start the DB tunnel (prompts for the SSH password):

```bash
SSH_HOST=103.119.92.51 SSH_USER=user ./scripts/db-tunnel.sh
```

Then run the app:

```bash
node server.js          # serve built frontend + API on :3001
npm run dev             # watch frontend + auto-restart server
cd frontend && npm run build
```

Warning: local writes go to the **production** database. Do not run `npm run seed`
locally while the tunnel is active.

## Production deployment

- Host: `user@103.119.92.51`
- App path: `/home/user/actions-runner/_work/ariunmur2009/ariunmur2009`
- Process: `node server.js` on `0.0.0.0:3000`
- Reverse proxy: nginx → `127.0.0.1:3000`
- Domains: `ariunmur.bowsys.mn`, `chinese.bowsys.mn`
- Database: `localhost:5432`, `ariunmurdb`, user `node_user`
- DB password: stored in `/home/user/ariunmur/.env` and the runner work-dir `.env`.
  Do not copy it into this repository.
- Deploys run through a self-hosted GitHub Actions runner.

## Done

- [x] Add spaced-repetition flashcards (`/study`) with Again / Hard / Good / Easy ratings.
- [x] Persist review progress in `user_words` (`next_review`, `interval_days`, `status`, `review_count`).
- [x] Make favorites server-side (`is_favorite`), removing the `localStorage` dependency.
- [x] Add APIs: `GET /api/review/queue`, `POST /api/review/:id`, `GET /api/progress`,
      `POST /api/words/:id/favorite`; extend `GET /api/words` with `is_favorite` and `?favorite=true`.
- [x] Add shared native speech utility (`frontend/src/lib/speech.js`); removed Google TTS fallback.
- [x] Highlight search matches in hanzi, pinyin, and meanings (`HighlightText.vue`).
- [x] Add difficulty badges and per-level progress to the home page.
- [x] Add consistent loading/error states on Home and Vocab pages.
- [x] Apply the additive DB migration on production (`ariunmur.bowsys.mn` / `chinese.bowsys.mn`).
      `user_words` now has `next_review`, `interval_days`, `is_favorite`; 2,614 words intact.
- [x] Verify production endpoints return `200` (`/api/progress`, `/api/words`, `/api/review/queue`).
- [x] Configure local `.env` with the server DB credentials and tunnel host/port.
- [x] Add `scripts/db-tunnel.sh` and verify local routes return `200` through the tunnel.

## TODO

- [ ] Make the DB tunnel persistent/auto-reconnect (autossh or launchd); the current
      `scripts/db-tunnel.sh` session is ephemeral and dies on disconnect/reboot.
- [ ] Add a migration step to the GitHub Actions deploy workflow
      (e.g. run `npm run seed` or apply `data/schema.sql`) so fresh deploys don't 500.
- [ ] Rotate the SSH password for `user@103.119.92.51`; it was shared in plaintext
      and should be considered exposed.
- [ ] Add database migration tooling instead of inline `ALTER TABLE` statements in `schema.sql`.
- [ ] Add API tests (supertest) for review scheduling, favorites, and progress.
- [ ] Add CI checks: backend tests + frontend production build.
- [ ] Add pagination or infinite scroll to `/api/words` (currently returns all matching rows).
- [ ] Extract the duplicated page header/nav into a shared layout component.
- [ ] Add HSK 6 data or constrain the schema/UI to levels 1–5.
- [ ] Improve SEO: set `lang`, meta description, and Open Graph tags in `frontend/index.html`.
- [ ] Consider user accounts so favorites/progress can sync across devices (currently single-user).
- [ ] Add backend hardening: `helmet`, rate limiting, and avoid returning `err.message` in production.
- [ ] Replace the remote background image on the home page with a local asset.
