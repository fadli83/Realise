import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { submitLog } from "@/app/actions";
import { toInputDate } from "@/lib/format";
import { LogForm } from "@/components/log-form";
import { WrongRole } from "@/components/wrong-role";

export default async function NewLogPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") return <WrongRole need="employees" />;
  const [commitments, settings] = await Promise.all([
    db.commitment.findMany({ where: { employeeId: user.id }, include: { course: true } }),
    db.settings.findUnique({ where: { id: 1 } }),
  ]);
  return (
    <main className="wrap py-7 sm:py-12">
      <h1 className="text-[clamp(30px,4.6vw,44px)]">Add what I did</h1>
      <p className="mt-2 max-w-[640px] text-mut">
        Tell us how you used what you learned. It takes about a minute, and you can speak instead of typing.
      </p>
      {commitments.length === 0 ? (
        <p className="mt-6 text-mut">You have no learning commitment yet.</p>
      ) : (
        <LogForm
          action={submitLog}
          commitments={commitments.map((c) => ({ id: c.id, label: `${c.course.title} → ${c.workOutcome}` }))}
          initial={{ date: toInputDate(new Date()) }}
          submitLabel="Send to my manager"
          currency={settings?.currencySymbol ?? "$"}
        />
      )}
    </main>
  );
}
