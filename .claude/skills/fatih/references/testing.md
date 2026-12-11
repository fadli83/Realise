# Fatih testing recipes

## Local Postgres (container)
```bash
B=$(ls -d /usr/lib/postgresql/*/bin | head -1)
rm -f /tmp/pgdata/postmaster.pid
su postgres -c "$B/pg_ctl -D /tmp/pgdata -o '-p 5433 -k /tmp' -l /tmp/pg.log start"
export DATABASE_URL=postgresql://postgres@localhost:5433/<db>
npm run db:reset   # reseed
```
It dies between turns: check and restart before each test run.

## Serve the production build
```bash
npm run build && npx next start -p 3100
```
Rebuild after every code change. Kill the previous `next-server` pid first or a stale build is served (symptom: old styles or logo).

## Playwright
`NODE_PATH=$(npm root -g) node script.js`. Chromium is preinstalled. Use deviceScaleFactor 2 for screenshots people will see. Wait for navigation and the click together:
`await Promise.all([page.waitForURL(u => !u.pathname.startsWith('/who')), el.click()])`
(avoids recording the wrong role). After a DB restart the first run can flake: rerun.

## What to check
Phone 390x780 and desktop 1280x860; each role's main path; returned-then-resubmitted flow; day/night toggle persists after reload; OS dark mode still shows day; forged role cookie; empty states; long text wrapping.
