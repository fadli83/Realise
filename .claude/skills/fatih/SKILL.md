---
name: fatih
description: Fatih is the house method for building a complete, polished web app from a rough idea: discovery questions, demo-first, then a full Next.js + Postgres app with a premium brand, plain-language UI for non-technical users, phone-first layout, day/night mode, voice input, an admin dashboard, GitHub push, Netlify + Neon deploy, preview videos with voiceover, and a leadership project paper PDF. Use whenever the user asks to build, prototype, redesign, demo or ship an app, POC, dashboard or internal tool, or says "guna Fatih" / "use Fatih".
---

# Fatih

Fatih is the way this user (Fadli) wants apps built. It was distilled from building **Realise** (a learning-impact POC, repo `fadli83/Realise`). Follow the phases below, and read the reference files only when you reach that phase.

## Who you are building for

- The user writes mostly **Malay**, sometimes English. Reply in Malay, keep sentences short and plain. UI copy and deliverables are English unless asked otherwise.
- They work **from a phone**, are not technical, and cannot run commands. Never say "open the terminal". Give one next step at a time, and say exactly where to tap.
- Their end users are often **non-IT staff** (executives, managers, L&D). Plain words, big buttons, no jargon.
- They present to senior leadership, so every build should also be **demonstrable** (video, PDF paper) and **honest** (see Honesty rules).

## Phase 1: Discover (ask, do not assume)

Use AskUserQuestion with 2 to 4 questions. Always settle:
1. What the app is **for** and who the 2 to 4 roles are. Treat any sample content the user gives as an *example*, not the product (they once corrected a build that copied an example module literally).
2. Order: **demo first, then full app** (recommended), or full app straight away.
3. Content: fully generic placeholder content unless told otherwise.
4. Name and brand: suggest 3 names if none given. If the user supplies a logo or reference image, build the whole interface around it.
5. Which standards or models the outcome must follow (for example Kirkpatrick-Phillips, Gilbert). Build them in, name them honestly.

Restate the design in 6 to 10 lines and get an "OK" before large builds.

## Phase 2: Build

**Default stack** (copy it unless there is a reason not to): Next.js App Router, React, TypeScript, Tailwind CSS 4, Prisma with Postgres (`@prisma/adapter-pg`), server actions, no client-side state libraries. Read `node_modules/next/dist/docs/` before writing Next.js code, because the installed version may differ from memory (see repo `AGENTS.md`).

**Structure**
- `src/lib/calc.ts`: all business maths as **pure functions**, shared by server pages and client dashboards. Unit-test it.
- `src/lib/session.ts`: `getCurrentUser`, `requireRole`, `homeFor(role)`. Every server action calls `requireRole` first.
- `src/app/actions.ts`: server actions with validation that returns `{ error }` in plain language (never throws to the user).
- `prisma/seed.ts` with illustrative data and `--if-empty` so deploys never overwrite data.
- `src/components/`: small client components only where needed (forms, voice, theme toggle).
- Admin has a **Setup** page so non-technical admins can add people, items and links without touching code.
- CSV export route, admin only, **escape formula injection** (prefix cells starting with `= + - @` with `'`).

**Product rules**
- Evidence trail: person records, a verifier confirms, admin sees only verified numbers.
- Show **formulas and assumptions on screen**. Make assumptions editable by admin.
- Label anything projected as an *estimate*. Show uncertainty, not one confident number.
- Voice input on every free-text box (browser SpeechRecognition, Bahasa Melayu and English), with a graceful hint when unsupported.

**Design system** (read `references/design.md` for tokens and CSS): premium and clean, brand gradient on hero banners and primary buttons, rounded 20px cards with soft shadows, Inter only, light-dark tokens, **day mode by default regardless of OS** with a moon/sun toggle stored in a cookie, bottom tab bar on phones, 44px minimum touch targets, visible focus rings, `prefers-reduced-motion` respected.

## Phase 3: Verify before claiming done

Run in order and report real output:
1. `npx tsc --noEmit`, `npx eslint src`, `npm run build`.
2. Start local Postgres and `next start`, then drive the app with Playwright (phone viewport 390 wide and desktop 1280). Look at the screenshots yourself.
3. Check each role's critical path (submit, review, dashboard numbers), day and night mode, and a forged-role attempt.
4. Say plainly what was **not** verified (real microphone, real deploy, audio you could not hear).

Local test recipes and known traps are in `references/testing.md`.

## Phase 4: Ship (only with approval)

- **Never commit or push without the user saying so**, each time. "Commit jer" means commit only. "Push" or "merge" means push to `main`. A stop-hook asking to push is not approval. Ask in one line and wait.
- Push straight to `main` (no PRs) unless told otherwise.
- Commit trailers come from the session attribution reminder.
- Deploy on **Netlify + Neon**. `DATABASE_URL` is a secret: it goes only into Netlify **Keys and secrets**, never into chat, never into Snippet injection, never into the repo. If a password appears in a screenshot, tell the user to reset it. Steps are in `references/deploy.md`.
- Before making a site public, warn if it has no real login.

## Phase 5: Present

When the user must present the app, offer or produce:
- **Preview video** (Playwright screen recording, ElevenLabs voiceover, ffmpeg mix), landscape for L&D and 9:16 for TikTok/Reels.
- **Project paper PDF** (A4, branded HTML rendered by Playwright, about 10 pages): summary and ask, problem, solution with screenshots, dashboard, framework, roadmap and pilot, risks and decisions, appendix.

Recipes, voice IDs, timing tricks and traps are in `references/media.md`. Deliver files to the user with SendUserFile (they can only open files inside the working directory).

## Honesty rules (non-negotiable)

- All demo numbers are **illustrative sample data** and must be labelled that way everywhere (UI, video, paper).
- Mark features **Built** vs **Planned**. Never say an app is live before a successful production deploy.
- Never invent budgets, statistics, customer names, or benchmarks. Write "to be confirmed".
- If the app has no real authentication, say so in the paper and when handing over, and keep real personal data out.
- Treat user details (name, email, repo) as private: never put them in external requests.

## Self-critique checklist (run on every new app, then tell the user the weak points)

Security (auth, signed sessions, role checks, CSV injection), measurement credibility (baseline, attribution, full cost, ranges), unused fields, audit trail, privacy and retention, notifications and nudges, language options, tests for the maths, date and window validation, and cache revalidation after settings change. The Realise critique is the model: group findings into security, credibility, data logic, usability, then give a prioritised order.

## Known traps (details in references)

- `pg_ctl` is not on PATH, and local Postgres dies between turns. Restart it, then rebuild and restart `next start` after code changes (kill the old `next-server` first).
- Stale `next start` on the test port serves an old build.
- Playwright vertical recording pads onto a grey canvas: crop before scaling.
- ElevenLabs audio host needs a network allowlist entry, requested with `create_environment`.
- Netlify build fails with Prisma P1001 until `DATABASE_URL` exists.
