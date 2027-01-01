import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { decideSubmission, lockReview, lockStartLevel, saveBlindRating } from "@/app/actions";
import { LEVELS, LEVEL_MEANING, OTHER_FACTORS, QUALITY } from "@/lib/constants";
import { improvement, numText } from "@/lib/calc";
import { daysBetween, fmtDate, plural, toInputDate, today } from "@/lib/format";
import { REPLY_DAYS } from "@/lib/alerts";
import { ActionForm } from "@/components/action-form";
import { LEVEL_GUIDE, courseDateOf, guideSays, noScoreYet, personScores, reviewDateOf } from "@/lib/competency";
import { ScoreRows } from "@/components/score-rows";
import { Checks, Choices, H, L, PageHead, Scale } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

const levelOptions = LEVELS.map((l, i) => [String(i), l, LEVEL_MEANING[i]] as const);
const guideOptions = LEVELS.map((l, i) => [String(i), l, `Draft guide: ${LEVEL_GUIDE[i].charAt(0).toLowerCase()}${LEVEL_GUIDE[i].slice(1)}`] as const);
const qualityOptions = [1, 2, 3, 4, 5].map((q) => [String(q), `${q}. ${QUALITY[q]}`] as const);

export default async function ReviewPage() {
  const user = await getCurrentUser();
  if (user?.role !== "manager") return <WrongRole need="superiors" />;
  const team = await db.enrolment.findMany({
    where: { user: { managerId: user.id } },
    include: { user: true, startScores: true, intervention: { include: { metricValues: true, behaviours: { orderBy: { weight: "desc" } } } }, opportunities: { include: { behaviour: true }, orderBy: { submittedAt: "asc" } } },
    orderBy: { user: { name: "asc" } },
  });
  const now = today();
  const late = (since: Date, grace = 0) => { const d = daysBetween(since, now) - grace; return d > 0 ? <span className="chip chip-warn">{plural(d, "day")} late</span> : null; };
  const start = team.filter((e) => !e.levelBeforeLockedAt).sort((a, b) => courseDateOf(a.intervention, a).getTime() - courseDateOf(b.intervention, b).getTime());
  const subs = team.flatMap((e) => e.opportunities.filter((o) => o.status === "submitted").map((o) => ({ e, o })));
  const final = team.filter((e) => e.levelBeforeLockedAt && !e.reviewLockedAt && reviewDateOf(e.intervention, e) <= now);
  const n = start.length + subs.length + final.length;

  return (
    <main className="wrap py-6 sm:py-10">
      <div className="mx-auto max-w-[760px]">
        <PageHead title={n ? `${n} ${n === 1 ? "thing needs" : "things need"} you` : "Nothing needs you right now"}
          sub="Your own view always comes first. What the person sent, and the RM value, open after you save it." />

        {start.length > 0 && <h2 className="mb-3 text-2xl">Before training</h2>}
        {start.map((e) => {
          const course = courseDateOf(e.intervention, e), first = e.user.name.split(" ")[0], past = course <= now;
          return (
          <article key={e.id} className="card mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[19px]">{e.user.name}</h3>{late(course) ?? (!past && <span className="chip">Before {fmtDate(course)}</span>)}</div>
            <p className="mb-4 text-[15px] text-mut">{e.intervention.title}, course on {fmtDate(course)}. {past ? `Use the original records of a problem ${first} worked on before the course.` : `Score one recent problem before ${first} attends. It cannot be done fairly afterwards.`} This locks when you save it.</p>
            {e.intervention.behaviours.reduce((t, b) => t + b.weight, 0) !== 100 ? <p className="text-mut">L&amp;D has not finished the behaviours yet. You can score them after that.</p> : (
            <ActionForm action={lockStartLevel} submit="Lock score and level" hidden={{ enrolmentId: e.id }}>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={`${L} sm:col-span-2`}>Which real problem did {first} work on?<input name="problem" className="field font-normal" placeholder="e.g. Late monthly reports" /></label>
                <label className={L}>Record you used<input name="source" className="field font-normal" placeholder="e.g. Incident report IR-014" /></label>
                <label className={L}>Date of that problem<input type="date" name="date" max={toInputDate(past ? course : now)} className="field font-normal" /></label>
              </div>
              <div className="grid gap-4">
                <p className="text-[15px] text-mut"><b className="text-ink">Score how {first} handled it.</b> {[1, 2, 3, 4, 5].map((q) => `${q} ${QUALITY[q].toLowerCase()}`).join(", ")}.</p>
                {e.intervention.behaviours.map((b) => <Scale key={b.id} name={`score_${b.id}`} legend={b.name} hint={b.success} words={QUALITY} />)}
              </div>
              <Choices name="level" legend="What level were they at then?" options={levelOptions} />
            </ActionForm>)}
          </article>
          );
        })}

        {subs.length > 0 && <h2 className="mb-3 mt-9 text-2xl">Work to verify</h2>}
        {subs.map(({ e, o }) => (
          <article key={o.id} className="card mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[19px]">{e.user.name}: {o.behaviour.name}</h3>{o.submittedAt && late(o.submittedAt, REPLY_DAYS)}</div>
            <p className="text-[15px] text-mut">Sent {o.submittedAt && fmtDate(o.submittedAt)}{!o.planned && " · Not planned in advance"}</p>
            <p className="mt-2 mb-5 text-[15px]"><b>What good looks like:</b> {o.behaviour.success}</p>
            {!o.blindAt ? (
              <ActionForm action={saveBlindRating} submit="Save and open what they sent" hidden={{ id: o.id }}>
                <Choices name="rating" legend={`From what you have seen, how well does ${e.user.name.split(" ")[0]} do this?`} hint="Answer before you read their entry." options={[...qualityOptions, ["0", "I have not seen them do it"]]} />
              </ActionForm>
            ) : (
              <>
                <div className="mb-5 grid gap-1.5 rounded-2xl bg-teal-soft p-4 text-[16px]">
                  <p>{o.description}</p>
                  <p className="text-[15px]"><b>Done on:</b> {o.doneOn && fmtDate(o.doneOn)}</p>
                  {o.context && <p className="text-[15px]"><b>Work:</b> {o.context}</p>}
                  <p className="text-[15px]"><b>Evidence:</b> {o.evidence || "None given, so this cannot support an RM value"}</p>
                  {o.barrier && <p className="text-[15px]"><b>Got in the way:</b> {o.barrier}</p>}
                </div>
                <p className="mb-5 text-[15px] text-mut">Your own view was: {o.blindRating ? `${o.blindRating} of 5, ${QUALITY[o.blindRating].toLowerCase()}` : "not seen yet"}. Evidence needed: {o.behaviour.evidenceNeeded}</p>
                <ActionForm action={decideSubmission} hidden={{ id: o.id }} buttons={[{ value: "verify", label: "Verify", variant: "btn" }, { value: "revision", label: "Ask for changes", variant: "btn-outline" }, { value: "reject", label: "Reject", variant: "btn-danger" }]}>
                  <Choices name="compliant" legend="Did it meet the agreed standard?" hint="Needed to verify." options={[["yes", "Yes"], ["no", "No, but the work is real"]]} />
                  <Choices name="quality" legend="Quality of this work" hint="Needed to verify." options={qualityOptions} />
                  <label className={L}>Your note to them<textarea name="feedback" rows={2} className="field font-normal" placeholder="What was good, and what to do next time" /></label>
                </ActionForm>
              </>
            )}
          </article>
        ))}

        {final.length > 0 && <h2 className="mb-3 mt-9 text-2xl">Level review</h2>}
        {final.map((e) => {
          const scores = personScores(e.intervention.behaviours, e.startScores, e.opportunities, noScoreYet(e.intervention.behaviours, e.opportunities, e.id, courseDateOf(e.intervention, e), now)), iv = e.intervention, m = iv.metricValues.find((x) => x.slot === (iv.metricScope === "team" ? "team" : e.id));
          const change = m ? improvement({ before: m.beforeValue, beforeIsEstimate: false, beforeSource: "", after: m.afterValue, afterSource: "" }, iv.lowerIsBetter) : null;
          return (
            <article key={e.id} className="card mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[19px]">{e.user.name}</h3>{late(reviewDateOf(iv, e))}</div>
              <p className="text-[15px] text-mut">{iv.title}. Level before training: {LEVELS[e.levelBefore ?? 0]}</p>
              <p className="mt-3 mb-5 rounded-2xl bg-teal-soft p-4">
                {m && change != null ? <><b>{iv.metricName}{iv.metricScope === "team" ? " (whole team)" : ""}:</b> {numText(m.beforeValue)} to {numText(m.afterValue)} {iv.metricUnit}{change < 0 ? ", which is worse" : change === 0 ? ", no change" : ""}.</> : "The result after training is not in yet. You can still confirm the level."}
              </p>
              <ActionForm action={lockReview} submit="Lock my review" hidden={{ enrolmentId: e.id }} className="grid gap-6">
                <section>
                  <h4 className="text-[16px] font-semibold">Your scores so far</h4>
                  <p className="mb-2 text-[14px] text-mut">Before training, and the average of the work you verified since.</p>
                  <ScoreRows scores={scores} />
                  <p className="mt-2 rounded-2xl bg-warn-soft p-4 text-[15px]"><b>Draft guide, not agreed yet.</b> {guideSays(scores)} You decide.</p>
                </section>
                <Choices name="levelNow" legend="What level do you see now?" options={guideOptions} />
                <label className={L}>What did you see them do?<textarea name="note" rows={2} className="field font-normal" placeholder="e.g. Set up the folder alone and showed two colleagues" /></label>
                <Checks name="otherFactors" legend="What else changed?" hint="Tick everything that may also explain the result." options={OTHER_FACTORS.map((f) => [f, f] as const)} />
                <div className="grid items-end gap-5 sm:grid-cols-2">
                  <label className={L}>How much of the change came from the training?<span className={H}>0 to 100%. If unsure, use the lower figure.</span><input name="trainingShare" type="number" inputMode="numeric" min={0} max={100} className="field font-normal" /></label>
                  <label className={L}>How sure are you of that figure?<span className={H}>0 to 100%. Your answer reduces the RM value.</span><input name="confidence" type="number" inputMode="numeric" min={0} max={100} className="field font-normal" /></label>
                </div>
              </ActionForm>
            </article>
          );
        })}
      </div>
    </main>
  );
}
