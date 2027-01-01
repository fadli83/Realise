import { getCurrentUser } from "@/lib/session";
import { saveAssessment, saveMetric } from "@/app/actions";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { improvement, numText, parseFactors, pct } from "@/lib/calc";
import { courseDateOf } from "@/lib/competency";
import { fmtDate, toInputDate, today } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { InterventionPicker } from "@/components/intervention-picker";
import { Choices, L, NoIntervention, PageHead, Panel, Table } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

const CAUTION = "This is fair only if both groups do similar jobs, and it is not proof on its own.";

export default async function ImpactPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "sponsor") return <WrongRole need="L&D and sponsors" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin={user.role === "admin"} />;
  const s = summarise(iv, policy), v = s.value;
  const mine = iv.dataOwnerId === user.id;
  const slots = [...(iv.metricScope === "team" ? [["team", "Whole team"]] : iv.enrolments.map((e) => [e.id, e.user.name])), ["comparison", "Comparison group"]] as [string, string][];
  const reviewed = s.rows.filter((r) => r.e.reviewLockedAt);
  const dates = iv.enrolments.map((e) => courseDateOf(iv, e).getTime()), last = new Date(Math.max(...dates)), twoGroups = iv.metricScope === "person" && Math.min(...dates) < last.getTime();
  const size = v.averageEffect == null ? "" : `${numText(Math.abs(v.averageEffect))} ${iv.metricUnit}`;

  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={v.averageEffect == null ? "The training effect is not known yet" : v.averageEffect > 0 ? `About ${size} of the improvement is credited to training` : v.averageEffect < 0 ? `${iv.metricName} got worse by ${size}` : "No change is credited to training"}
        sub={v.averageEffect == null ? "It needs the result after training, and a comparison group or each superior’s estimate." : `${iv.metricScope === "team" ? "One result for the whole team." : v.known < v.units.length ? `Average so far, from ${v.known} of ${v.units.length} people.` : "Average for each person."} An observed change alone does not prove the training caused it.`}>
        <InterventionPicker list={list} current={iv.id} />
      </PageHead>

      <div className="grid gap-6">
        <Panel title="How the training effect is worked out" aside={<span className="chip">{v.method === "comparison" ? "Comparison group" : "Superior’s estimate"}</span>}
          intro={v.method === "comparison" ? "Change in the trained group, minus the change in a similar group that was not trained (difference-in-differences)." : "There is no credible comparison group with complete results, so each superior’s estimate is used: change × share from training × how sure they are. A result that got worse is never reduced."}>
          {v.method === "comparison" ? (
            <><p className="text-[18px] tabular-nums">{numText(v.comparedChange)} trained − ({numText(v.control)}) comparison = <b>{numText(v.comparedEffect)} {iv.metricUnit}</b></p>{iv.comparisonKind === "waiting" && <p className="mt-2 text-[15px] text-mut">Compared with the people who attend on {fmtDate(last)}, using values from before that day. Their own results use their superior’s estimate. {CAUTION}</p>}</>
          ) : reviewed.length ? (
            <Table label="Each superior’s estimate" head={["Person", iv.metricScope === "team" ? "Change, whole team" : "Change", "From training", "How sure", iv.metricScope === "team" ? "Combined" : "Training effect", "What else changed"]}
              rows={reviewed.map((r) => [<b key="n">{r.name}</b>, r.change == null ? "Not in yet" : numText(r.change), pct(r.e.trainingShare), pct(r.e.confidence), iv.metricScope === "team" ? pct((r.factor ?? 0) * 100) : r.change == null ? "—" : numText(r.unit?.effect ?? null), parseFactors(r.e.otherFactors).join(", ") || "Nothing else"])} />
          ) : <p className="text-mut">No superior has locked a review yet. Reviews open on {fmtDate(iv.reviewDate)}.</p>}
          {iv.metricScope === "team" && v.method === "estimate" && reviewed.length > 0 && <p className="mt-3 text-[15px] text-mut">The team’s one result uses the average of the combined figures, once every superior has answered.</p>}
        </Panel>

        <Panel title={`${iv.metricName}, ${iv.metricUnit}`} intro={`${iv.dataOwner.name} supplies these numbers, never the participants. Each one locks when saved. ${iv.lowerIsBetter ? "Lower" : "Higher"} is better.`}>
          <ul>
            {slots.map(([id, name]) => {
              const m = s.slot(id);
              const change = m ? improvement({ before: m.beforeValue, beforeIsEstimate: false, beforeSource: "", after: m.afterValue, afterSource: "" }, iv.lowerIsBetter) : null;
              const phase = !m ? "before" : m.afterValue == null ? "after" : null;
              const person = iv.enrolments.find((e) => e.id === id), course = person ? courseDateOf(iv, person) : iv.startDate;
              const untrained = phase === "after" && (course > today());
              return (
                <li key={id} className="border-t border-rule py-4">
                  <div className="grid gap-x-6 gap-y-2 sm:grid-cols-[1fr_1.3fr_1.3fr_.8fr]">
                    <b>{name}{person && twoGroups && <span className="block text-[14px] font-normal text-mut">Course on {fmtDate(course)}</span>}{id === "comparison" && iv.comparisonKind === "waiting" && <span className="block text-[14px] font-normal text-mut">The {fmtDate(last)} group. Enter “after” before they attend</span>}</b>
                    <p><span className="text-mut">Before: </span><b className="tabular-nums">{numText(m?.beforeValue ?? null)}</b>{m && <span className="block text-[14px] text-mut">{m.beforeIsEstimate ? "Estimate, so it cannot support an RM value" : m.beforeSource}, {fmtDate(m.beforeDate)}</span>}</p>
                    <p><span className="text-mut">After: </span><b className="tabular-nums">{numText(m?.afterValue ?? null)}</b>{m?.afterDate && <span className="block text-[14px] text-mut">{m.afterSource}, {fmtDate(m.afterDate)}</span>}</p>
                    <p className={change != null && change < 0 ? "font-semibold text-bad" : "font-semibold"}>{change == null ? "" : change < 0 ? `Worse by ${numText(-change)}` : change === 0 ? "No change" : `Better by ${numText(change)}`}</p>
                  </div>
                  {mine && phase && !untrained && (
                    <details key={phase} className="mt-2">
                      <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-teal underline">Enter the value {phase} training</summary>
                      <ActionForm key={iv.id} action={saveMetric} submit="Save and lock" hidden={{ interventionId: iv.id, slot: id, phase }} className="mt-2 grid max-w-3xl gap-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                          <label className={L}>Value<input name="value" type="number" step="any" inputMode="decimal" className="field font-normal" /></label>
                          <label className={L}>Record it came from<input name="source" className="field font-normal" placeholder="e.g. Time log, December" /></label>
                          <label className={L}>Date of the record<input name="date" type="date" {...(phase === "before" ? { max: toInputDate(course) } : { min: toInputDate(course) })} className="field font-normal" /></label>
                        </div>
                        {phase === "before" && <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="isEstimate" className="h-5 w-5 accent-[var(--teal)]" />This is only an estimate. It can show a change, but no RM value.</label>}
                      </ActionForm>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Assessment" intro="Use a comparison group only if it is truly similar: same kind of work, same period, no training.">
          <ActionForm key={iv.id} action={saveAssessment} submit="Save assessment" hidden={{ interventionId: iv.id }} className="grid max-w-3xl gap-5">
            <Choices name="credible" legend="Is there a credible comparison group?" value={iv.comparisonReason ? (iv.comparisonKind || (iv.comparisonCredible ? "yes" : "no")) : undefined} options={[["yes", "Yes", "Use it once its before and after values are in"], ...(twoGroups ? [["waiting", `Yes, the people who attend on ${fmtDate(last)}`, `Only values from before that day count. ${CAUTION}`] as [string, string, string]] : []), ["no", "No", "Use each superior’s estimate, reduced by how sure they are"]]} />
            <label className={L}>Why?<textarea name="comparisonReason" rows={2} defaultValue={iv.comparisonReason} className="field font-normal" /></label>
            <label className={L}>Assumptions<textarea name="assumptions" rows={2} defaultValue={iv.assumptions} className="field font-normal" placeholder="e.g. Workload stayed about the same" /></label>
            <label className={L}>Limitations<textarea name="limitations" rows={2} defaultValue={iv.limitations} className="field font-normal" placeholder="e.g. Only three people, one site" /></label>
          </ActionForm>
        </Panel>
      </div>
    </main>
  );
}
