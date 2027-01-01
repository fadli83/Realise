import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { lateItems } from "./alerts";
import { today as todayMY } from "./format";
import { findOverlaps, overlapFor } from "./overlap";
import { adoption, adoptionByMonth, behaviourQuality, benefitCostRatio, estimateFactor, hasProof, hypotheticalValue, improvement, levelSummary, paybackMonths, roiPercent, suggestionFor, validation, valueOf, type ReadingIn, type UnitIn } from "./calc";

export const PICK_COOKIE = "realise_iv";

export const getPolicy = async () => (await db.policy.findUnique({ where: { id: 1 } })) ?? { id: 1, currency: "RM", spotCheckPercent: 10, largeClaimAmount: 10000 };

type Viewer = { id: string; role: string };
/** L&D sees every intervention. A sponsor sees those they sponsor or supply data for. */
export const visibleTo = (u: Viewer) => (u.role === "admin" ? {} : { OR: [{ sponsorId: u.id }, { dataOwnerId: u.id }] });

const loadOne = (id: string) =>
  db.intervention.findUnique({
    where: { id },
    include: {
      owner: true, sponsor: true, dataOwner: true,
      behaviours: { orderBy: { weight: "desc" } },
      enrolments: { include: { user: { include: { manager: true } } }, orderBy: { user: { name: "asc" } } },
      opportunities: { orderBy: { dueDate: "asc" } },
      metricValues: true,
      events: { orderBy: { at: "desc" } },
    },
  });
/** One intervention with everything in it, plus any other intervention that could claim the same saving. */
export async function loadFull(id: string) {
  const [iv, others, decisions] = await Promise.all([
    loadOne(id),
    db.intervention.findMany({
      where: { id: { not: id }, enrolments: { some: { user: { enrolments: { some: { interventionId: id } } } } } },
      include: { enrolments: { include: { user: { select: { name: true } } } }, metricValues: true },
    }),
    db.overlapDecision.findMany({ where: { OR: [{ aId: id }, { bId: id }] } }),
  ]);
  return iv && { ...iv, overlaps: findOverlaps(iv, others, decisions) };
}
export type Full = NonNullable<Awaited<ReturnType<typeof loadFull>>>;

export async function pickIntervention(user: Viewer) {
  const list = await db.intervention.findMany({ where: visibleTo(user), select: { id: true, title: true }, orderBy: { createdAt: "asc" } });
  const want = (await cookies()).get(PICK_COOKIE)?.value;
  const id = list.find((i) => i.id === want)?.id ?? list[0]?.id;
  return { list, iv: id ? await loadFull(id) : null };
}

/** All figures for one intervention, worked out from the records. Every screen and export uses this. */
export function summarise(iv: Full, policy: { largeClaimAmount: number }, today = todayMY()) {
  const slot = (s: string) => iv.metricValues.find((m) => m.slot === s) ?? null;
  const reading = (m: Full["metricValues"][number] | null): ReadingIn | null =>
    m && { before: m.beforeValue, beforeIsEstimate: m.beforeIsEstimate, beforeSource: m.beforeSource, after: m.afterValue, afterSource: m.afterSource };
  const team = iv.metricScope === "team";

  const people = iv.enrolments.map((e) => {
    const opps = iv.opportunities.filter((o) => o.enrolmentId === e.id);
    return { e, name: e.user.name, superior: e.user.manager?.name ?? "", opps, proof: hasProof(opps), factor: e.reviewLockedAt ? estimateFactor(e.trainingShare, e.confidence) : null };
  });

  const factors = people.map((p) => p.factor);
  const teamFactor = factors.length && factors.every((f) => f != null) ? (factors as number[]).reduce((a, b) => a + b, 0) / factors.length : null;
  const toUnit = (id: string, label: string, factor: number | null, proof: boolean): UnitIn => {
    const m = slot(id);
    return { id, label, reading: reading(m), factor, proof, checkStatus: m?.checkStatus ?? "", checkedAmount: m?.checkedAmount ?? null, overlap: overlapFor(iv.overlaps, id) };
  };
  const unitsIn = team ? [toUnit("team", "Whole team", teamFactor, people.some((p) => p.proof))] : people.map((p) => toUnit(p.e.id, p.name, p.factor, p.proof));

  const value = valueOf({
    units: unitsIn,
    comparison: { credible: iv.comparisonCredible, reading: reading(slot("comparison")) },
    lowerIsBetter: iv.lowerIsBetter, unitValue: iv.unitValue, largeClaim: policy.largeClaimAmount,
  });

  const n = people.length;
  const courseCost = iv.costPerPerson * n;
  const fullCost = courseCost + iv.paidTimePerPerson * n;
  const valid = validation(value.estimated, iv.validatedAmount, iv.validatedEstimate);
  // Freed-up time can go in too, because Finance decides whether it accepts the time as money.
  const financial = ["financial", "capacity", "avoidance"].includes(iv.impactClass);

  const rows = people.map((p) => {
    const m = team ? slot("team") : slot(p.e.id);
    const sent = p.opps.filter((o) => o.status !== "planned" && o.status !== "not_eligible").length;
    const change = improvement(reading(m), iv.lowerIsBetter);
    // An unopened submission gives nothing away, not even its barrier, until the superior's own view is saved.
    const barrier = [...p.opps].reverse().find((o) => o.barrier && o.status !== "verified" && !(o.status === "submitted" && !o.blindAt))?.barrier ?? "";
    return {
      ...p, sent, change, barrier,
      verified: p.opps.filter((o) => o.status === "verified" && o.compliant).length,
      unit: value.units.find((u) => u.id === (team ? "team" : p.e.id)) ?? null,
      suggestion: suggestionFor({ sent, proof: p.proof, before: p.e.levelBefore, now: p.e.levelNow, target: iv.targetLevel, change, barrier: !!barrier }),
    };
  });

  return {
    rows, value, slot,
    late: lateItems(iv, today),
    checksOpen: value.units.filter((u) => slot(u.id)?.afterValue != null && (slot(u.id)?.checkStatus === "open" || u.hold === "check_open")).length,
    overlapsOpen: iv.overlaps.filter((o) => o.slots.length && !o.decision).length,
    months: adoptionByMonth(iv.opportunities, today),
    adoption: adoption(iv.opportunities, today),
    quality: behaviourQuality(iv.behaviours, iv.opportunities),
    levels: levelSummary(people.map((p) => ({ before: p.e.levelBefore, now: p.e.levelNow, proof: p.proof })), iv.targetLevel),
    weightTotal: iv.behaviours.reduce((t, b) => t + b.weight, 0),
    hypothetical: hypotheticalValue(unitsIn.map((u) => ({ before: u.reading?.before ?? null })), iv.metricTarget, iv.unitValue, iv.lowerIsBetter),
    courseCost, fullCost, valid, financial,
    roi: valid.state === "valid" && financial ? roiPercent(valid.amount, fullCost) : null,
    bcr: valid.state === "valid" && financial ? benefitCostRatio(valid.amount, fullCost) : null,
    payback: valid.state === "valid" && financial ? paybackMonths(valid.amount, fullCost) : null,
    roiCourseOnly: valid.state === "valid" && financial ? roiPercent(valid.amount, courseCost) : null,
    flags: flagsFor(iv, rows.map((r) => ({ name: r.name, e: r.e, opps: r.opps, proof: r.proof })), slot, team),
  };
}
export type Summary = ReturnType<typeof summarise>;

/** Things L&D should look at. A flag is a question to ask, never a verdict. */
function flagsFor(
  iv: Full,
  people: { name: string; e: Full["enrolments"][number]; opps: Full["opportunities"]; proof: boolean }[],
  slot: (s: string) => Full["metricValues"][number] | null,
  team: boolean,
) {
  const out: { who: string; text: string }[] = [];
  const late = (d: Date | null) => !!d && d.getTime() > iv.startDate.getTime() + 864e5;
  for (const { name, e, opps, proof } of people) {
    if (late(e.levelBeforeLockedAt)) out.push({ who: name, text: "Starting level was entered after the programme began." });
    const jump = opps.find((o) => o.blindRating && o.quality && o.quality - o.blindRating >= 2);
    if (jump) out.push({ who: name, text: `Superior’s own view was ${jump.blindRating} of 5, then ${jump.quality} of 5 after reading the submission.` });
    if (e.levelBefore != null && e.levelNow != null) {
      if (e.levelNow - e.levelBefore >= 2) out.push({ who: name, text: "Moved up two levels or more in one programme." });
      if (e.levelNow > e.levelBefore && !proof) out.push({ who: name, text: "Level went up, but there is no verified evidence of use at work." });
    }
    if ((e.trainingShare ?? 0) >= 90 && (e.confidence ?? 0) >= 90) out.push({ who: name, text: "Superior credits almost everything to training, with almost full confidence." });
  }
  for (const o of iv.overlaps) {
    if (o.decision || o.slots.length) continue; // decided, or already waiting under "Same saving, two programmes"
    const who = o.names.join(", ");
    out.push({ who, text: o.sameMetric
      ? `Also in “${o.otherTitle}”, which measures the same result. Only one programme can count the saving.`
      : `Also in “${o.otherTitle}” at the same time. Check that both programmes do not take credit for the same change.` });
  }
  for (const [id, who] of [...(team ? [["team", "Whole team"]] : people.map((p) => [p.e.id, p.name])), ["comparison", "Comparison group"]]) {
    const m = slot(id);
    if (late(m?.beforeLockedAt ?? null)) out.push({ who, text: "The value before training was entered after the programme began." });
  }
  return out;
}
