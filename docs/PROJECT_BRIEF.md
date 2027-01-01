# Realise 2.0: project brief

Helping organisations turn learning investments into measurable workplace performance through targeted interventions and evidence-based evaluations. Realise is a diagnostic tool. People make the decisions.

## Roles

| Role (stored as) | Does | Cannot |
|---|---|---|
| L&D Owner (`admin`) | Sets up interventions, plans tasks, spot-checks, corrects locked values | Answer for the superior, check a number they entered |
| Employee (`employee`) | Sends what they applied, with evidence | Enter results or RM |
| Superior (`manager`) | Verifies work, confirms the level, estimates the training share | See a submission before giving their own view |
| Business Sponsor (`sponsor`) | Reviews the change, records Finance's validation | See interventions they are not linked to |

Each intervention also names a **data owner**, a sponsor or someone in L&D, who enters the before and after values.

## Main outcome: competency level

Not yet at Skill, Skill, Advance, Expert. The superior records the level before (locked, from a record dated on or before the start) and now. A rise counts only if the person also has verified evidence of use at work.

### Scores before and after

- **Before:** the superior scores one real problem from before the course on every behaviour, 1 to 5, with its record and date. It locks together with the starting level. “Cannot tell” keeps a behaviour out of the comparison.
- **Now:** the average of the superior's scores on verified work since the course. Nothing extra to fill in.
- The change uses only behaviours scored both times, with their weights.
- **Early evidence** is a score since the course. **Level confirmed** is the superior's review, about 90 days after the person's own course.
- The Competency page keeps this apart from impact and ROI.

### Groups

People with different course dates form different groups. Dates for records, work, reviews and overdue items follow each person's own course date. Costs count once a person has attended. People who have not attended can be the comparison group, with values from before they attend. The app refuses later values. This is fair only if the groups do similar jobs.

### Draft level guide (not agreed yet)

Skill: 3 or more on every behaviour, routine problem. Advance: 4 or more on every behaviour, new or harder problem, without help. Expert: coaches others or improves how the team solves problems. The superior decides.

### Behaviours that need time

A behaviour can wait for another one, such as tracking for four weeks after the fix. Until then it is “not due yet”: not missing, not overdue and not in the adoption rate.

## Encouragement

My progress, three badges and a team goal count only verified work that met the standard and has evidence, once for each behaviour. More entries, higher scores and RM earn nothing. Nobody is ranked.

## Calculations (12 months, all in `src/lib/calc.ts`)

- **BAR** = verified and compliant ÷ planned tasks that are due or sent. Work logged without a plan stays out.
- **Month by month** = the same adoption figures, by the month each task was due. They add up to BAR.
- **BQS** = Σ behaviour weight × average verified quality (1 to 5 shown as 20 to 100%). Unavailable until every behaviour has a score.
- **Comparison group**, when credible and complete: change in the trained group − change in the comparison group.
- **Superior's estimate**, otherwise: change × training share × confidence.
- **Worse results** show in full. They are never discounted or held back.
- **RM value** = credited change × RM per unit per month × 12. A team-wide metric counts once.
- **ROI** = (validated benefit − total cost) ÷ total cost, shown with and without paid class time. The cost of everyone who attended counts.
- **BCR** = validated benefit ÷ total cost. **Payback** = total cost ÷ monthly validated benefit, assuming it comes in evenly. Over 12 months, no number is given.
- Hypothetical, estimated, validated and realised values are always shown apart. Finance's validation lapses if the estimate changes.

## Controls against inflated input

1. **Split input.** Employees send activity only. The data owner enters results.
2. **Locked start.** Before values and levels lock on saving. Only L&D can correct them, with a reason, and both values stay visible.
3. **No evidence, no RM.** RM also needs a named record behind both values. An estimated starting value never supports RM.
4. **Superior answers first.** They rate what they have seen before each submission opens, and lock the level, training share and confidence before the RM value shows. By the level review they have already read the individual submissions.
5. **Spot-checks.** About 10% of results are picked at random on entry, plus every claim above RM10,000. Both settings can be changed. RM under an open check does not count.
6. **One saving, one programme.** If two programmes measure the same result for the same people, within 12 months of each other’s review, the claim recorded first keeps counting and the other is held until L&D decides, with a reason. Results are matched by name, so agree on one name per result. People who are in two programmes with different results get a flag only.

## Overdue work

The Overview lists what is late and who can act: planned work not sent, work not checked or fixed within 5 days, levels not recorded, and values not entered. The app sends no messages. The list can be copied into one.

## Mistakes

L&D can change a programme’s wording and review date, and add people. A programme can be deleted only until the first record is entered, so a poor result cannot be removed. Setup can also clear every programme when resetting the demo.

## Not built yet

- Individual accounts. Each group shares one demo password for now, so real data must stay out.
- One central database on Cloudflare (next step).
- Trend-line isolation, file uploads, automatic reminders, a leaderboard and links to other systems (Phase 2).

## Open decisions

1. The wording of each level, and what proves it. The app uses a draft guide. On its scale 3 means “meets most of it”, so check whether Skill should need 4.
2. The POC course is Problem Solving & Critical Thinking. Still open: the people, and its metric. The sample uses repeat problems a month, which is a suggestion.
3. Whether training cost includes paid class time. The app shows both.
4. Finance's standard RM rates, and whether Finance accepts freed-up time as money.
5. The RM amount above which every claim is checked.
