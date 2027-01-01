import { getCurrentUser } from "@/lib/session";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { LEVELS, QUALITY } from "@/lib/constants";
import { STAGE_TEXT, scoreText, type Group } from "@/lib/competency";
import { fmtDate, plural, today } from "@/lib/format";
import { InterventionPicker } from "@/components/intervention-picker";
import { ScoreRows } from "@/components/score-rows";
import { LevelTrack, NoIntervention, PageHead, Panel } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

const gain = (g: { before: number | null; after: number | null }) => (g.before == null || g.after == null ? "" : `${g.after - g.before < 0 ? "−" : "+"}${scoreText(Math.abs(g.after - g.before))}`);

function GroupCard({ g, reviewDays }: { g: Group; reviewDays: number }) {
  return (
    <section className="card">
      <h2 className="text-[22px]">{g.trained ? "Trained" : "Training on"} {fmtDate(g.course)}</h2>
      <p className="text-[15px] text-mut">{g.names.join(", ")}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {[["Before", scoreText(g.trained && g.paired ? g.before : g.startOnly)], ["Now", g.trained ? scoreText(g.after) : "—"], ["Change", gain(g) || "—"]].map(([k, v]) => <div key={k} className="border-t-2 border-teal pt-2"><dt className="text-[14px] text-mut">{k}</dt><dd className="text-[28px] font-bold leading-tight tabular-nums">{v}</dd></div>)}
      </dl>
      <p className="mt-2 text-[14px] text-mut">{g.trained ? `Average of ${g.paired} of ${plural(g.people, "person", "people")} scored both times, out of 5.` : `Score before the course, out of 5. ${g.startMissing.length ? `Still needed before ${fmtDate(g.course)}: ${g.startMissing.join(", ")}.` : "Everyone is scored."}`}</p>
      {g.trained && (
        <ul className="mt-4 grid gap-1 border-t border-rule pt-3 text-[15px]">
          <li><b>Early evidence:</b> {g.improved} of {g.people} score higher than before, {g.daysSince} days after the course.</li>
          <li><b>Levels confirmed:</b> {g.confirmed} of {g.people}{g.confirmed ? `, ${g.movedUp} moved up` : g.daysSince < reviewDays ? `. Reviews open ${reviewDays} days after the course` : ""}.</li>
        </ul>
      )}
    </section>
  );
}

export default async function CompetencyPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "sponsor") return <WrongRole need="L&D and sponsors" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin={user.role === "admin"} />;
  const s = summarise(iv, policy), paired = s.rows.filter((r) => r.scores.change != null);
  const now = today();
  const better = paired.filter((r) => (r.scores.change as number) > 0).length;
  const reviewDays = Math.round((iv.reviewDate.getTime() - iv.startDate.getTime()) / 864e5);
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={paired.length ? `${better} of ${plural(s.trained, "trained person", "trained people")} ${better === 1 ? "does" : "do"} this better than before` : "No scores before and after yet"}
        sub="Each superior scores how a person handled a real problem, before the course and since. This page is about competency only. Results for the business are under Isolation and Value.">
        <InterventionPicker list={list} current={iv.id} />
      </PageHead>
      <div className="grid gap-6">
        <div className="grid items-start gap-6 lg:grid-cols-2">{s.groups.map((g) => <GroupCard key={g.course.getTime()} g={g} reviewDays={reviewDays} />)}</div>
        {s.against && (
          <Panel title="Trained and not trained yet" intro="Trained people’s scores now, beside the scores of people who have not attended. This stops on the day they attend.">
            <p className="text-[18px] tabular-nums"><b>{scoreText(s.against.trained)}</b> trained, <b>{scoreText(s.against.waiting)}</b> not trained yet, out of 5</p>
            <p className="mt-2 text-[15px] text-mut">Use this only if both groups do similar jobs. It supports the case that training helped, but it is not proof on its own.{s.against.behaviours < iv.behaviours.length && ` Based on the ${s.against.behaviours} of ${iv.behaviours.length} behaviours both groups are scored on.`}</p>
          </Panel>
        )}
        <Panel title="Person by person" intro={`Scores: ${[1, 2, 3, 4, 5].map((q) => `${q} ${QUALITY[q].toLowerCase()}`).join(", ")}. “Now” is the average of verified work.`}>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {[...s.rows].sort((a, b) => a.course.getTime() - b.course.getTime()).map((r) => (
              <article key={r.e.id} className="rounded-2xl border border-rule p-4">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-[18px]">{r.name}</h3><p className="text-[14px] text-mut">{r.trained ? "Trained" : "Training on"} {fmtDate(r.course)}</p></div><span className={`chip ${r.stage === "confirmed" ? "" : "chip-warn"}`}>{STAGE_TEXT[r.stage]}</span></div>
                <p className="my-3 text-[17px]">{r.scores.change != null ? <><b>{scoreText(r.scores.before)} to {scoreText(r.scores.after)}</b> of 5{r.scores.both < iv.behaviours.length && <span className="text-[14px] text-mut">, on the {plural(r.scores.both, "behaviour")} scored both times</span>}</> : r.scores.startOnly != null ? <><b>{scoreText(r.scores.startOnly)}</b> of 5 before the course</> : r.startDone ? "No scores from before the course" : <span className="text-warn">The score from before the course is missing</span>}</p>
                <ScoreRows scores={r.scores} />
                {r.e.startProblem && <p className="border-t border-rule pt-3 text-[14px] text-mut">Before: {r.e.startProblem}. {r.e.levelBeforeSource}{r.e.levelBeforeDate && `, ${fmtDate(r.e.levelBeforeDate)}`}</p>}
                <div className="mt-4"><LevelTrack before={r.e.levelBefore} now={r.e.levelNow} target={iv.targetLevel} /></div>
                {r.stage !== "confirmed" && <p className="text-[14px] text-mut">{r.review <= now ? "The superior’s level review is open." : `Aim: ${LEVELS[iv.targetLevel]}. The level is reviewed from ${fmtDate(r.review)}.`}</p>}
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </main>
  );
}
