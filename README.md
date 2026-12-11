# Realise

Evidence that training is applied at work, and what it is worth.

Employees log each time they apply a course at work, managers verify the skill level they observed (L1 Applied once → L5 Mastery), and L&D sees verified time saved turned into realised benefit against training cost.

## Run it locally

Requires Node 20+.

```bash
npm run setup     # install, create the SQLite database, load sample data
npm run dev       # http://localhost:3000
```

Reset the sample data at any time with `npm run db:reset`.

## Demo flow

Use **Viewing as** in the header to switch user (Phase 1 has no sign-in).

| Viewing as | Role | Screens |
|---|---|---|
| Alex Morgan, Daniel Okafor, Priya Nair, Sam Chen, Sofia Reyes | Employee | My progress, Log application, Edit & resubmit |
| Jordan Blake, Maya Lindqvist | Manager | Approvals (own team only) |
| Lena Hart | L&D admin | Admin panel (ROI per participant), L&D insights, CSV export |

Things to try:
- Alex submits a log → it shows "Awaiting manager".
- Jordan verifies it at L4 → Alex's ladder and skill % update.
- Jordan returns Daniel's or Alex's log (a comment is required) → the employee edits and resubmits.
- Lena changes the hourly rate or training cost → the KPIs update immediately and are saved.
- Lena exports CSV → every log with status, level, minutes saved and other factors.
- Sofia has had no log for 7+ days → she sees a nudge.
- Priya listed prior experience on ≥50% of logs → flagged for discounting.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 with SQLite (`prisma/dev.db`). To move to Postgres, change the datasource provider in `prisma/schema.prisma`, swap the driver adapter in `src/lib/db.ts`, and set `DATABASE_URL`.

## Where things are

- `prisma/schema.prisma`: data model · `prisma/seed.ts`: sample data
- `src/lib/calc.ts`: all calculations (skill %, minutes saved, benefit, return, projection, prior-experience flag)
- `src/app/actions.ts`: server actions (submit, resubmit, verify/return, settings) with role checks
- `src/app/{progress,log,approvals,insights}`: screens · `src/app/api/export`: CSV

See `docs/PROJECT_BRIEF.md` for the full brief and the phase plan.
