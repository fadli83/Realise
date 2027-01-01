import test from "node:test";
import assert from "node:assert/strict";
import { adoption, adoptionByMonth, behaviourQuality, benefitCostRatio, estimateFactor, hypotheticalValue, levelSummary, paybackMonths, paybackText, ratioText, roiPercent, suggestionFor, validation, valueOf, type OppIn, type UnitIn, type ValueIn } from "./calc";
import { lateItems, type LateIn } from "./alerts";
import { courseDateOf, groupScores, guideSays, personScores, reviewDateOf, stageOf, trainedAgainstWaiting, withRealDueDates } from "./competency";
import { progressOf, teamGoal } from "./progress";
import { findOverlaps, overlapFor, type ClaimIn } from "./overlap";
import { CATEGORIES, METRICS } from "./constants";

const day = (n: number) => new Date(Date.UTC(2026, 0, n, 12));
const opp = (o: Partial<OppIn>): OppIn => ({ behaviourId: "a", dueDate: day(1), planned: true, status: "planned", evidence: "", compliant: null, quality: null, ...o });
const ok = (o: Partial<OppIn> = {}) => opp({ status: "verified", compliant: true, quality: 4, evidence: "file 12", ...o });
const unit = (o: Partial<UnitIn> = {}): UnitIn => ({
  id: "u", label: "U", factor: 0.48, proof: true, checkStatus: "", checkedAmount: null,
  reading: { before: 10, beforeIsEstimate: false, beforeSource: "time log", after: 4, afterSource: "time log" }, ...o,
});
const val = (o: Partial<ValueIn> = {}) => valueOf({ units: [unit()], comparison: { credible: false, reading: null }, lowerIsBetter: true, unitValue: 50, largeClaim: 10000, ...o });
const near = (a: number | null, b: number) => assert.ok(a != null && Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test("adoption counts planned, due and applicable opportunities only", () => {
  const a = adoption([ok(), ok({ compliant: false }), opp({ status: "rejected" }), opp({ status: "submitted", dueDate: day(20) }), opp({}),
    opp({ dueDate: day(20) }), opp({ status: "not_eligible" }), ok({ planned: false })], day(10));
  assert.equal(a.eligible, 5);
  near(a.bar, 20);
  near(a.coverage, 60);
  assert.equal(adoption([], day(1)).bar, null);
});

test("quality is weighted, and unavailable until every behaviour is verified", () => {
  const b = [{ id: "a", weight: 60 }, { id: "b", weight: 40 }];
  assert.equal(behaviourQuality(b, [ok()]).bqs, null);
  near(behaviourQuality(b, [ok({ quality: 5 }), ok({ quality: 3 }), ok({ behaviourId: "b", quality: 5 })]).bqs, 88);
});

test("a level rise without verified proof is not counted as movement", () => {
  const s = levelSummary([{ before: 1, now: 2, proof: true }, { before: 0, now: 1, proof: false }, { before: 1, now: null, proof: true }, { before: 2, now: 2, proof: true }], 2);
  assert.deepEqual(s, { total: 4, reviewed: 3, movedUp: 1, unsupported: 1, atTarget: 2 });
});

test("superior's estimate matches the worked example in the input form (RM1,728, 44%)", () => {
  const v = val({ units: [unit({ factor: estimateFactor(60, 80) })] });
  assert.equal(v.method, "estimate");
  near(v.estimated, 1728);
  near(roiPercent(v.estimated, 1200), 44);
  near(roiPercent(v.estimated, 2000), -13.6);
});

test("a credible comparison group replaces the estimate", () => {
  const c = { before: 10, beforeIsEstimate: false, beforeSource: "log", after: 9, afterSource: "log" };
  const v = val({ comparison: { credible: true, reading: c }, units: [unit({ factor: null })] });
  assert.equal(v.method, "comparison");
  near(v.estimated, 5 * 50 * 12);
  assert.equal(val({ comparison: { credible: false, reading: c } }).method, "estimate");
  assert.equal(val({ comparison: { credible: true, reading: { ...c, after: null } } }).method, "estimate");
});

test("RM is held back without evidence, record, real baseline, review or check", () => {
  const r = unit().reading!;
  const hold = (u: Partial<UnitIn>, o: Partial<ValueIn> = {}) => { const v = val({ units: [unit(u)], ...o }); assert.equal(v.estimated, 0); return v.units[0].hold; };
  assert.equal(hold({ proof: false }), "no_evidence");
  assert.equal(hold({ reading: { ...r, afterSource: " " } }), "no_record");
  assert.equal(hold({ reading: { ...r, beforeIsEstimate: true } }), "estimated_before");
  assert.equal(hold({ factor: null }), "waiting_superior");
  assert.equal(hold({ reading: { ...r, after: null } }), "no_result");
  assert.equal(hold({ checkStatus: "open" }), "check_open");
  assert.equal(hold({ checkStatus: "failed" }), "check_failed");
  assert.equal(hold({}, { unitValue: null }), "no_rate");
});

test("a large claim needs a passed check, and a check covers only the amount it saw", () => {
  assert.equal(val({ largeClaim: 1000 }).units[0].hold, "check_open");
  near(val({ largeClaim: 1000, units: [unit({ checkStatus: "passed", checkedAmount: 1728 })] }).estimated, 1728);
  assert.equal(val({ largeClaim: 1000, units: [unit({ checkStatus: "passed", checkedAmount: 900 })] }).units[0].hold, "check_open");
});

test("a worse result shows in full and is never held back", () => {
  const r = { ...unit().reading!, after: 12 };
  near(val({ units: [unit({ reading: r, proof: false, factor: null })] }).estimated, -1200);
});

test("higher-is-better metrics, target value and validation", () => {
  const r = { before: 60, beforeIsEstimate: false, beforeSource: "s", after: 70, afterSource: "s" };
  near(val({ lowerIsBetter: false, units: [unit({ reading: r, factor: 1 })] }).units[0].effect, 10);
  near(hypotheticalValue([{ before: 10 }, { before: 3 }, { before: null }], 4, 50, true), 3600);
  assert.equal(validation(1728, 1500, 1728).amount, 1500);
  assert.equal(validation(1900, 1500, 1728).state, "lapsed");
  assert.equal(validation(1900, null, null).state, "none");
});

test("BCR and payback", () => {
  near(benefitCostRatio(20000, 5000), 4);
  near(paybackMonths(20000, 7600), 4.56);
  assert.equal(ratioText(benefitCostRatio(20000, 7600)), "2.63 to 1");
  assert.equal(paybackText(paybackMonths(20000, 7600)), "4.6 months");
  assert.equal(paybackText(paybackMonths(1000, 1000)), "12.0 months");
  assert.equal(paybackText(paybackMonths(1000, 1100)), "Not within 12 months");
  assert.equal(paybackMonths(0, 100), null);
  assert.equal(benefitCostRatio(100, 0), null);
});

test("suggestions follow the input form's table", () => {
  const p = { sent: 2, proof: true, before: 1, now: 2, target: 2, change: 3, barrier: false };
  assert.match(suggestionFor({ ...p, sent: 0 }), /task at work/);
  assert.match(suggestionFor({ ...p, now: 1 }), /coaching/);
  assert.match(suggestionFor({ ...p, change: 0 }), /Check the metric/);
  assert.match(suggestionFor(p), /No more training/);
});

test("every category offers two suggested metrics", () => {
  for (const [key] of CATEGORIES) assert.equal(METRICS.filter((m) => m.category === key).length, 2, key);
});

test("adoption by month adds up to the headline figure", () => {
  const at = (m: number) => new Date(Date.UTC(2026, m, 15, 12)), now = at(3);
  const opps = [ok({ dueDate: at(0) }), opp({ dueDate: at(0) }), ok({ dueDate: at(2) }), opp({ dueDate: at(5) }), { ...ok({ dueDate: at(5) }), doneOn: at(3) }];
  const rows = adoptionByMonth(opps, now), all = adoption(opps, now);
  assert.deepEqual(rows.map((r) => [r.month.getUTCMonth(), r.compliant, r.eligible]), [[0, 1, 2], [1, 0, 0], [2, 1, 1], [3, 1, 1]]);
  assert.equal(rows.reduce((t, r) => t + r.eligible, 0), all.eligible);
  assert.equal(rows.reduce((t, r) => t + r.compliant, 0), all.compliant);
  assert.deepEqual(adoptionByMonth([], now), []);
});

const claim = (id: string, o: Partial<ClaimIn> = {}, lockedDay = 1): ClaimIn => ({
  id, title: id, metricName: "Repeat problems", metricScope: "person", lowerIsBetter: true, unitValue: 200, startDate: day(1), reviewDate: day(90),
  enrolments: [{ id: `${id}-sam`, userId: "sam", user: { name: "Sam" } }], metricValues: [{ slot: `${id}-sam`, beforeValue: 6, afterValue: 3, afterLockedAt: day(lockedDay) }], ...o,
});

test("the same saving counts in one programme only", () => {
  const a = claim("a", {}, 100), b = claim("b", { metricName: " repeat  PROBLEMS" }, 101);
  assert.equal(overlapFor(findOverlaps(a, [b], []), "a-sam"), null); // recorded first
  assert.equal(overlapFor(findOverlaps(b, [a], []), "b-sam"), "open");
  const d = (keepId: string, people = ["sam"]) => [{ aId: "a", bId: "b", keepId, people: JSON.stringify(people), reason: "", byName: "", at: day(1) }];
  assert.equal(overlapFor(findOverlaps(a, [b], d("b")), "a-sam"), "theirs");
  assert.equal(overlapFor(findOverlaps(b, [a], d("b")), "b-sam"), null);
  assert.equal(overlapFor(findOverlaps(b, [a], d("")), "b-sam"), null);
  assert.equal(overlapFor(findOverlaps(b, [a], d("", ["someone else"])), "b-sam"), "open"); // a new person needs a new decision
});

test("no clash without the same people, time, result or a gain", () => {
  const b = claim("b", {}, 101), clash = (a: ClaimIn) => overlapFor(findOverlaps(b, [a], []), "b-sam");
  assert.equal(clash(claim("a")), "open");
  assert.equal(clash(claim("a", { enrolments: [{ id: "x", userId: "priya", user: { name: "Priya" } }] })), null);
  assert.equal(clash(claim("a", { metricName: "Errors" })), null);
  assert.equal(clash(claim("a", { startDate: day(-900), reviewDate: day(-800) })), null);
  assert.equal(clash(claim("a", { metricValues: [{ slot: "a-sam", beforeValue: 3, afterValue: 4, afterLockedAt: day(1) }] })), null);
  assert.equal(clash(claim("a", { metricScope: "team", metricValues: [{ slot: "team", beforeValue: 9, afterValue: 4, afterLockedAt: day(1) }] })), "open");
});

test("a saving held for overlap adds nothing to the estimate", () => {
  for (const overlap of ["open", "theirs"] as const) {
    const v = val({ units: [unit({ overlap })] });
    assert.equal(v.estimated, 0);
    assert.equal(v.units[0].hold, overlap === "open" ? "overlap_open" : "overlap_theirs");
  }
  assert.equal(val({ units: [unit({ overlap: "theirs", reading: { before: 4, beforeIsEstimate: false, beforeSource: "l", after: 6, afterSource: "l" } })] }).estimated < 0, true); // a worse result still shows
});

test("late work is grouped by who can act", () => {
  const person = (id: string, o = {}) => ({ id, user: { name: id, manager: { name: "Boss" } }, levelBeforeLockedAt: day(1) as Date | null, reviewLockedAt: null, courseDate: null, ...o });
  const iv: LateIn = {
    startDate: day(1), reviewDate: day(50), metricScope: "person", comparisonCredible: false, comparisonKind: "", dataOwner: { name: "Data" }, behaviours: [{ id: "b", name: "Ask why" }],
    enrolments: [person("Ann"), person("Ben"), person("Cat", { levelBeforeLockedAt: null })],
    opportunities: [
      { enrolmentId: "Ann", behaviourId: "b", status: "planned", dueDate: day(57), submittedAt: null, decidedAt: null },
      { enrolmentId: "Ann", behaviourId: "b", status: "planned", dueDate: day(60), submittedAt: null, decidedAt: null },
      { enrolmentId: "Ben", behaviourId: "b", status: "submitted", dueDate: day(40), submittedAt: day(56), decidedAt: null },
    ],
    metricValues: [{ slot: "Ann", afterValue: 2 }, { slot: "Ben", afterValue: null }, { slot: "Cat", afterValue: 1 }],
  };
  assert.deepEqual(lateItems(iv, day(60)).map((l) => [l.who, l.what, l.about.join(), l.days]), [
    ["Boss", "Record the score and level before training", "Cat", 59], ["Boss", "Confirm the level now", "Ann,Ben", 10],
    ["Data", "Enter the value after training", "Ben", 10], ["Ann", "Send planned work", "Ask why", 3],
  ]);
  assert.deepEqual(lateItems(iv, day(1)), []);
});

const beh = (id: string, weight: number, followsId = "", waitDays = 0) => ({ id, name: id, weight, followsId, waitDays });
const work = (behaviourId: string, o = {}) => ({ enrolmentId: "e", behaviourId, status: "verified", dueDate: day(10), doneOn: day(10) as Date | null, quality: 4 as number | null, ...o });

test("the change compares only behaviours scored both times", () => {
  const b = [beh("fix", 75), beh("track", 25)];
  const s = personScores(b, [{ behaviourId: "fix", score: 2 }, { behaviourId: "track", score: 1 }], [work("fix"), work("fix", { quality: 5 }), work("track", { status: "submitted", quality: null })], () => "later");
  assert.deepEqual([s.both, s.before, s.after, s.change, s.rows[1].note], [1, 2, 4.5, 2.5, "later"]);
  near(s.startOnly, 1.75);
  assert.equal(personScores(b, [], [work("fix")], () => "").change, null);
  const full = personScores(b, [{ behaviourId: "fix", score: 2 }, { behaviourId: "track", score: 2 }], [work("fix"), work("track", { quality: 2 })], () => "");
  near(full.after, 3.5);
});

test("tracking a fix is not due until the weeks have passed", () => {
  const b = [beh("fix", 75), beh("track", 25, "fix", 28)], planned = work("track", { status: "planned", doneOn: null, quality: null, dueDate: day(15) });
  const due = (fix: object | null, now: Date, p = planned) => { const o = withRealDueDates(b, [...(fix ? [work("fix", fix)] : []), p], now).at(-1)!; return [o.dueDate.getTime(), o.waits]; };
  assert.deepEqual(due({}, day(20)), [day(38).getTime(), true]);
  assert.deepEqual(due({}, day(38)), [day(38).getTime(), false]);
  assert.deepEqual(due(null, day(20)), [day(48).getTime(), true]); // no fix yet
  assert.deepEqual(due({}, day(20), { ...planned, dueDate: day(60) }), [day(60).getTime(), true]);
});

test("groups, stages and the untrained comparison follow the course date", () => {
  const iv = { startDate: day(1), reviewDate: day(91) };
  assert.equal(courseDateOf(iv, { courseDate: null }).getTime(), day(1).getTime());
  assert.equal(reviewDateOf(iv, { courseDate: day(31) }).getTime(), day(121).getTime());
  const b = [beh("fix", 100)], a = personScores(b, [{ behaviourId: "fix", score: 2 }], [work("fix")], () => ""), w = personScores(b, [{ behaviourId: "fix", score: 3 }], [], () => "");
  const at = (now: Date) => [{ name: "A", course: day(1), scores: a }, { name: "W", course: day(31), scores: w }].map((p) => ({ ...p, stage: stageOf(p.course, now, false, p.scores), startDone: true, levelUp: false }));
  assert.deepEqual(at(day(20)).map((p) => p.stage), ["early", "waiting"]);
  assert.deepEqual(trainedAgainstWaiting(at(day(20))), { trained: 4, waiting: 3, behaviours: 1 });
  assert.equal(trainedAgainstWaiting(at(day(31))), null); // they attend, so they stop being a comparison
  const g = groupScores(at(day(20)), day(20));
  assert.deepEqual(g.map((x) => [x.trained, x.before, x.after, x.startOnly]), [[true, 2, 4, 2], [false, null, null, 3]]);
  assert.match(guideSays(a), /fits Advance if/);
  assert.match(guideSays(w), /No verified work/);
});

test("people in the comparison group use their superior's estimate", () => {
  const v = val({ units: [unit(), unit({ id: "w", ownEstimate: true, factor: 0.5 })], comparison: { credible: true, reading: { before: 10, beforeIsEstimate: false, beforeSource: "l", after: 8, afterSource: "l" } } });
  assert.deepEqual(v.units.map((u) => u.effect), [4, 3]);
  assert.equal(v.comparedEffect, 4);
});

test("badges and the team goal reward proof, not activity", () => {
  const steps = [{ id: "a" }, { id: "b" }], w = (behaviourId: string, o = {}) => ({ behaviourId, status: "verified", compliant: true as boolean | null, evidence: "file", doneOn: day(20) as Date | null, ...o });
  const earned = (x: ReturnType<typeof w>[]) => progressOf(steps, x, day(1)).badges.map((b) => b.earned);
  assert.deepEqual(earned([w("a", { status: "submitted", compliant: null }), w("a", { evidence: " " }), w("b", { compliant: false })]), [false, false, false]);
  assert.deepEqual(earned([w("a")]), [true, false, false]);
  assert.deepEqual(earned([w("a"), w("b", { doneOn: day(61) })]), [true, true, true]);
  assert.deepEqual(teamGoal(steps, [[w("a"), w("a"), w("a")], [w("b")]]), { done: 2, of: 4 }); // three entries for one behaviour count once
});
