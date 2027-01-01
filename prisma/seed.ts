// Made-up sample data. Nothing here describes a real person or company.
//   --if-empty  used on every deploy: adds the sample only when there is no intervention yet.
//   (no flag)   `npm run db:reset`: clears the version 2.0 tables and loads the sample again.
// Neither one touches the tables of version 1.0 or deletes a person.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/realise" }),
});

const daysAgo = (n: number) => new Date(`${new Date(Date.now() - n * 864e5).toISOString().slice(0, 10)}T12:00:00Z`);

async function main() {
  if (process.argv.includes("--if-empty")) {
    if ((await db.intervention.count()) > 0) return console.log("Interventions already exist; skipping the sample.");
  } else {
    await db.intervention.deleteMany();
    await db.policy.deleteMany();
  }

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
  const level = (levelBefore: number, start: number) => ({ levelBefore, levelBeforeSource: "Competency assessment", levelBeforeDate: daysAgo(start + 20), levelBeforeLockedAt: daysAgo(start + 5) });
  const review = (levelNow: number, levelNowNote: string, trainingShare: number, confidence: number, otherFactors: string[], ago: number) =>
    ({ levelNow, levelNowNote, trainingShare, confidence, otherFactors: JSON.stringify(otherFactors), reviewLockedAt: daysAgo(ago) });
  const verified = (ago: number, description: string, evidence: string, blindRating: number, quality: number, feedback: string) =>
    ({ status: "verified", dueDate: daysAgo(ago), doneOn: daysAgo(ago), submittedAt: daysAgo(ago), description, evidence, blindRating, blindAt: daysAgo(ago - 1), compliant: quality >= 4, quality, feedback, decidedAt: daysAgo(ago - 1) });

  // 1. The playbook's example, part-way through: every role has something to do.
  const six = await db.intervention.create({
    data: {
      title: "PLC Academy 6Es: records management", provider: "PLC Learning Solutions", category: "functional", targetLevel: 2,
      businessProblem: "Teams lose time looking for records that are misnamed or filed in the wrong place.",
      ownerId: lena.id, sponsorId: hana.id, dataOwnerId: hana.id, startDate: daysAgo(92), reviewDate: daysAgo(2),
      metricName: "Retrieval time", metricUnit: "minutes", metricTarget: 4, costPerPerson: 1200, paidTimePerPerson: 400,
      unitValue: 50, unitValueBasis: "60 searches a month at RM50 for one staff hour (made-up rate).",
      comparisonReason: "Every team in the department was trained, so no similar untrained group exists.",
      assumptions: "The number of searches a month stays about the same.", limitations: "Four people in one department. Times come from a sample of searches.",
    },
  });
  const behaviour = (interventionId: string, name: string, success: string, evidenceNeeded: string, weight: number) => db.behaviour.create({ data: { interventionId, name, success, evidenceNeeded, weight } });
  const naming = await behaviour(six.id, "Use the agreed file name", "The name follows the date, subject and version rule without help.", "A reference to one correctly named document", 60);
  const filing = await behaviour(six.id, "File it in the right folder", "A colleague can find it in the agreed folder the same day.", "The folder path of a filed document", 40);
  const opp = (interventionId: string, enrolmentId: string, behaviourId: string, data: { dueDate: Date; [k: string]: unknown }) => db.opportunity.create({ data: { interventionId, enrolmentId, behaviourId, ...data } });
  const reading = (interventionId: string, slot: string, start: number, before: number, after: number | null, source: string, extra: object = {}) =>
    db.metricValue.create({ data: {
      interventionId, slot, kind: slot === "team" || slot === "comparison" ? slot : "person", enrolmentId: slot === "team" || slot === "comparison" ? null : slot,
      beforeValue: before, beforeSource: source, beforeDate: daysAgo(start + 10), beforeLockedAt: daysAgo(start + 5),
      ...(after == null ? {} : { afterValue: after, afterSource: source, afterDate: daysAgo(3), afterLockedAt: daysAgo(3), afterById: hana.id }), ...extra,
    } });

  const eAlex = await enrol(six.id, alex.id, { ...level(1, 92), ...review(2, "Files alone and now helps two colleagues fix their folders.", 60, 80, ["New tool or template"], 1) });
  await opp(six.id, eAlex.id, naming.id, verified(60, "Renamed the campaign files for the quarter using the rule.", "Shared drive, Campaigns, index page", 4, 4, "Correct throughout. Share the index with the team."));
  await opp(six.id, eAlex.id, filing.id, verified(30, "Moved the photo approvals into the records folder.", "Records/Approvals, sample PA-031", 4, 5, "Found it in under a minute."));
  await reading(six.id, eAlex.id, 92, 10, 4, "Timed sample of 20 searches");

  const eDaniel = await enrol(six.id, daniel.id, level(1, 92));
  await opp(six.id, eDaniel.id, naming.id, verified(45, "Named this month’s inspection reports with the new rule.", "Inspection index, sample IR-014", 3, 4, "Good. Keep the version number in every time."));
  await opp(six.id, eDaniel.id, filing.id, { status: "submitted", dueDate: daysAgo(4), doneOn: daysAgo(3), submittedAt: daysAgo(3), description: "Filed the toolbox talk records by site and month.", context: "Monthly safety records", evidence: "Safety/Toolbox talks, sample TT-22" });
  await reading(six.id, eDaniel.id, 92, 12, 7, "Timed sample of 20 searches");

  const eSam = await enrol(six.id, sam.id, level(0, 92));
  await opp(six.id, eSam.id, naming.id, { status: "revision", dueDate: daysAgo(12), doneOn: daysAgo(12), submittedAt: daysAgo(12), description: "Renamed the incident files.", blindRating: 2, blindAt: daysAgo(11), feedback: "Please add a reference to one of the renamed files.", decidedAt: daysAgo(11), barrier: "I do not have edit access to the incident folder." });
  await opp(six.id, eSam.id, filing.id, { dueDate: daysAgo(-5) });
  await reading(six.id, eSam.id, 92, 9, 10, "Timed sample of 20 searches");

  const ePriya = await enrol(six.id, priya.id);
  await opp(six.id, ePriya.id, naming.id, { dueDate: daysAgo(-7) });
  await reading(six.id, ePriya.id, 92, 8, null, "Timed sample of 20 searches");

  // 2. A finished case with a comparison group and one result for the whole team.
  const shop = await db.intervention.create({
    data: {
      title: "Workshop: precision alignment", provider: "In-house technical trainers", category: "technical", targetLevel: 2,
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
  const eSofia = await enrol(shop.id, sofia.id, { ...level(1, 130), ...review(2, "Handles the difficult couplings alone.", 70, 70, [], 38) });
  const eSam2 = await enrol(shop.id, sam.id, { ...level(1, 130), ...review(1, "Good on routine jobs, still needs help on new pump types.", 50, 60, ["Peer help"], 38) });
  for (const [e, n] of [[eSofia, 5], [eSam2, 4]] as const) {
    await opp(shop.id, e.id, align.id, verified(90, "Aligned the transfer pump after the bearing change.", `Job card JC-${n}12`, 4, n, "Reading inside tolerance."));
    await opp(shop.id, e.id, check.id, verified(70, "Measured and corrected soft foot before alignment.", `Job card JC-${n}40`, 3, 4, "Right order, clear record."));
  }
  await reading(shop.id, "team", 130, 12, 6, "Quality records", { checkStatus: "passed", checkReason: "large", checkNote: "Compared both months with the job cards.", checkedByName: lena.name, checkedAt: daysAgo(35), checkedAmount: 21600 });
  await reading(shop.id, "comparison", 130, 11, 9, "Quality records");
  await db.auditEvent.create({ data: { interventionId: shop.id, what: "Spot-check: Whole team", oldValue: "open", newValue: "Passed", reason: "Compared both months with the job cards.", byName: lena.name, at: daysAgo(35) } });

  await db.policy.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  console.log("Sample data loaded: 2 interventions, 9 people.");
}

main().finally(() => db.$disconnect());
