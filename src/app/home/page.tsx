import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { LEVELS } from "@/lib/constants";
import { courseDateOf, reviewDateOf, withRealDueDates } from "@/lib/competency";
import { daysBetween, fmtDate, plural, today } from "@/lib/format";
import { progressOf, teamGoal } from "@/lib/progress";
import { MyProgress } from "@/components/my-progress";
import { LevelTrack, StatusChip } from "@/components/ui";
import { Notice } from "@/components/notice";
import { WrongRole } from "@/components/wrong-role";

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const user = await getCurrentUser();
  if (user?.role !== "employee") return <WrongRole need="employees" />;
  const { notice } = await searchParams;
  const now = today();
  const found = await db.enrolment.findMany({
    where: { userId: user.id },
    include: { intervention: { include: { behaviours: { orderBy: { weight: "desc" } }, enrolments: { where: { user: { managerId: user.managerId } }, include: { opportunities: { select: { behaviourId: true, status: true, compliant: true, evidence: true, doneOn: true } } } } } }, opportunities: { include: { behaviour: true }, orderBy: { dueDate: "asc" } } },
    orderBy: { intervention: { startDate: "desc" } },
  });
  const mine = found.map((e) => ({ ...e, course: courseDateOf(e.intervention, e), opportunities: withRealDueDates(e.intervention.behaviours, e.opportunities, now) }));
  const first = user.name.split(" ")[0];
  const todo = mine.flatMap((e) => e.opportunities.filter((o) => !o.waits && e.course <= now).filter((o) => o.status === "planned" || o.status === "revision").map((o) => ({ ...o, programme: e.intervention.title })))
    .sort((a, b) => Number(b.status === "revision") - Number(a.status === "revision") || a.dueDate.getTime() - b.dueDate.getTime());
  const next = todo[0], soon = !next && mine.length > 0 && mine.every((e) => e.course > now) ? mine[mine.length - 1] : null;
  const when = (d: Date) => { const n = daysBetween(d, now); return n > 0 ? `Was planned for ${fmtDate(d)}, ${plural(n, "day")} ago` : n === 0 ? "Planned for today" : `Planned for ${fmtDate(d)}`; };

  return (
    <main className="wrap py-5 sm:py-10">
      <section className="hero">
        <p className="text-[15px] font-medium text-white/85">Hi {first}</p>
        <h1 className="mt-1 max-w-3xl text-[clamp(27px,4vw,42px)] text-white">
          {!mine.length ? "Nothing is set up for you yet" : next ? (next.status === "revision" ? `Your superior asked for changes: ${next.behaviour.name}` : `Next to use at work: ${next.behaviour.name}`) : soon ? `Your course is on ${fmtDate(soon.course)}` : "You are up to date"}
        </h1>
        <p className="mt-2 max-w-2xl text-white/90">
          {!mine.length ? "The L&D team will add your programme." : next ? (next.status === "revision" ? next.feedback : `${when(next.dueDate)}. ${next.behaviour.success}`) : soon ? "Your superior scores one of your recent problems before then. After the course, your tasks show here." : "Used something you learned anyway? You can still add it."}
        </p>
        {mine.length > 0 && !soon && <Link href={next ? `/submit?o=${next.id}` : "/submit"} className="btn-white mt-6 w-full text-[18px] sm:w-auto sm:px-10">{next?.status === "revision" ? "Fix and send again" : "Add what I did"}</Link>}
      </section>
      <Notice code={notice} />

      {mine.map((e) => {
        const open = e.opportunities.filter((o) => (o.status === "planned" || o.status === "revision") && o.id !== next?.id);
        const sent = e.opportunities.filter((o) => o.submittedAt && o.status !== "revision").reverse();
        const team = e.intervention.enrolments.filter((x) => courseDateOf(e.intervention, x) <= now), steps = e.intervention.behaviours;
        return (
          <div key={e.id} className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_1.2fr]">
            <section className="card">
              <h2 className="text-[22px]">{e.intervention.title}</h2>
              <p className="mt-1 mb-5 text-[15px] text-mut">Your aim is {LEVELS[e.intervention.targetLevel]} level by {fmtDate(reviewDateOf(e.intervention, e))}. Your superior confirms the level.</p>
              <LevelTrack before={e.levelBefore} now={e.levelNow} target={e.intervention.targetLevel} />
              {e.levelNowNote && <p className="mt-4 text-[15px]"><b>Your superior saw:</b> {e.levelNowNote}</p>}
            </section>
            <section className="card">
              <h2 className="text-[22px]">My work</h2>
              {!open.length && !sent.length && <p className="mt-2 text-mut">What you send will show here.</p>}
              <ul>
                {open.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-3.5">
                    <span><b>{o.behaviour.name}</b><span className="block text-[14px] text-mut">{o.waits ? `Not due yet. It needs time after the step before, until ${fmtDate(o.dueDate)} or later` : when(o.dueDate)}</span>{o.status === "revision" && <span className="block text-[15px]">{o.feedback}</span>}</span>
                    {!o.waits && e.course <= now && <Link href={`/submit?o=${o.id}`} className="btn-outline">{o.status === "revision" ? "Fix it" : "Add"}</Link>}
                  </li>
                ))}
                {sent.map((o) => (
                  <li key={o.id} className="border-b border-rule py-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2"><b>{o.behaviour.name}</b><StatusChip status={o.status} compliant={o.compliant} /></div>
                    <p className="mt-0.5 text-[15px]">{o.description}</p>
                    <p className="text-[14px] text-mut">{o.doneOn && fmtDate(o.doneOn)}{!o.evidence && " · No evidence, so it cannot support an RM value"}</p>
                    {o.feedback && o.status !== "submitted" && <p className="mt-1 text-[15px]"><b>Superior:</b> {o.feedback}</p>}
                  </li>
                ))}
              </ul>
            </section>
            {e.course <= now && steps.length > 0 && <MyProgress behaviours={steps} progress={progressOf(steps, e.opportunities, e.course)} goal={team.length > 1 ? teamGoal(steps, team.map((x) => x.opportunities)) : null} />}
          </div>
        );
      })}
    </main>
  );
}
