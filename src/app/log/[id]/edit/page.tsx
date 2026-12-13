import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { resubmitLog } from "@/app/actions";
import { parseFactors } from "@/lib/calc";
import { toInputDate } from "@/lib/format";
import { LogForm } from "@/components/log-form";
import { WrongRole } from "@/components/wrong-role";

export default async function EditLogPage({ params }: PageProps<"/log/[id]/edit">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") return <WrongRole need="employees" />;
  const log = await db.applicationLog.findFirst({
    where: { id, commitment: { employeeId: user.id } },
    include: { commitment: { include: { course: true } } },
  });
  if (!log) notFound();
  const settings = await db.settings.findUnique({ where: { id: 1 } });
  const c = log.commitment;
  return (
    <main className="wrap py-7 sm:py-12">
      <h1 className="text-[clamp(30px,4.6vw,44px)]">Fix and send again</h1>
      {log.status === "returned" ? (
        <>
          <p className="mt-3 max-w-[640px] border-l-2 border-bad px-3 py-1"><b>Your manager wrote:</b> {log.managerComment}</p>
          <LogForm
            action={resubmitLog.bind(null, log.id)}
            commitments={[{ id: c.id, label: `${c.course.title} → ${c.workOutcome}` }]}
            lockCommitment
            initial={{
              commitmentId: c.id,
              description: log.description,
              date: toInputDate(log.date),
              minutesTaken: log.minutesTaken,
              evidence: log.evidence,
              selfQuality: log.selfQuality,
              reflection: log.reflection,
              otherFactors: parseFactors(log.otherFactors),
              outcomeType: log.outcomeType,
              outcomeNote: log.outcomeNote,
              outcomeValue: log.outcomeValue,
            }}
            currency={settings?.currencySymbol ?? "$"}
            submitLabel="Send again"
          />
        </>
      ) : (
        <p className="mt-3 text-mut">Only entries your manager sent back can be changed.</p>
      )}
    </main>
  );
}
