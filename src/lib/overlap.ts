// Stops two programmes from counting the same saving. No database access here.
import { MONTHS } from "./constants";

export type ClaimIn = {
  id: string;
  title: string;
  metricName: string;
  metricScope: string;
  lowerIsBetter: boolean;
  unitValue: number | null;
  startDate: Date;
  reviewDate: Date;
  enrolments: { id: string; userId: string; user: { name: string } }[];
  metricValues: { slot: string; beforeValue: number; afterValue: number | null; afterLockedAt: Date | null }[];
};
export type DecisionIn = { aId: string; bId: string; keepId: string; people: string; reason: string; byName: string; at: Date };
export type Overlap = {
  otherId: string;
  otherTitle: string;
  names: string[];
  userIds: string[];
  sameMetric: boolean;
  /** Rows here that hold the same saving as a row there. Empty until both have a better result. */
  slots: string[];
  /** Rows here whose twin was recorded first, so these wait for a decision. */
  waiting: string[];
  decision: (DecisionIn & { state: "mine" | "theirs" | "separate" }) | null;
};

const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** A benefit is projected for 12 months after the review, so that is how long two claims can collide. */
const until = (c: ClaimIn) => new Date(c.reviewDate).setUTCMonth(c.reviewDate.getUTCMonth() + MONTHS);
const sameTime = (a: ClaimIn, b: ClaimIn) => a.startDate.getTime() <= until(b) && b.startDate.getTime() <= until(a);
const slotFor = (c: ClaimIn, userId: string) => (c.metricScope === "team" ? "team" : c.enrolments.find((e) => e.userId === userId)?.id ?? "");
const ids = (json: string): string[] => { try { const v = JSON.parse(json); return Array.isArray(v) ? v : []; } catch { return []; } };

/** When an RM claim was recorded for this row, or null if the row claims nothing. */
function claimedAt(c: ClaimIn, slot: string) {
  const m = c.metricValues.find((x) => x.slot === slot);
  if (!m || m.afterValue == null || !m.afterLockedAt || c.unitValue == null) return null;
  return (c.lowerIsBetter ? m.beforeValue - m.afterValue : m.afterValue - m.beforeValue) > 0 ? m.afterLockedAt.getTime() : null;
}

/** Other interventions with the same people at the same time. The claim recorded first keeps counting until L&D decides. */
export function findOverlaps(me: ClaimIn, others: ClaimIn[], decisions: DecisionIn[]): Overlap[] {
  return others.filter((o) => o.id !== me.id && sameTime(me, o)).flatMap((o) => {
    const shared = me.enrolments.filter((e) => o.enrolments.some((x) => x.userId === e.userId));
    if (!shared.length) return [];
    const sameMetric = key(me.metricName) === key(o.metricName);
    const slots = new Set<string>(), waiting = new Set<string>();
    if (sameMetric) for (const { userId } of shared) {
      const mine = slotFor(me, userId), here = claimedAt(me, mine), there = claimedAt(o, slotFor(o, userId));
      if (here == null || there == null) continue;
      slots.add(mine);
      if (there < here || (there === here && o.id < me.id)) waiting.add(mine);
    }
    const userIds = shared.map((e) => e.userId);
    const d = decisions.find((x) => (x.aId === me.id && x.bId === o.id) || (x.aId === o.id && x.bId === me.id));
    const covers = d && userIds.every((u) => ids(d.people).includes(u));
    return [{
      otherId: o.id, otherTitle: o.title, names: shared.map((e) => e.user.name), userIds, sameMetric, slots: [...slots], waiting: [...waiting],
      decision: d && covers ? { ...d, state: d.keepId === "" ? "separate" as const : d.keepId === me.id ? "mine" as const : "theirs" as const } : null,
    }];
  });
}

/** What the overlaps mean for one row of results. */
export function overlapFor(list: Overlap[], slot: string): "open" | "theirs" | null {
  if (list.some((o) => o.decision?.state === "theirs" && o.slots.includes(slot))) return "theirs";
  return list.some((o) => !o.decision && o.waiting.includes(slot)) ? "open" : null;
}
