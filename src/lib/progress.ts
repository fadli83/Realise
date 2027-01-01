// Encouragement for people back at work. It counts only what a superior verified, once for each behaviour,
// so sending more entries, scoring higher or claiming more RM earns nothing. Nobody is ranked.
import { daysBetween } from "./format";

type Work = { behaviourId: string; status: string; compliant: boolean | null; evidence: string; doneOn: Date | null };
const counts = (o: Work) => o.status === "verified" && o.compliant === true && o.evidence.trim() !== "";
/** Behaviours with at least one verified use that met the standard and has evidence. */
export const provenBehaviours = (work: Work[]) => new Set(work.filter(counts).map((o) => o.behaviourId));

export const LASTING_DAYS = 60;
export function progressOf(behaviours: { id: string }[], work: Work[], course: Date) {
  const done = provenBehaviours(work);
  const badges = [
    { name: "First verified use", how: "One piece of work that your superior verified", earned: done.size > 0 },
    { name: "Every step verified", how: "Each behaviour verified at least once", earned: behaviours.length > 0 && behaviours.every((b) => done.has(b.id)) },
    { name: "Still using it", how: `Verified use ${LASTING_DAYS} days or more after the course`, earned: work.some((o) => counts(o) && o.doneOn != null && daysBetween(course, o.doneOn) >= LASTING_DAYS) },
  ];
  return { done, badges };
}

/** One shared goal: every trained person in the team, every behaviour, verified once. */
export const teamGoal = (behaviours: { id: string }[], members: Work[][]) => ({
  done: members.reduce((t, w) => t + provenBehaviours(w).size, 0),
  of: members.length * behaviours.length,
});
