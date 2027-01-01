// Made-up sample data. Nothing here describes a real person or company.
import type { PrismaClient } from "../generated/prisma/client";

const PS = "Problem Solving & Critical Thinking", SHOP = "Workshop: precision alignment";
const daysAgo = (n: number) => new Date(`${new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)}T12:00:00Z`);

/** Samples, including the two an early 2.0 preview created before they were marked. */
const sampleWhere = {
  OR: [{ isSample: true }, { title: { in: ["PLC Academy 6Es: records management", SHOP] }, sponsor: { email: "hana.idris@example.com" } }],
};

/** Replaces the sample programmes. People, and programmes that people created, are never deleted. */
export async function resetSample(db: PrismaClient) {
  await db.intervention.deleteMany({ where: sampleWhere });
  const person = async (name: string, department: string, role: string, managerId?: string) => {
    const email = `${name.toLowerCase().replace(" ", ".")}@example.com`;
    return db.user.upsert({ where: { email }, update: {}, create: { name, email, department, role, managerId } });
  };
  const lena = await person("Lena Hart", "Learning & Development", "admin");
  const hana = await person("Hana Idris", "Operations", "sponsor");
  const jordan = await person("Jordan Blake", "Operations", "manager");
  const maya = await person("Maya Lindqvist", "Corporate Services", "manager");
  const alex = await person("Alex Morgan", "Communications", "employee", jordan.id);
  const daniel = await person("Daniel Okafor", "Health & Safety", "employee", jordan.id);
  const sam = await person("Sam Chen", "Operations", "employee", jordan.id);
  const priya = await person("Priya Nair", "Finance", "employee", maya.id);
  const sofia = await person("Sofia Reyes", "People & Culture", "employee", maya.id);

  const enrol = (interventionId: string, userId: string, data: object = {}) => db.enrolment.create({ data: { interventionId, userId, ...data } });
  const level = (levelBefore: number, start: number, startProblem: string, levelBeforeSource: string) => ({ levelBefore, startProblem, levelBeforeSource, levelBeforeDate: daysAgo(start + 20), levelBeforeLockedAt: daysAgo(start + 5) });
  const review = (levelNow: number, levelNowNote: string, trainingShare: number, confidence: number, otherFactors: string[], ago: number) =>
    ({ levelNow, levelNowNote, trainingShare, confidence, otherFactors: JSON.stringify(otherFactors), reviewLockedAt: daysAgo(ago) });
  const verified = (ago: number, description: string, evidence: string, blindRating: number, quality: number, feedback: string) =>
    ({ status: "verified", dueDate: daysAgo(ago), doneOn: daysAgo(ago), submittedAt: daysAgo(ago), description, evidence, blindRating, blindAt: daysAgo(ago - 1), compliant: quality >= 4, quality, feedback, decidedAt: daysAgo(ago - 1) });

  const behaviour = (interventionId: string, name: string, success: string, evidenceNeeded: string, weight: number, wait: object = {}) => db.behaviour.create({ data: { interventionId, name, success, evidenceNeeded, weight, ...wait } });
  const scored = (enrolmentId: string, behaviours: { id: string }[], scores: number[]) => db.startScore.createMany({ data: behaviours.map((b, i) => ({ enrolmentId, behaviourId: b.id, score: scores[i] })) });
  const opp = (interventionId: string, enrolmentId: string, behaviourId: string, data: { dueDate: Date; [k: string]: unknown }) => db.opportunity.create({ data: { interventionId, enrolmentId, behaviourId, ...data } });
  const reading = (interventionId: string, slot: string, start: number, before: number, after: number | null, source: string, extra: object = {}) =>
    db.metricValue.create({ data: {
      interventionId, slot, kind: slot === "team" || slot === "comparison" ? slot : "person", enrolmentId: slot === "team" || slot === "comparison" ? null : slot,
      beforeValue: before, beforeSource: source, beforeDate: daysAgo(start + 10), beforeLockedAt: daysAgo(start + 5),
      ...(after == null ? {} : { afterValue: after, afterSource: source, afterDate: daysAgo(3), afterLockedAt: daysAgo(3), afterById: hana.id }), ...extra,
    } });


  // 1. The main demo case, part-way through: every role has something to do.
  // Two groups: three people trained about three months ago, two who attend in two weeks.
  const ps = await db.intervention.create({
    data: {
      isSample: true, createdAt: daysAgo(400), // first in every list
      title: PS, provider: "2-day programme", category: "behavioural", targetLevel: 2,
      businessProblem: "The same problems keep coming back because teams fix the symptom, not the cause.",
      ownerId: lena.id, sponsorId: hana.id, dataOwnerId: hana.id, startDate: daysAgo(92), reviewDate: daysAgo(2),
      metricName: "Repeat problems", metricUnit: "cases a month", metricTarget: 2, costPerPerson: 600, paidTimePerPerson: 800,
      unitValue: 200, unitValueBasis: "4 hours to handle one repeat case, at RM50 for one staff hour (made-up rate).",
      comparisonReason: "The people not trained yet do different work, so their results are not a fair comparison.",
      assumptions: "The amount of work stays about the same.", limitations: "Three people trained so far and one quarter of data. The course fee excludes SST.",
    },
  });
  const state = await behaviour(ps.id, "Write a clear problem statement", "Says what is wrong, where, since when and how big, using facts.", "A link to the written problem statement", 25);
  const why = await behaviour(ps.id, "Find the root cause with 5-Why", "Each why is backed by a fact, and the last one can be acted on.", "A link to the 5-Why sheet", 30);
  const fix = await behaviour(ps.id, "Take corrective action", "The action removes the root cause, with an owner and a date.", "A reference to the completed action", 25);
  const track = await behaviour(ps.id, "Track the result after the fix", "A measure is checked for at least four weeks after the fix.", "A link to the tracking sheet", 20, { followsId: fix.id, waitDays: 28 });
  const steps = [state, why, fix, track], soon = { courseDate: daysAgo(-14) };

  const eAlex = await enrol(ps.id, alex.id, { ...level(1, 92, "Late newsletter approvals", "Approval log"), ...review(2, "Led the 5-Why alone and now helps two colleagues with theirs.", 60, 80, ["New tool or template"], 1) });
  await scored(eAlex.id, steps, [3, 3, 4, 3]);
  await opp(ps.id, eAlex.id, state.id, verified(70, "Wrote a problem statement for late newsletter approvals.", "Team drive, PS-011", 4, 4, "Clear and based on facts."));
  await opp(ps.id, eAlex.id, why.id, verified(60, "Ran a 5-Why with the approvers. The cause was no agreed cut-off time.", "Team drive, 5W-011", 4, 5, "Each step had a fact behind it."));
  await opp(ps.id, eAlex.id, fix.id, verified(50, "Agreed a cut-off time and added a reminder.", "Action log, A-027", 4, 4, "Owner and date were set. Done on time."));
  await opp(ps.id, eAlex.id, track.id, verified(15, "Checked late approvals every week for five weeks.", "Team drive, tracker T-011", 3, 4, "Keep the tracker going for one more month."));
  await reading(ps.id, eAlex.id, 92, 6, 3, "Issue log");

  const eDaniel = await enrol(ps.id, daniel.id, level(0, 92, "Expired fire extinguishers", "Inspection report IR-031"));
  await scored(eDaniel.id, steps, [3, 2, 3, 2]);
  await opp(ps.id, eDaniel.id, state.id, verified(45, "Wrote a problem statement for missing safety tags.", "Safety drive, PS-014", 3, 4, "Good. Add how many tags next time."));
  await opp(ps.id, eDaniel.id, why.id, verified(20, "Ran a 5-Why on the missing safety tags. Nobody owned the restock.", "Safety drive, 5W-014", 3, 4, "Good. The last why is something we can fix."));
  await opp(ps.id, eDaniel.id, fix.id, { status: "submitted", dueDate: daysAgo(4), doneOn: daysAgo(3), submittedAt: daysAgo(3), description: "Named an owner for the missing safety tags and set a monthly restock date.", context: "Monthly safety check", evidence: "Action log, A-031" });
  await opp(ps.id, eDaniel.id, track.id, { dueDate: daysAgo(-10) });
  await reading(ps.id, eDaniel.id, 92, 5, 3, "Issue log");

  const eSam = await enrol(ps.id, sam.id, level(0, 92, "Wrong parts delivered", "Email thread with the supplier"));
  await scored(eSam.id, steps, [2, 1, 2, 1]);
  await opp(ps.id, eSam.id, state.id, { status: "revision", dueDate: daysAgo(12), doneOn: daysAgo(12), submittedAt: daysAgo(12), description: "Described why the weekly report is late.", blindRating: 2, blindAt: daysAgo(11), feedback: "Please add a link to the statement, and say since when.", decidedAt: daysAgo(11), barrier: "I cannot open the old issue log." });
  await opp(ps.id, eSam.id, why.id, { dueDate: daysAgo(-5) });
  await reading(ps.id, eSam.id, 92, 4, 5, "Issue log");

  // The second group. Priya's score is still missing, which shows why it must be collected before the course.
  const ePriya = await enrol(ps.id, priya.id, soon);
  await opp(ps.id, ePriya.id, state.id, { dueDate: daysAgo(-28) });
  const eSofiaPs = await enrol(ps.id, sofia.id, { ...soon, ...level(0, -14, "Slow onboarding forms", "HR request log"), levelBeforeDate: daysAgo(18), levelBeforeLockedAt: daysAgo(2) });
  await scored(eSofiaPs.id, steps, [3, 2, 2, 2]);
  await opp(ps.id, eSofiaPs.id, state.id, { dueDate: daysAgo(-28) });
  await reading(ps.id, eSofiaPs.id, 10, 4, null, "Issue log");
  await reading(ps.id, ePriya.id, 92, 5, null, "Issue log");

  // 2. A finished case with a comparison group and one result for the whole team.
  const shop = await db.intervention.create({
    data: {
      isSample: true, title: SHOP, provider: "In-house technical trainers", category: "technical", targetLevel: 2,
      businessProblem: "Too many pumps come back for rework after alignment.",
      ownerId: lena.id, sponsorId: hana.id, dataOwnerId: hana.id, startDate: daysAgo(130), reviewDate: daysAgo(40),
      metricName: "Rework or defects", metricUnit: "cases a month", metricScope: "team", metricTarget: 5, costPerPerson: 3000, paidTimePerPerson: 800,
      unitValue: 450, unitValueBasis: "Average cost to fix one case (made-up rate).",
      comparisonCredible: true, comparisonReason: "Workshop B does the same work on the same pump types and had no training in this period.",
      assumptions: "Both workshops had a similar workload.", limitations: "Two small teams, one quarter of data.",
      impactClass: "financial", impactNote: "Each case avoided saves parts and contractor hours that were being paid.",
      validatedAmount: 20000, validatedEstimate: 21600, validatedByName: "Finance reviewer (sample)", validatedRef: "Sample memo 01", validatedAt: daysAgo(30), realisedAmount: 5400, realisedRef: "Sample cost report",
    },
  });
  const align = await behaviour(shop.id, "Align to the agreed tolerance", "Final reading is inside tolerance and written on the job card.", "Job card number with the final reading", 70);
  const check = await behaviour(shop.id, "Check soft foot first", "Soft foot is measured and corrected before alignment.", "Job card number with the soft foot reading", 30);
  const eSofia = await enrol(shop.id, sofia.id, { ...level(1, 130, "Feed pump alignment", "Job card JC-377"), ...review(2, "Handles the difficult couplings alone.", 70, 70, [], 38) });
  const eSam2 = await enrol(shop.id, sam.id, { ...level(1, 130, "Cooling pump alignment", "Job card JC-365"), ...review(1, "Good on routine jobs, still needs help on new pump types.", 50, 60, ["Peer help"], 38) });
  await scored(eSofia.id, [align, check], [3, 3]);
  await scored(eSam2.id, [align, check], [3, 3]);
  for (const [e, n] of [[eSofia, 5], [eSam2, 4]] as const) {
    await opp(shop.id, e.id, align.id, verified(90, "Aligned the transfer pump after the bearing change.", `Job card JC-${n}12`, 4, n, "Reading inside tolerance."));
    await opp(shop.id, e.id, check.id, verified(70, "Measured and corrected soft foot before alignment.", `Job card JC-${n}40`, 3, 4, "Right order, clear record."));
  }
  await reading(shop.id, "team", 130, 12, 6, "Quality records", { checkStatus: "passed", checkReason: "large", checkNote: "Compared both months with the job cards.", checkedByName: lena.name, checkedAt: daysAgo(35), checkedAmount: 21600 });
  await reading(shop.id, "comparison", 130, 11, 9, "Quality records");
  await db.auditEvent.create({ data: { interventionId: shop.id, what: "Spot-check: Whole team", oldValue: "open", newValue: "Passed", reason: "Compared both months with the job cards.", byName: lena.name, at: daysAgo(35) } });
}
