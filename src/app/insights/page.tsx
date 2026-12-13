import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { parseFactors, parseRubric } from "@/lib/calc";
import { InsightsBoard, type BoardRow } from "@/components/insights-board";
import { WrongRole } from "@/components/wrong-role";

export default async function InsightsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return <WrongRole need="the L&D admin" />;
  const [commitments, settings] = await Promise.all([
    db.commitment.findMany({ include: { employee: true, course: true, logs: true }, orderBy: { employee: { name: "asc" } } }),
    db.settings.findUnique({ where: { id: 1 } }),
  ]);
  const rows: BoardRow[] = commitments.map((c) => ({
    id: c.id,
    name: c.employee.name,
    department: c.employee.department,
    course: c.course.title,
    outcome: c.workOutcome,
    baselineMinutes: c.baselineMinutes,
    logs: c.logs.map((l) => ({
      status: l.status, minutesTaken: l.minutesTaken, verifiedLevel: l.verifiedLevel, otherFactors: parseFactors(l.otherFactors),
      confirmedValue: l.confirmedValue, rubric: parseRubric(l.rubric),
    })),
  }));
  const s = settings ?? { costRatePerHour: 85, pocTrainingCost: 7500, currencySymbol: "$", expectedAppsPerYear: 24 };
  return (
    <main className="wrap py-7 sm:py-12">
      <InsightsBoard
        rows={rows}
        initialSettings={{ costRatePerHour: s.costRatePerHour, pocTrainingCost: s.pocTrainingCost, currencySymbol: s.currencySymbol, expectedAppsPerYear: s.expectedAppsPerYear }}
      />
    </main>
  );
}
