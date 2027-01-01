// Work that is past its date, grouped by who can act on it. No database access here.
import { courseDateOf, reviewDateOf } from "./competency";
import { daysBetween } from "./format";

export type LateIn = {
  startDate: Date;
  reviewDate: Date;
  metricScope: string;
  comparisonCredible: boolean;
  comparisonKind: string;
  dataOwner: { name: string };
  behaviours: { id: string; name: string }[];
  enrolments: { id: string; courseDate: Date | null; user: { name: string; manager: { name: string } | null }; levelBeforeLockedAt: Date | null; reviewLockedAt: Date | null }[];
  opportunities: { enrolmentId: string; behaviourId: string; status: string; dueDate: Date; submittedAt: Date | null; decidedAt: Date | null }[];
  metricValues: { slot: string; afterValue: number | null }[];
};
export type Late = { who: string; what: string; about: string[]; days: number };

/** A superior has this long to check work, and an employee to fix it, before it shows as late. */
export const REPLY_DAYS = 5;

export function lateItems(iv: LateIn, today: Date): Late[] {
  const out = new Map<string, Late>();
  const add = (who: string, what: string, about: string, since: Date, grace = 0) => {
    const days = daysBetween(since, today) - grace;
    if (days <= 0) return;
    const k = `${who}|${what}`, was = out.get(k);
    if (!was) out.set(k, { who, what, about: [about], days });
    else { was.days = Math.max(was.days, days); if (!was.about.includes(about)) was.about.push(about); }
  };
  const has = (slot: string) => iv.metricValues.find((m) => m.slot === slot);
  for (const e of iv.enrolments) {
    const boss = e.user.manager?.name ?? "No superior set";
    if (!e.levelBeforeLockedAt) add(boss, "Record the score and level before training", e.user.name, courseDateOf(iv, e));
    else if (!e.reviewLockedAt) add(boss, "Confirm the level now", e.user.name, reviewDateOf(iv, e));
    for (const o of iv.opportunities.filter((x) => x.enrolmentId === e.id)) {
      const name = iv.behaviours.find((b) => b.id === o.behaviourId)?.name ?? "";
      if (o.status === "planned") add(e.user.name, "Send planned work", name, o.dueDate);
      if (o.status === "revision" && o.decidedAt) add(e.user.name, "Fix and send again", name, o.decidedAt, REPLY_DAYS);
      if (o.status === "submitted" && o.submittedAt) add(boss, "Check work that was sent", e.user.name, o.submittedAt, REPLY_DAYS);
    }
  }
  const whole = (slot: string, name: string) => ({ slot, name, start: iv.startDate, review: iv.reviewDate });
  const rows = [...(iv.metricScope === "team" ? [whole("team", "Whole team")] : iv.enrolments.map((e) => ({ slot: e.id, name: e.user.name, start: courseDateOf(iv, e), review: reviewDateOf(iv, e) }))), ...(iv.comparisonCredible ? [{ ...whole("comparison", "Comparison group"), ...(iv.comparisonKind === "waiting" ? { review: new Date(Math.max(...iv.enrolments.map((e) => courseDateOf(iv, e).getTime()))) } : {}) }] : [])];
  for (const { slot, name, start, review } of rows) {
    const m = has(slot);
    if (!m) add(iv.dataOwner.name, "Enter the value before training", name, start);
    else if (m.afterValue == null) add(iv.dataOwner.name, "Enter the value after training", name, review);
  }
  return [...out.values()].sort((a, b) => b.days - a.days);
}
