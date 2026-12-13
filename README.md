# Realise

Evidence that training is applied at work, and what it is worth.

Employees log each time they apply a course at work, managers verify the skill level they observed (L1 Applied once → L5 Mastery), and L&D sees verified time saved turned into realised benefit against training cost.

## Run it locally

Requires Node 20+ and a Postgres database (a free [Neon](https://neon.tech) database works, or local Postgres).

```bash
cp .env.example .env     # then set DATABASE_URL
npm run setup            # install, create tables, load sample data
npm run dev              # http://localhost:3000
```

Reset the sample data at any time with `npm run db:reset`.

## Deploy to Netlify

1. Create a free Postgres database (Neon: neon.tech, or Netlify DB) and copy its connection string.
2. In Netlify: **Add new project → Import from Git → Realise**.
3. Add an environment variable `DATABASE_URL` with that connection string, then deploy.

The first deploy creates the tables and loads the sample data automatically (`netlify.toml`); later deploys never overwrite existing data.

## Demo flow

Open **Who are you?** (tap your name in the top corner, then **Switch**) and tap a person. Phase 1 has no password.

| Viewing as | Role | Screens |
|---|---|---|
| Alex Morgan, Daniel Okafor, Priya Nair, Sam Chen, Sofia Reyes | Employee | My progress, Log application, Edit & resubmit |
| Jordan Blake, Maya Lindqvist | Manager | Approvals (own team only) |
| Lena Hart | L&D admin | Results (ROI per participant), Reports, CSV export, **Setup** (add people, courses and who takes which course) |

Things to try:
- Alex submits a log → it shows "Awaiting manager".
- Jordan verifies it at L4 → he must rate quality, independence and effect (1–5) and can confirm the value of the result Alex reports → Alex's ladder, ratings and confirmed value update.
- Lena's Reports and Results split realised benefit into time saved and manager-confirmed results, with a manager rating per participant.
- Jordan returns Daniel's or Alex's log (a comment is required) → the employee edits and resubmits.
- Lena changes the hourly rate or training cost → the KPIs update immediately and are saved.
- Lena exports CSV → every log with status, level, minutes saved and other factors.
- Sofia has had no log for 7+ days → she sees a nudge.
- Priya listed prior experience on ≥50% of logs → flagged for discounting.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 with Postgres (`DATABASE_URL`).

## Where things are

- `prisma/schema.prisma`: data model · `prisma/seed.ts`: sample data
- `src/lib/calc.ts`: all calculations (skill %, minutes saved, benefit, return, projection, prior-experience flag)
- `src/app/actions.ts`: server actions (submit, resubmit, verify/return, settings) with role checks
- `src/app/{progress,log,approvals,insights}`: screens · `src/app/api/export`: CSV

See `docs/PROJECT_BRIEF.md` for the full brief and the phase plan.
