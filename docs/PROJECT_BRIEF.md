# Realise — Project Brief

## 1. Problem and goal

- **Current practice:** L&D runs a sampling study that correlates learning hours with individual performance ratings.
- **Pain:** We cannot quantify the *realised benefit* of training, so we cannot justify the training budget and spend.
- **Goal:** Justify the annual training budget and annual training spend with evidence.
- **Scope:** On-the-job activities that relate to individual performance, expressed as a skill percentage on a range from "applied once" to "mastery".
- **Pilot:** 5 employees, 1 month, 1 measurable work outcome per employee.

The app separates three kinds of evidence:
1. **Evidence of learning:** the employee gained or improved a capability (course completed, quiz score).
2. **Evidence of application:** the employee used it at work (logged by the employee, verified by the manager).
3. **Evidence of performance:** an observable work result improved (time saved against baseline, quality).

It also records **other factors** that might explain the improvement (prior experience, manager support, change in work assignment, peer help, new tool or template), so the training effect is not overstated.

## 2. Users and roles

| Role | What they do |
|---|---|
| Employee | Sees their commitment and skill ladder; logs each on-the-job application with evidence |
| Manager | Verifies or returns logs; records the skill level observed |
| L&D admin | Sets up participants, courses, commitments and baselines; views the dashboard; exports data |

## 3. Skill scale (manager-verified)

| Level | Label | Meaning | Skill % |
|---|---|---|---|
| L0 | Not yet | No verified application | 0% |
| L1 | Applied once | Applied at work once | 20% |
| L2 | With guidance | Applied with guidance | 40% |
| L3 | Independent | Applied independently, repeatedly | 60% |
| L4 | Consistent | Consistent quality, little correction | 80% |
| L5 | Mastery | Teaches others or improves the method | 100% |

The current level of a commitment is the highest level among its **verified** logs.

## 4. Core flow

```
L&D admin
  └─ create participant → assign course → define 1 work outcome + baseline (minutes per task) → set 30-day window
Employee
  └─ completes course (evidence of learning)
  └─ does the task at work → submits an application log
        (what I did, date, minutes taken, evidence link, self-rated quality 1–5, other factors)
        status = PENDING
Manager
  └─ reviews log → VERIFY (choose level L1–L5 + comment) → status = VERIFIED
               or RETURN (comment required)            → status = RETURNED → employee edits and resubmits
System
  └─ recalculates skill level, minutes saved, realised benefit
L&D dashboard
  └─ average skill %, verified applications, hours saved, realised benefit, return on cost, other-factor counts
  └─ CSV export for the pilot report
```

## 5. Data model

- **User**: id, name, email, department, role (`employee` | `manager` | `admin`), managerId
- **Course**: id, title, provider, hours, cost
- **Commitment**: id, employeeId, courseId, workOutcome, baselineMinutes, startDate, endDate, courseCompletedAt, quizScore
- **ApplicationLog**: id, commitmentId, date, description, minutesTaken, evidence, selfQuality (1–5), reflection, otherFactors (string[]), outcomeType (`cost` | `revenue` | `errors` | `quality` | `other`, optional), outcomeNote, outcomeValue (employee estimate), confirmedValue (manager-confirmed), rubric (manager ratings 1–5 for quality, independence, effect on the work result), observation, status (`pending` | `verified` | `returned`), verifiedLevel (1–5, null until verified), managerComment, verifiedBy, verifiedAt, createdAt
- **Settings**: costRatePerHour (default 85), pocTrainingCost, currencySymbol (default `$`), expectedAppsPerYear (default 24)

## 6. Calculations

- `minutesSaved(log) = max(0, baselineMinutes − minutesTaken)`, verified logs only
- `hoursSaved(commitment) = Σ minutesSaved / 60`
- `resultsValue = Σ confirmedValue`, verified logs only (money saved or earned beyond time saved, as confirmed by the manager; 0 = not due to the course)
- `realisedBenefit = Σ hoursSaved × costRatePerHour + resultsValue`
- `managerRating` = average of the three rubric scores across a participant's verified logs
- `returnOnCost % = (realisedBenefit − trainingCost) / trainingCost × 100`
- **Annualised projection** = benefit per verified application × expected applications per person per year × participants. Always labelled as a projection, separate from realised benefit.
- `skill % = currentLevel × 20`
- Flag a commitment when ≥50% of its logs list "Prior experience", so L&D can discount it.

## 7. Screens (English UI, mobile-first)

1. **My progress** (employee home): course, work outcome, baseline, 5-step skill ladder with "You are here", the three evidence counters, days left, "+ Log a new application", recent logs with status chips, the manager's ratings, observation and confirmed result value, edit-and-resubmit for returned logs.
2. **Log application** (form): fields from section 5, including a reflection (what went well, what to do differently) and an optional measurable result (what improved, what changed, rough value); title "I used what I learned". Voice input: a mic button beside "What I did" and "Reflection" for dictation in Bahasa Melayu or English (browser speech recognition; Chrome, Edge, Safari).
3. **Approvals** (manager queue): pending logs for the manager's own team only; level defaults to current + 1; the result the employee reports; three 1–5 ratings of what the manager observed (required to approve); what they saw; the value of the result they can confirm; comment; Verify / Return.
4. **L&D insights**: KPI row (average skill, verified applications, realised benefit, return on training cost), per-participant level bars, other-factor counts, detail table, editable assumptions, projection, CSV export.
5. **Admin panel** (black, gold and red): how much of the training cost has been recovered, KPIs (realised benefit, cost, return, % recovered, annual projection), cumulative benefit against cost with pace to day 30, cost recovered per participant against a break-even line, a needs-attention list (inactive 7+ days, prior-experience flag, returned logs, pending verifications), and a searchable, sortable participant table with ROI, status and expandable history.
6. **Admin setup**: create, edit and delete users, courses and commitments (Phase 2).

Reminder: if an employee has logged nothing for 7 days during the window, show a nudge on their home screen (email/Teams notification is Phase 2).

## 8. Design

Refined editorial: pure white ground, ink `#14161a`, deep teal `#0b5d63`, amber for pending, brick red for returned. Headings and key figures in Libre Caslon Text, body in Inter. Fine hairline rules, tabular figures, quiet cards, no heavy shadows. Light and dark themes.

## 9. Phases

**Phase 1: pilot app (built)**
- Data model and seed data; role switcher instead of sign-in
- Screens 1–4, calculations, CSV export; runs locally with `npm run dev`

**Phase 2: pilot-ready**
- Real sign-in (SSO, e.g. Microsoft Entra ID), admin setup screen
- Teams/email reminders, audit trail of verifications
- Deploy to an internal server or approved cloud

**Phase 3: scale**
- Multiple commitments per employee, link to performance ratings, cohort comparison (trained vs not trained), integration with existing L&D systems

## 10. Phase 1 acceptance criteria

- [x] Employee can submit a log; it shows as "Awaiting manager"
- [x] Manager can verify with a level; the employee's ladder and % update immediately
- [x] Manager can return a log with a comment; the employee can edit and resubmit
- [x] Only verified logs count in the dashboard
- [x] Changing the hourly rate or training cost updates the dashboard instantly
- [x] CSV export contains every log with status, level, minutes saved and other factors
- [x] Works on a 360px-wide phone screen

## 11. Open questions for the team

1. Which one measurable work outcome per participant?
2. What hourly rate does Finance accept for time saved?
3. Does the existing process or earlier study already capture any of these fields? (avoid duplication)
4. Who verifies: direct manager only, or also a peer or subject-matter expert?
5. Where may the app be hosted, and is SSO required for the pilot?
