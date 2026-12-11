import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { LEVELS, NUDGE_DAYS } from "@/lib/constants";
import { currentLevel, hoursSaved, parseFactors, verifiedLogs } from "@/lib/calc";
import { daysBetween, daysLeft, fmtDate } from "@/lib/format";
import { SkillLadder } from "@/components/skill-ladder";
import { StatusChip } from "@/components/status-chip";
import { Notice } from "@/components/notice";
import { WrongRole } from "@/components/wrong-role";

export default async function ProgressPage({ searchParams }: PageProps<"/progress">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") return <WrongRole need="employees" />;
  const { notice } = await searchParams;
  const commitments = await db.commitment.findMany({
    where: { employeeId: user.id },
    include: { course: true, logs: { orderBy: { date: "desc" } } },
    orderBy: { startDate: "desc" },
  });
  const first = user.name.split(" ")[0];
  const c = commitments[0];
  if (!c)
    return (
      <main className="wrap py-12">
        <h1 className="text-4xl">{first}, no learning commitment yet</h1>
        <p className="mt-3 text-mut">L&amp;D will set one up for you with a course, a work outcome and a baseline.</p>
      </main>
    );

  const logs = c.logs.map((l) => ({ ...l, otherFactors: parseFactors(l.otherFactors) }));
  const calc = { baselineMinutes: c.baselineMinutes, logs };
  const level = currentLevel(calc);
  const verified = verifiedLogs(calc).length;
  const hours = hoursSaved(calc);
  const left = daysLeft(c.endDate);
  const lastActivity = logs[0]?.date ?? c.startDate;
  const idle = daysBetween(lastActivity, new Date());
  const showNudge = idle >= NUDGE_DAYS && left > 0;

  return (
    <main className="wrap py-7 sm:py-12">
      <h1 className="text-[clamp(30px,4.6vw,46px)]">
        {level ? `${first}, you’re at level ${level}: ${LEVELS[level]}` : `${first}, log your first application`}
      </h1>
      <Notice code={notice} />
      {showNudge && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[10px] bg-warn-soft px-4 py-3">
          <span><b className="text-warn">No application logged in {idle} days.</b> One small use of the course this week keeps your progress moving.</span>
          <Link href="/log/new" className="btn ml-auto">Log now</Link>
        </div>
      )}

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <section className="card">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="chip">{c.course.title}</span>
            <span className="text-[13.5px] text-mut">{left} days left in pilot</span>
          </div>
          <h2 className="mt-3 text-[25px]">{c.workOutcome}</h2>
          <p className="mt-1 text-[13.5px] text-mut">Baseline before training: <span className="tabular-nums">{c.baselineMinutes}</span> minutes per task</p>
          <SkillLadder level={level} />
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              ["Learning", c.quizScore != null ? `${c.quizScore}%` : c.courseCompletedAt ? "✓" : "—", c.courseCompletedAt ? "course passed" : "course pending", !!c.courseCompletedAt],
              ["Application", String(verified), "verified", verified > 0],
              ["Performance", `${hours.toFixed(1)}h`, "time saved", hours > 0],
            ].map(([k, v, s, ok]) => (
              <div key={k as string} className={`pt-2.5 ${ok ? "border-t-2 border-teal" : "border-t border-rule"}`}>
                <span className="text-[13.5px] text-mut">{k}</span>
                <strong className="my-0.5 block font-serif text-[26px] font-normal leading-tight tabular-nums">{v}</strong>
                <span className="text-[13.5px]">{s}</span>
              </div>
            ))}
          </div>
          <Link href="/log/new" className="btn mt-6">+ Log a new application</Link>
        </section>

        <section>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-2xl">Recent applications</h2>
            <span className="text-[13.5px] text-mut">{logs.length} {logs.length === 1 ? "entry" : "entries"}</span>
          </div>
          <div className="mt-2.5">
            {logs.length === 0 && <p className="text-mut">No entries yet. Start with one small application this week.</p>}
            {logs.map((l) => (
              <article key={l.id} className="border-t border-rule py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <b>{l.description}</b>
                  <StatusChip status={l.status} level={l.verifiedLevel} />
                </div>
                <p className="text-[13.5px] text-mut tabular-nums">
                  {fmtDate(l.date)} · {l.minutesTaken} min vs {c.baselineMinutes} baseline · quality {l.selfQuality}/5
                </p>
                {l.reflection && (
                  <p className="mt-1.5 border-l-2 border-teal px-2.5 py-0.5 text-sm"><span className="text-mut">Reflection:</span> {l.reflection}</p>
                )}
                {l.status === "returned" ? (
                  <>
                    <p className="mt-2 border-l-2 border-bad px-2.5 py-1 text-sm"><b>Manager:</b> {l.managerComment}</p>
                    <Link href={`/log/${l.id}/edit`} className="btn-outline mt-2.5">Edit and resubmit</Link>
                  </>
                ) : l.status === "verified" && l.managerComment ? (
                  <p className="text-[13.5px] text-mut">Manager: {l.managerComment}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
