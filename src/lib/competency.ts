// Competency before and after training, scored by the superior on real work. Kept apart from impact and ROI.
// No database access here.
import { daysBetween, fmtDate } from "./format";

type Dated = { startDate: Date; reviewDate: Date };
/** Groups in one programme differ only by their course date. Without one, a person attends on the start date. */
export const courseDateOf = (iv: Dated, e: { courseDate: Date | null }) => e.courseDate ?? iv.startDate;
/** Every group gets the same time between its course and its level review. */
export const reviewDateOf = (iv: Dated, e: { courseDate: Date | null }) => new Date(courseDateOf(iv, e).getTime() + iv.reviewDate.getTime() - iv.startDate.getTime());

type Opp = { enrolmentId: string; behaviourId: string; status: string; dueDate: Date; doneOn: Date | null; quality: number | null };
type Beh = { id: string; name: string; weight: number; followsId: string; waitDays: number };
const SENT = ["submitted", "verified", "revision"];

/** First day a person can show a behaviour that needs time, such as tracking a fix. Null = the earlier work is not done yet. */
export function opensOn(b: Beh, opps: Opp[], enrolmentId: string): Date | null {
  const first = opps.filter((o) => o.enrolmentId === enrolmentId && o.behaviourId === b.followsId && SENT.includes(o.status) && o.doneOn).map((o) => (o.doneOn as Date).getTime());
  return first.length ? new Date(Math.min(...first) + b.waitDays * 864e5) : null;
}

/** A planned task that needs time is never due before that time has passed, so it is not shown as missing. */
export function withRealDueDates<O extends Opp>(behaviours: Beh[], opps: O[], today: Date): (O & { waits: boolean })[] {
  return opps.map((o) => {
    const b = behaviours.find((x) => x.id === o.behaviourId);
    if (o.status !== "planned" || !b?.followsId) return { ...o, waits: false };
    const from = opensOn(b, opps, o.enrolmentId) ?? new Date(today.getTime() + b.waitDays * 864e5);
    return { ...o, dueDate: new Date(Math.max(o.dueDate.getTime(), from.getTime())), waits: from > today };
  });
}

/** Why a behaviour has no score since the course, in words. */
export function noScoreYet(behaviours: Beh[], opps: Opp[], enrolmentId: string, course: Date, today: Date) {
  return (b: Beh) => {
    if (course > today) return "";
    if (!b.followsId) return "Not scored yet";
    const from = opensOn(b, opps, enrolmentId), first = behaviours.find((x) => x.id === b.followsId)?.name ?? "the step before";
    return from == null ? `Not due yet. It starts ${b.waitDays} days after “${first}”` : from > today ? `Not due yet. It can be checked from ${fmtDate(from)}` : "Not scored yet";
  };
}

export type ScoreRow = { id: string; name: string; weight: number; before: number | null; after: number | null; note: string };
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
/** Weighted average, 1 to 5, over the behaviours that have a value. */
const weighted = (rows: { weight: number; v: number | null }[]) => {
  const r = rows.filter((x): x is { weight: number; v: number } => x.v != null), w = r.reduce((t, x) => t + x.weight, 0);
  return w ? r.reduce((t, x) => t + x.weight * x.v, 0) / w : null;
};

/**
 * Before: one real problem from before the course. After: the average of the superior's scores on verified work since.
 * The change compares only behaviours scored both times, so a missing score never looks like a gain or a loss.
 */
export function personScores(behaviours: Beh[], start: { behaviourId: string; score: number }[], opps: Opp[], opens: (b: Beh) => string) {
  const rows: ScoreRow[] = behaviours.map((b) => {
    const after = mean(opps.filter((o) => o.behaviourId === b.id && o.status === "verified" && o.quality != null).map((o) => o.quality as number));
    return { id: b.id, name: b.name, weight: b.weight, before: start.find((s) => s.behaviourId === b.id)?.score ?? null, after, note: after == null ? opens(b) : "" };
  });
  const both = rows.filter((r) => r.before != null && r.after != null);
  const before = weighted(both.map((r) => ({ weight: r.weight, v: r.before }))), after = weighted(both.map((r) => ({ weight: r.weight, v: r.after })));
  return { rows, both: both.length, before, after, change: before != null && after != null ? after - before : null, startOnly: weighted(rows.map((r) => ({ weight: r.weight, v: r.before }))) };
}
export type Scores = ReturnType<typeof personScores>;

export type Stage = "waiting" | "none" | "early" | "confirmed";
export const STAGE_TEXT: Record<Stage, string> = { waiting: "Not trained yet", none: "No score after training yet", early: "Early evidence", confirmed: "Level confirmed" };
export const stageOf = (course: Date, today: Date, reviewed: boolean, scores: Scores): Stage =>
  reviewed ? "confirmed" : course > today ? "waiting" : scores.rows.some((r) => r.after != null) ? "early" : "none";

type Person = { name: string; course: Date; stage: Stage; scores: Scores; startDone: boolean; levelUp: boolean };
/** One row per course date, earliest first. */
export function groupScores(people: Person[], today: Date) {
  const dates = [...new Set(people.map((p) => p.course.getTime()))].sort((a, b) => a - b);
  return dates.map((d) => {
    const mine = people.filter((p) => p.course.getTime() === d), paired = mine.filter((p) => p.scores.change != null);
    return {
      course: new Date(d), trained: new Date(d) <= today, daysSince: daysBetween(new Date(d), today), people: mine.length, names: mine.map((p) => p.name),
      paired: paired.length, before: mean(paired.map((p) => p.scores.before as number)), after: mean(paired.map((p) => p.scores.after as number)),
      improved: paired.filter((p) => (p.scores.change as number) > 0).length,
      startOnly: mean(mine.map((p) => p.scores.startOnly).filter((x): x is number => x != null)),
      startMissing: mine.filter((p) => !p.startDone).map((p) => p.name),
      confirmed: mine.filter((p) => p.stage === "confirmed").length, movedUp: mine.filter((p) => p.levelUp).length,
    };
  });
}
export type Group = ReturnType<typeof groupScores>[number];

/**
 * People trained, now, against people who have not attended yet, on the behaviours both have scores for.
 * It stops by itself on the day the second group attends, because then nobody is untrained.
 */
export function trainedAgainstWaiting(people: Person[]) {
  const trained = people.filter((p) => p.stage !== "waiting"), waiting = people.filter((p) => p.stage === "waiting");
  const rows = (people[0]?.scores.rows ?? []).map((b, i) => ({
    weight: b.weight,
    now: mean(trained.map((p) => p.scores.rows[i].after).filter((x): x is number => x != null)),
    not: mean(waiting.map((p) => p.scores.rows[i].before).filter((x): x is number => x != null)),
  })).filter((r) => r.now != null && r.not != null);
  if (!rows.length) return null;
  return { trained: weighted(rows.map((r) => ({ weight: r.weight, v: r.now }))) as number, waiting: weighted(rows.map((r) => ({ weight: r.weight, v: r.not }))) as number, behaviours: rows.length };
}

/** DRAFT guide, not agreed yet. It informs the superior, who still decides. */
export const LEVEL_GUIDE = [
  "Below 3 on at least one behaviour",
  "3 or more on every behaviour, on a routine problem",
  "4 or more on every behaviour, on a new or harder problem, without help",
  "Coaches others, or improves how the team solves problems",
] as const;
export function guideSays(scores: Scores) {
  const a = scores.rows.map((r) => r.after), known = a.filter((x): x is number => x != null);
  if (!known.length) return "No verified work is scored yet, so the scores cannot guide you.";
  const low = Math.min(...known);
  if (low < 3) return "At least one score is below 3, which fits Not yet at Skill.";
  if (known.length < a.length) return `${known.length} of ${a.length} behaviours are scored, so the guide is not complete yet.`;
  return low >= 4 ? "Every score is 4 or more. That fits Advance if the problem was new or harder and they had no help. Otherwise it fits Skill." : "Every score is 3 or more, which fits Skill.";
}
export const scoreText = (v: number | null) => (v == null ? "—" : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ""));
