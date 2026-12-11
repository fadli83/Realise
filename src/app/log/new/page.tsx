import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { submitLog } from "@/app/actions";
import { toInputDate } from "@/lib/format";
import { LogForm } from "@/components/log-form";
import { WrongRole } from "@/components/wrong-role";

export default async function NewLogPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") return <WrongRole need="employees" />;
  const commitments = await db.commitment.findMany({ where: { employeeId: user.id }, include: { course: true } });
  return (
    <main className="wrap py-7 sm:py-12">
      <h1 className="text-[clamp(28px,4.4vw,42px)]">I used what I learned</h1>
      <p className="mt-2 max-w-[640px] text-mut">
        Each entry is one piece of evidence that training was applied at work. Your manager verifies it and records the skill level they observed.
      </p>
      {commitments.length === 0 ? (
        <p className="mt-6 text-mut">You have no learning commitment yet.</p>
      ) : (
        <LogForm
          action={submitLog}
          commitments={commitments.map((c) => ({ id: c.id, label: `${c.course.title} → ${c.workOutcome}` }))}
          initial={{ date: toInputDate(new Date()) }}
          submitLabel="Submit for verification"
        />
      )}
    </main>
  );
}
