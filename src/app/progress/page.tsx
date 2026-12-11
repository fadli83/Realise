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
      <main className="wrap py-10">
        <h1 className="text-4xl">Hi {first}</h1>
        <p className="mt-3 max-w-xl text-mut">Nothing is set up for you yet. The L&amp;D team will add your course and what we will measure.</p>
      </main>
    );

  const logs = c.logs.map((l) => ({ ...l, otherFactors: parseFactors(l.otherFactors) }));
  const calc = { baselineMinutes: c.baselineMinutes, logs };
  const level = currentLevel(calc);
  const verified = verifiedLogs(calc).length;
  const hours = hoursSaved(calc);
  const left = daysLeft(c.endDate);
  const idle = daysBetween(logs[0]?.date ?? c.startDate, new Date());
  const showNudge = idle >= NUDGE_DAYS && left > 0;

  return (
    <main className="wrap py-6 sm:py-12">
      <p className="text-[16px] text-mut">Hi {first}</p>
      <h1 className="text-[clamp(30px,4.6vw,46px)]">
        {level ? `You are on step ${level} of 5: ${LEVELS[level]}` : "Let’s add your first one"}
      </h1>
      <Notice code={notice} />
      {showNudge && (
        <p className="mt-4 rounded-[10px] bg-warn-soft px-4 py-3 text-[16px]">
          <b className="text-warn">It has been {idle} days.</b> Add one small thing you did this week.
        </p>
      )}
      <Link href="/log/new" className="btn mt-5 w-full justify-center !py-4 text-[18px] sm:w-auto sm:px-10">+ Add what I did</Link>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <section className="card">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="chip">{c.course.title}</span>
            <span className="text-[14px] text-mut">{left} days left</span>
          </div>
          <h2 className="mt-3 text-[25px]">{c.workOutcome}</h2>
          <p className="mt-1 text-[14px] text-mut">Before the course, this took about <span className="tabular-nums">{c.baselineMinutes}</span> minutes.</p>
          <SkillLadder level={level} />
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              ["Course", c.quizScore != null ? `${c.quizScore}%` : c.courseCompletedAt ? "Done" : "—", "your score", !!c.courseCompletedAt],
              ["Used at work", String(verified), "times approved", verified > 0],
              ["Time saved", `${hours.toFixed(1)}h`, "so far", hours > 0],
            ].map(([k, v, s, ok]) => (
              <div key={k as string} className={`pt-2.5 ${ok ? "border-t-2 border-teal" : "border-t border-rule"}`}>
                <span className="text-[14px] text-mut">{k}</span>
                <strong className="my-0.5 block font-serif text-[26px] font-normal leading-tight tabular-nums">{v}</strong>
                <span className="text-[14px]">{s}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl">What I have added</h2>
          <div className="mt-2.5">
            {logs.length === 0 && <p className="text-mut">Nothing yet. Tap “Add what I did” to start.</p>}
            {logs.map((l) => (
              <article key={l.id} className="border-t border-rule py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
                  <b className="text-[17px]">{l.description}</b>
                  <StatusChip status={l.status} level={l.verifiedLevel} />
                </div>
                <p className="mt-0.5 text-[14px] text-mut tabular-nums">{fmtDate(l.date)} · took {l.minutesTaken} min</p>
                {l.reflection && <p className="mt-1.5 border-l-2 border-teal px-2.5 py-0.5 text-[15px]"><span className="text-mut">What I learned:</span> {l.reflection}</p>}
                {l.status === "returned" ? (
                  <>
                    <p className="mt-2 border-l-2 border-bad px-2.5 py-1 text-[15px]"><b>Your manager wrote:</b> {l.managerComment}</p>
                    <Link href={`/log/${l.id}/edit`} className="btn-outline mt-3">Fix and send again</Link>
                  </>
                ) : l.status === "verified" && l.managerComment ? (
                  <p className="text-[14px] text-mut">Manager: {l.managerComment}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
