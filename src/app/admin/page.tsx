import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { parseFactors, parseRubric } from "@/lib/calc";
import { toInputDate } from "@/lib/format";
import { AdminPanel, type AdminRow } from "@/components/admin-panel";
import { WrongRole } from "@/components/wrong-role";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return <WrongRole need="the L&D admin" />;
  const [commitments, settings] = await Promise.all([
    db.commitment.findMany({
      include: { employee: { include: { manager: true } }, course: true, logs: { orderBy: { date: "desc" } } },
      orderBy: { employee: { name: "asc" } },
    }),
    db.settings.findUnique({ where: { id: 1 } }),
  ]);
  const s = settings ?? { costRatePerHour: 85, pocTrainingCost: 7500, currencySymbol: "$", expectedAppsPerYear: 24 };
  const rows: AdminRow[] = commitments.map((c) => ({
    id: c.id,
    name: c.employee.name,
    department: c.employee.department,
    manager: c.employee.manager?.name ?? "—",
    course: c.course.title,
    outcome: c.workOutcome,
    baselineMinutes: c.baselineMinutes,
    startDate: toInputDate(c.startDate),
    endDate: toInputDate(c.endDate),
    logs: c.logs.map((l) => ({
      id: l.id,
      date: toInputDate(l.date),
      description: l.description,
      reflection: l.reflection,
      status: l.status,
      minutesTaken: l.minutesTaken,
      verifiedLevel: l.verifiedLevel,
      otherFactors: parseFactors(l.otherFactors),
      confirmedValue: l.confirmedValue,
      rubric: parseRubric(l.rubric),
      outcomeType: l.outcomeType,
      outcomeNote: l.outcomeNote,
      observation: l.observation,
    })),
  }));
  return (
    <div className="noir min-h-[calc(100vh-60px)]">
      <main className="wrap py-7 sm:py-12">
        <AdminPanel
          rows={rows}
          today={toInputDate(new Date())}
          settings={{ costRatePerHour: s.costRatePerHour, pocTrainingCost: s.pocTrainingCost, currencySymbol: s.currencySymbol, expectedAppsPerYear: s.expectedAppsPerYear }}
        />
      </main>
    </div>
  );
}
