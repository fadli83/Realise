import test from "node:test";
import assert from "node:assert/strict";
import { adoption, behaviourQuality, benefitCostRatio, estimateFactor, hypotheticalValue, levelSummary, paybackMonths, paybackText, ratioText, roiPercent, suggestionFor, validation, valueOf, type OppIn, type UnitIn, type ValueIn } from "./calc";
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
