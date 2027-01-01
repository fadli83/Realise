import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { LEVELS } from "@/lib/constants";
import { getPolicy, loadFull, summarise } from "@/lib/data";
import { HOLD_TEXT, money, parseFactors } from "@/lib/calc";
import { STAGE_TEXT, scoreText } from "@/lib/competency";
import { ScoreRows } from "@/components/score-rows";
import { teamGoal } from "@/lib/progress";
import { TeamGoal } from "@/components/my-progress";
import { LevelTrack, PageHead, Panel, StatusChip } from "@/components/ui";
import { PlanForm, NotEligible } from "@/components/plan-form";
import { WrongRole } from "@/components/wrong-role";
import { fmtDate, today } from "@/lib/format";

export default async function MyTeamPage() {
  const user = await getCurrentUser();
  if (user?.role !== "manager") return <WrongRole need="superiors" />;
  const ids = await db.intervention.findMany({ where: { enrolments: { some: { user: { managerId: user.id } } } }, select: { id: true }, orderBy: { startDate: "desc" } });
  const [policy, ...ivs] = await Promise.all([getPolicy(), ...ids.map((i) => loadFull(i.id))]);
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title="My team" sub="See where each person is, and give them a chance to practise." />
      <div className="grid gap-8">
        {ivs.map((iv) => {
          if (!iv) return null;
          const s = summarise(iv, policy);
          const rows = s.rows.filter((r) => r.e.user.managerId === user.id);
          return (
            <Panel key={iv.id} title={iv.title} intro={`Levels are confirmed about ${Math.round((iv.reviewDate.getTime() - iv.startDate.getTime()) / 864e5)} days after each person’s course.`}>
              {iv.behaviours.length > 0 && rows.filter((r) => r.trained).length > 1 && <div className="mb-5 max-w-xl"><TeamGoal goal={teamGoal(iv.behaviours, rows.filter((r) => r.trained).map((r) => r.opps))} whose="Team" /></div>}
              <div className="grid items-start gap-5 lg:grid-cols-2">
                {rows.map((r) => (
                  <article key={r.e.id} className="rounded-2xl border border-rule p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-[18px]">{r.name}</h3><p className="text-[14px] text-mut">Course on {fmtDate(r.course)}</p></div><span className={`chip ${r.stage === "confirmed" ? "" : "chip-warn"}`}>{STAGE_TEXT[r.stage]}</span></div>
                    <LevelTrack before={r.e.levelBefore} now={r.e.levelNow} target={iv.targetLevel} />
                    {r.startDone && <details className="mt-2"><summary className="flex min-h-11 cursor-pointer items-center font-medium text-teal underline">{r.scores.change == null ? `Score before training: ${scoreText(r.scores.startOnly)} of 5` : `Score: ${scoreText(r.scores.before)} before, ${scoreText(r.scores.after)} now`}</summary><ScoreRows scores={r.scores} /></details>}
                    <p className="mt-3 text-[15px]"><b>Suggestion:</b> {r.suggestion}</p>
                    {r.barrier && <p className="mt-1 text-[15px]"><b>Got in the way:</b> {r.barrier}</p>}
                    {r.e.reviewLockedAt && (
                      <p className="mt-3 rounded-xl bg-teal-soft p-3 text-[15px]">
                        You credited {r.e.trainingShare}% to training and were {r.e.confidence}% sure{parseFactors(r.e.otherFactors).length > 0 && `. Also changed: ${parseFactors(r.e.otherFactors).join(", ").toLowerCase()}`}. They used it {r.verified} {r.verified === 1 ? "time" : "times"} to standard.
                        {r.unit?.amount != null && iv.metricScope === "person" && <> Estimated value: {money(r.unit.amount)} over 12 months{r.unit.hold ? `, not counted yet. ${HOLD_TEXT[r.unit.hold]}.` : "."}</>}
                      </p>
                    )}
                    <ul className="mt-3">
                      {r.opps.map((o) => (
                        <li key={o.id} className="border-t border-rule py-2.5 text-[15px]">
                          <div className="flex flex-wrap items-center justify-between gap-2"><span>{iv.behaviours.find((b) => b.id === o.behaviourId)?.name}, {o.waits ? `not due before ${fmtDate(o.dueDate)}` : fmtDate(o.dueDate)}</span><StatusChip status={o.status} compliant={o.compliant} late={o.dueDate < today()} /></div>
                          {o.status === "planned" && <NotEligible id={o.id} />}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
              <details className="mt-6 rounded-2xl border border-rule p-4">
                <summary className="cursor-pointer py-2.5 font-semibold">Plan practice for my team</summary>
                <div className="mt-4"><PlanForm behaviours={iv.behaviours} people={rows.map((r) => ({ id: r.e.id, name: r.name }))} start={iv.startDate} /></div>
              </details>
            </Panel>
          );
        })}
        {!ivs.length && <p className="text-mut">No one in your team is in an intervention yet. Levels run from {LEVELS[1]} to {LEVELS[3]}.</p>}
      </div>
    </main>
  );
}
