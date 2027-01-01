# Realise 2.0

Did people apply what they learned, what changed at work, and what value can we credibly show?

The main outcome is the **competency level**: Skill, then Advance, then Expert. ROI sits beside it and uses only a benefit that Finance has validated. Version 2.0 follows the REALISE Quick Start Playbook.

## Run it locally

Requires Node 20+ and a Postgres database.

```bash
cp .env.example .env     # then fill in every value
npm run setup            # install, create tables, load sample data
npm run dev              # http://localhost:3000
npm test                 # checks the calculations
```

`npm run db:reset` does the same as **Setup > Reset the demo**. It never deletes people, version 1.0 records or programmes that people created.

## Deploy to Netlify

Set `DATABASE_URL`, `DEMO_PASSWORD_USER`, `DEMO_PASSWORD_SUPERIOR`, `DEMO_PASSWORD_BUYER` and `SESSION_SECRET` in Netlify, then deploy. Each deploy adds any missing tables and loads the sample only when no intervention exists. Version 1.0 tables and records are kept.

## The six steps

Enter the demo password for your role, then tap your name. Employees, superiors, and L&D with sponsors each share one password. Enter all three to switch freely while presenting. Shared passwords do not prove who someone is, so use made-up data only.

Before a presentation, L&D can open **Setup > Reset the demo** to put the sample programmes back to their starting point, and to delete programmes made during practice.

| Step | Role (sample person) | Screen |
|---|---|---|
| 1. Set up the intervention | L&D Owner (Lena Hart) | Plan > New intervention |
| 2. Agree behaviours and plan tasks | L&D Owner | Plan > Behaviours and tasks |
| 3. Use it at work and send evidence | Employee (Alex, Daniel, Sam; Priya and Sofia attend later) | Home, Add |
| 4. Verify the work and confirm the level | Superior (Jordan Blake, Maya Lindqvist) | To review |
| 5. Measure the change and isolate the training effect | Data owner and Business Sponsor (Hana Idris), L&D Owner | Isolation |
| 6. Classify the impact, validate with Finance, report | Business Sponsor, L&D Owner | Value, Reports |

L&D also has **Checks** for spot-checks, savings claimed by two programmes, flags, corrections and the change record.

L&D and sponsors see scores before and after the course under **Competency**. The sample programme has two groups: one already trained, one that attends two weeks after the reset.

## Where things are

- `src/lib/calc.ts`: every calculation, tested in `src/lib/calc.test.ts`
- `src/lib/data.ts`: loads one intervention and works out its figures for all screens and exports
- `src/lib/overlap.ts`, `src/lib/alerts.ts`: savings claimed twice, and overdue work
- `src/lib/competency.ts`, `src/lib/progress.ts`: scores before and after, groups, badges and the team goal
- `src/app/actions.ts`: every change, with role checks and locks
- `prisma/schema.prisma`, `prisma/seed.ts`: data model and sample data
- `docs/PROJECT_BRIEF.md`: rules, formulas and open decisions

Stack: Next.js 16, TypeScript, Tailwind CSS 4, Prisma 7 with Postgres.
