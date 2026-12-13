import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/realise" }),
});

const daysAgo = (n: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

async function main() {
  // `--if-empty`: used on every deploy; seed only a brand-new database, never wipe real data.
  if (process.argv.includes("--if-empty") && (await db.user.count()) > 0) {
    console.log("Database already has data; skipping seed.");
    return;
  }
  await db.applicationLog.deleteMany();
  await db.commitment.deleteMany();
  await db.course.deleteMany();
  await db.user.updateMany({ data: { managerId: null } });
  await db.user.deleteMany();
  await db.settings.deleteMany();

  await db.settings.create({ data: { id: 1, costRatePerHour: 85, pocTrainingCost: 7500, currencySymbol: "$", expectedAppsPerYear: 24 } });

  const admin = await db.user.create({ data: { name: "Lena Hart", email: "lena.hart@example.com", department: "Learning & Development", role: "admin" } });
  const jordan = await db.user.create({ data: { name: "Jordan Blake", email: "jordan.blake@example.com", department: "Operations", role: "manager" } });
  const maya = await db.user.create({ data: { name: "Maya Lindqvist", email: "maya.lindqvist@example.com", department: "Corporate Services", role: "manager" } });

  const emp = async (name: string, email: string, department: string, managerId: string) =>
    db.user.create({ data: { name, email, department, role: "employee", managerId } });
  const alex = await emp("Alex Morgan", "alex.morgan@example.com", "Communications", jordan.id);
  const daniel = await emp("Daniel Okafor", "daniel.okafor@example.com", "Health & Safety", jordan.id);
  const priya = await emp("Priya Nair", "priya.nair@example.com", "Finance", maya.id);
  const sam = await emp("Sam Chen", "sam.chen@example.com", "Operations", jordan.id);
  const sofia = await emp("Sofia Reyes", "sofia.reyes@example.com", "People & Culture", maya.id);

  const img = await db.course.create({ data: { title: "AI Image Generation Fundamentals", provider: "Studio Academy", hours: 8, cost: 1500 } });
  const pq = await db.course.create({ data: { title: "Power Query for Excel", provider: "DataSkills Online", hours: 6, cost: 1500 } });
  const prompt = await db.course.create({ data: { title: "Prompting with an AI Assistant", provider: "In-house L&D", hours: 4, cost: 1500 } });

  const start = daysAgo(26);
  const end = new Date(start);
  end.setDate(end.getDate() + 30);

  // Optional measurable result: [type, note, value the employee estimates, value the manager confirmed].
  type R = [string, string, number | null, number | null];
  type L = [number, string, number, number, string[], "verified" | "pending" | "returned", number | null, string, string?, R?];
  const commit = async (employeeId: string, courseId: string, workOutcome: string, baselineMinutes: number, quizScore: number, logs: L[], verifier: string) => {
    const c = await db.commitment.create({
      data: { employeeId, courseId, workOutcome, baselineMinutes, startDate: start, endDate: end, courseCompletedAt: daysAgo(27), quizScore },
    });
    for (const [ago, description, minutesTaken, selfQuality, factors, status, level, comment, reflection, result] of logs) {
      const verified = status === "verified" && level != null;
      // Manager feedback on approval, consistent with the level they gave.
      const rubric = verified
        ? { quality: Math.min(5, Math.max(1, selfQuality - (level < 2 ? 1 : 0))), independence: Math.min(5, level + 1), impact: Math.min(5, Math.max(1, level + (result ? 1 : 0))) }
        : {};
      await db.applicationLog.create({
        data: {
          commitmentId: c.id,
          date: daysAgo(ago),
          createdAt: daysAgo(ago),
          description,
          minutesTaken,
          selfQuality,
          reflection: reflection ?? "",
          evidence: "Team shared drive",
          otherFactors: JSON.stringify(factors),
          status,
          verifiedLevel: status === "verified" ? level : null,
          managerComment: comment || null,
          verifiedById: status === "pending" ? null : verifier,
          verifiedAt: status === "pending" ? null : daysAgo(Math.max(0, ago - 1)),
          outcomeType: result?.[0] ?? "",
          outcomeNote: result?.[1] ?? "",
          outcomeValue: result?.[2] ?? null,
          confirmedValue: verified ? (result?.[3] ?? null) : null,
          rubric: JSON.stringify(rubric),
          observation: "",
        },
      });
    }
  };

  await commit(alex.id, img.id, "Produce visuals for internal slides and posters", 180, 86, [
    [24, "Hero visual for the December newsletter", 70, 3, [], "verified", 1, "Good first attempt", "Prompts took several tries. Next time I will start from a style reference."],
    [17, "Three illustrations for town hall slides", 60, 4, ["Manager support"], "verified", 2, "Used in the final deck", "Writing a shot list first saved a lot of rework."],
    [9, "Family day event poster", 45, 4, [], "verified", 3, "Done independently", "Did it alone this time. I want a reusable template for event posters.",
      ["cost", "Made the poster in-house instead of paying the print agency's design fee", 600, 450]],
    [2, "Icon set for the intranet", 40, 4, ["New tool or template"], "pending", null, "", "Batching all twelve icons in one style kept them consistent.",
      ["cost", "No need to buy a stock icon pack", 300, null]],
  ], jordan.id);
  await commit(daniel.id, img.id, "Monthly safety campaign visuals", 240, 78, [
    [20, '"Stop Work Authority" poster', 150, 3, [], "verified", 1, "Approved by site lead"],
    [6, "Toolbox talk visuals", 120, 3, ["Peer help"], "verified", 2, "Needed a colleague to refine"],
    [3, "Hand safety campaign banner", 110, 3, [], "returned", null, "Please attach the final file or link"],
  ], jordan.id);
  await commit(priya.id, pq.id, "Monthly variance report", 300, 92, [
    [22, "November variance with Power Query", 160, 4, ["Prior experience"], "verified", 2, "Solid"],
    [12, "Automated merge of four branch files", 90, 4, ["Prior experience"], "verified", 3, "Clear improvement", "Recorded the query steps so the team can reuse them.",
      ["errors", "No copy-paste errors this month (usually 4 corrections after review)", 800, 500]],
    [4, "Report refresh without copy-paste", 60, 5, [], "verified", 4, "Consistent and clean", undefined,
      ["revenue", "Report out 2 days earlier, so a supplier early-payment discount was taken", 1200, 1200]],
  ], maya.id);
  await commit(sam.id, prompt.id, "Weekly incident summary draft", 90, 81, [
    [15, "First incident summary draft", 60, 2, [], "verified", 1, "Needed edits"],
    [3, "Weekly incident roll-up", 55, 3, ["Change in work assignment"], "pending", null, "", undefined,
      ["quality", "Site leads said the summary was clearer; fewer follow-up questions", null, null]],
  ], jordan.id);
  await commit(sofia.id, img.id, "Graphics for people-programme announcements", 150, 74, [
    [10, "Wellness programme graphic", 90, 3, [], "verified", 1, "Nice start"],
  ], maya.id);

  console.log(`Seeded: admin ${admin.name}, 2 managers, 5 participants, 3 courses, 13 logs.`);
}

main().finally(() => db.$disconnect());
