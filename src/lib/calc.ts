// Pure calculations shared by every screen and export. No database access here.
import { MONTHS } from "./constants";

// ---------- Feature 1: application tracking ----------

export type OppIn = {
  behaviourId: string;
  dueDate: Date;
  planned: boolean;
  status: string;
  evidence: string;
  compliant: boolean | null;
  quality: number | null;
};

/** Counts toward the adoption rate: planned, still applicable, and either due or already sent. */
export const isEligible = (o: OppIn, today: Date) =>
  o.planned && o.status !== "not_eligible" && (o.status !== "planned" || o.dueDate <= today);

/** BAR = verified compliant ÷ eligible. Coverage = decided ÷ eligible. Null when nothing is eligible. */
export function adoption(opps: OppIn[], today: Date) {
  const eligible = opps.filter((o) => isEligible(o, today));
  const compliant = eligible.filter((o) => o.status === "verified" && o.compliant).length;
  const decided = eligible.filter((o) => o.status === "verified" || o.status === "rejected").length;
  const n = eligible.length;
  return {
    eligible: n,
    compliant,
    decided,
    bar: n ? (compliant / n) * 100 : null,
    coverage: n ? (decided / n) * 100 : null,
  };
}

/** The same adoption figures split by month, so a rise or a drop shows. Months with nothing due stay in, as zero. */
export function adoptionByMonth(opps: (OppIn & { doneOn?: Date | null })[], today: Date) {
  const at = (o: OppIn & { doneOn?: Date | null }) => (o.dueDate > today ? o.doneOn ?? today : o.dueDate); // sent early: the day it was done
  const key = (d: Date) => d.getUTCFullYear() * 12 + d.getUTCMonth();
  const rows = opps.filter((o) => isEligible(o, today)).map((o) => ({ k: key(at(o)), ok: o.status === "verified" && o.compliant === true }));
  if (!rows.length) return [];
  const from = Math.min(...rows.map((r) => r.k)), to = Math.max(...rows.map((r) => r.k));
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const mine = rows.filter((r) => r.k === from + i);
    return { month: new Date(Date.UTC(Math.floor((from + i) / 12), (from + i) % 12, 1, 12)), eligible: mine.length, compliant: mine.filter((r) => r.ok).length };
  });
}

/** BQS = Σ weight × average verified quality (1–5 as 20–100%). Null until every behaviour has a verified score. */
export function behaviourQuality(behaviours: { id: string; weight: number }[], opps: OppIn[]) {
  const rows = behaviours.map((b) => {
    const q = opps.filter((o) => o.behaviourId === b.id && o.status === "verified" && o.quality != null).map((o) => o.quality as number);
    return { id: b.id, weight: b.weight, average: q.length ? (q.reduce((a, x) => a + x, 0) / q.length) * 20 : null };
  });
  const missing = rows.filter((r) => r.average == null).length;
  const total = behaviours.reduce((t, b) => t + b.weight, 0);
  const ready = rows.length > 0 && missing === 0 && total === 100;
  return { rows, missing, bqs: ready ? rows.reduce((t, r) => t + (r.weight * (r.average as number)) / 100, 0) : null };
}

/** At least one verified, compliant application that carries evidence. */
export const hasProof = (opps: OppIn[]) => opps.some((o) => o.status === "verified" && o.compliant === true && o.evidence.trim() !== "");

// ---------- Main outcome: competency level ----------

export type LevelIn = { before: number | null; now: number | null; proof: boolean };
export const levelMoved = (l: LevelIn) => l.before != null && l.now != null && l.now > l.before;

export function levelSummary(people: LevelIn[], target: number) {
  const reviewed = people.filter((p) => p.before != null && p.now != null);
  const up = reviewed.filter(levelMoved);
  return {
    total: people.length,
    reviewed: reviewed.length,
    movedUp: up.filter((p) => p.proof).length, // counted only with verified proof of use
    unsupported: up.filter((p) => !p.proof).length,
    atTarget: reviewed.filter((p) => (p.now as number) >= target).length,
  };
}

// ---------- Features 2 and 3: isolation, value and ROI ----------

export type ReadingIn = { before: number; beforeIsEstimate: boolean; beforeSource: string; after: number | null; afterSource: string };
export type UnitIn = {
  id: string;
  label: string;
  reading: ReadingIn | null;
  /** training share × confidence as 0–1; null until the superior has answered */
  factor: number | null;
  proof: boolean;
  checkStatus: string;
  checkedAmount: number | null;
  /** "open" = another programme claimed the same saving first; "theirs" = L&D gave it to that programme */
  overlap?: "open" | "theirs" | null;
  /** This person is in the comparison group, so the superior's estimate is used for them instead. */
  ownEstimate?: boolean;
};
export type ValueIn = {
  units: UnitIn[];
  comparison: { credible: boolean; reading: ReadingIn | null };
  lowerIsBetter: boolean;
  unitValue: number | null;
  largeClaim: number;
};

/** Positive = better, whichever direction the metric runs. */
export const improvement = (r: ReadingIn | null, lowerIsBetter: boolean) =>
  r == null || r.after == null ? null : lowerIsBetter ? r.before - r.after : r.after - r.before;

export const estimateFactor = (share: number | null, confidence: number | null) =>
  share == null || confidence == null ? null : (share / 100) * (confidence / 100);

export type Hold = "no_result" | "waiting_superior" | "no_rate" | "estimated_before" | "no_record" | "no_evidence" | "check_open" | "check_failed" | "overlap_open" | "overlap_theirs";
export const HOLD_TEXT: Record<Hold, string> = {
  no_result: "Waiting for the result after training",
  waiting_superior: "Waiting for the superior’s review",
  no_rate: "No RM value, reported as intangible",
  estimated_before: "The value before training is only an estimate",
  no_record: "A value has no record behind it",
  no_evidence: "No verified evidence of use at work",
  check_open: "Waiting for an L&D spot-check",
  check_failed: "Did not pass the L&D spot-check",
  overlap_open: "Another programme may have claimed the same saving, so L&D must decide",
  overlap_theirs: "This saving is counted in another programme",
};

export type UnitOut = {
  id: string;
  label: string;
  change: number | null;
  effect: number | null; // change credited to training
  amount: number | null; // RM over 12 months
  counted: number; // RM allowed into the estimate
  hold: Hold | null;
  large: boolean;
};

/**
 * Comparison group (difference-in-differences) when it is credible and complete.
 * Otherwise the superior's estimate: change × training share × confidence.
 * A result that got worse is never discounted and never held back, so a drop always shows in full.
 */
export function valueOf(v: ValueIn) {
  const control = v.comparison.credible ? improvement(v.comparison.reading, v.lowerIsBetter) : null;
  const method: "comparison" | "estimate" = control != null ? "comparison" : "estimate";

  const units: UnitOut[] = v.units.map((u) => {
    const change = improvement(u.reading, v.lowerIsBetter);
    const out: UnitOut = { id: u.id, label: u.label, change, effect: null, amount: null, counted: 0, hold: null, large: false };
    if (change == null) return { ...out, hold: "no_result" };
    if (method === "comparison" && !u.ownEstimate) out.effect = change - (control as number);
    else if (change <= 0) out.effect = change;
    else if (u.factor == null) return { ...out, hold: "waiting_superior" };
    else out.effect = change * u.factor;

    if (v.unitValue == null) return { ...out, hold: "no_rate" };
    const amount = out.effect * v.unitValue * MONTHS;
    out.amount = amount;
    if (amount <= 0) return { ...out, counted: amount };

    out.large = amount > v.largeClaim;
    const r = u.reading as ReadingIn;
    const passed = u.checkStatus === "passed" && amount <= (u.checkedAmount ?? 0) + 0.5;
    if (u.overlap === "theirs") out.hold = "overlap_theirs";
    else if (r.beforeIsEstimate) out.hold = "estimated_before";
    else if (!r.beforeSource.trim() || !r.afterSource.trim()) out.hold = "no_record";
    else if (!u.proof) out.hold = "no_evidence";
    else if (u.checkStatus === "failed") out.hold = "check_failed";
    else if (u.checkStatus === "open" || (u.checkStatus === "passed" && !passed) || (out.large && !passed)) out.hold = "check_open";
    else if (u.overlap === "open") out.hold = "overlap_open";
    return { ...out, counted: out.hold ? 0 : amount };
  });

  const changes = units.map((u) => u.change).filter((x): x is number => x != null);
  const effects = units.map((u) => u.effect).filter((x): x is number => x != null);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const compared = units.filter((u, i) => method === "comparison" && !v.units[i].ownEstimate);
  return {
    method,
    comparedChange: avg(compared.map((u) => u.change).filter((x): x is number => x != null)),
    comparedEffect: avg(compared.map((u) => u.effect).filter((x): x is number => x != null)),
    known: effects.length,
    control,
    units,
    averageChange: avg(changes),
    averageEffect: avg(effects),
    estimated: units.reduce((t, u) => t + u.counted, 0),
    held: units.reduce((t, u) => t + (u.hold && u.amount != null ? u.amount : 0), 0),
    complete: units.length > 0 && units.every((u) => u.change != null),
  };
}

/** If the whole group reached its target. Hypothetical: a plan, never a result. */
export function hypotheticalValue(units: { before: number | null }[], target: number | null, unitValue: number | null, lowerIsBetter: boolean) {
  if (target == null || unitValue == null) return null;
  const known = units.filter((u) => u.before != null);
  if (!known.length) return null;
  return known.reduce((t, u) => t + Math.max(0, lowerIsBetter ? (u.before as number) - target : target - (u.before as number)), 0) * unitValue * MONTHS;
}

export const roiPercent = (benefit: number, cost: number) => (cost > 0 ? ((benefit - cost) / cost) * 100 : null);

/** Benefit-cost ratio: RM of benefit for each RM1 spent. */
export const benefitCostRatio = (benefit: number, cost: number) => (cost > 0 ? benefit / cost : null);

/** Months until the benefit covers the cost, assuming it comes in evenly over the 12 months. */
export const paybackMonths = (benefit: number, cost: number) => (benefit > 0 && cost > 0 ? cost / (benefit / MONTHS) : null);

/** The benefit is only projected for 12 months, so a longer payback is not given as a number. */
export const paybackText = (m: number | null) => (m == null ? "—" : m > MONTHS ? `Not within ${MONTHS} months` : `${m.toFixed(1)} months`);
export const ratioText = (r: number | null) => (r == null ? "—" : `${r.toFixed(2)} to 1`);

/** Finance's figure stands only while the estimate it was based on is unchanged. */
export function validation(estimated: number, amount: number | null, basedOn: number | null) {
  if (amount == null || basedOn == null) return { state: "none" as const, amount: 0 };
  if (Math.abs(estimated - basedOn) > 0.5) return { state: "lapsed" as const, amount: 0 };
  return { state: "valid" as const, amount };
}

// ---------- Generic suggestions ----------

export function suggestionFor(p: { sent: number; proof: boolean; before: number | null; now: number | null; target: number; change: number | null; barrier: boolean }) {
  if (p.barrier) return "Talk about the barrier they raised and agree how to remove it.";
  if (!p.sent) return "Give them a task at work that uses the skill.";
  if (p.now == null || p.before == null) return p.proof ? "Keep practising. The superior reviews the level next." : "Give feedback on what they sent, so the next one meets the standard.";
  if (p.now <= p.before) return p.now >= p.target ? "Already at the target level. Move them to harder work." : "Arrange coaching or a follow-up session.";
  if (p.change != null && p.change <= 0) return "The level moved but the metric did not. Check the metric and what else changed before sending more people.";
  if (p.now >= p.target) return "Target level reached. No more training needed on this skill.";
  return "Moving up. Plan harder tasks to reach the target level.";
}

// ---------- Small helpers ----------

export const parseFactors = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
export const money = (v: number, currency = "RM") => `${v < 0 ? "−" : ""}${currency}${Math.abs(Math.round(v)).toLocaleString("en-US")}`;
export const pct = (v: number | null, sign = false) => (v == null ? "—" : `${v < 0 ? "−" : sign && v > 0 ? "+" : ""}${Math.abs(Math.round(v))}%`);
export const numText = (v: number | null) => (v == null ? "—" : `${v < 0 ? "−" : ""}${Math.abs(Math.round(v * 100) / 100).toLocaleString("en-US")}`);
