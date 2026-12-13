import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { currentLevel, parseFactors } from "@/lib/calc";
import { fmtDate } from "@/lib/format";
import { ReviewCard, type ReviewItem } from "@/components/review-card";
import { Notice } from "@/components/notice";
import { WrongRole } from "@/components/wrong-role";

export default async function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "manager") return <WrongRole need="managers" />;
  const { notice } = await searchParams;
  // Only the manager's own team.
  const [commitments, settings] = await Promise.all([
    db.commitment.findMany({
      where: { employee: { managerId: user.id } },
      include: { employee: true, course: true, logs: true },
    }),
    db.settings.findUnique({ where: { id: 1 } }),
  ]);
  const currency = settings?.currencySymbol ?? "$";
  const items: ReviewItem[] = commitments
    .flatMap((c) => {
      const calc = { baselineMinutes: c.baselineMinutes, logs: c.logs.map((l) => ({ ...l, otherFactors: parseFactors(l.otherFactors), rubric: undefined })) };
      const cur = currentLevel(calc);
      return c.logs
        .filter((l) => l.status === "pending")
        .map((l) => ({ l, item: {
          id: l.id, employee: c.employee.name, department: c.employee.department, date: fmtDate(l.date),
          description: l.description, course: c.course.title, minutesTaken: l.minutesTaken, baseline: c.baselineMinutes,
          selfQuality: l.selfQuality, evidence: l.evidence, reflection: l.reflection, factors: parseFactors(l.otherFactors), currentLevel: cur,
          outcomeType: l.outcomeType, outcomeNote: l.outcomeNote, outcomeValue: l.outcomeValue, currency,
        } }));
    })
    .sort((a, b) => a.l.date.getTime() - b.l.date.getTime())
    .map((x) => x.item);
  const team = new Set(commitments.map((c) => c.employeeId)).size;

  return (
    <main className="wrap py-7 sm:py-12">
      <h1 className="text-[clamp(30px,4.6vw,44px)]">To review</h1>
      <p className="mt-2 max-w-[720px] text-mut">
        Read what your team members did, then approve it or send it back. Your approval is what makes the results trustworthy.
      </p>
      <Notice code={notice} />
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="chip chip-warn">{items.length} waiting</span>
        <span className="chip">{team} in your team</span>
      </div>
      <div className="max-w-[880px]">
        {items.length === 0 && <p className="mt-6 text-mut">Nothing to review. You are all caught up.</p>}
        {items.map((it) => <ReviewCard key={it.id} item={it} />)}
      </div>
    </main>
  );
}
