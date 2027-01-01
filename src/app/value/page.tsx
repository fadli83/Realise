import { getCurrentUser } from "@/lib/session";
import { saveCosts, saveImpact, validateBenefit } from "@/app/actions";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { IMPACT_CLASSES, MONTHS, impactLabel } from "@/lib/constants";
import { HOLD_TEXT, money, numText, paybackText, pct, ratioText } from "@/lib/calc";
import { fmtDate } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { InterventionPicker } from "@/components/intervention-picker";
import { Choices, H, L, NoIntervention, PageHead, Panel, Table } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function ValuePage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "sponsor") return <WrongRole need="L&D and sponsors" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin={user.role === "admin"} />;
  const s = summarise(iv, policy), v = s.value, rm = (x: number) => money(x, policy.currency);
  const title = s.roi != null ? `ROI is ${pct(s.roi, true)}, on a benefit Finance validated` : s.valid.state === "lapsed" ? "The figures changed, so Finance must validate again" : !s.financial && iv.impactClass ? `${impactLabel(iv.impactClass)}: no ROI is claimed` : "No validated ROI yet";
  const stages: [string, string, string][] = [
    ["Hypothetical", s.hypothetical == null ? "—" : rm(s.hypothetical), "If everyone reached the target. A plan, not a result."],
    ["Estimated", v.units.some((u) => u.amount != null) ? rm(v.estimated) : "—", `Credited to training, with evidence, over ${MONTHS} months.`],
    ["Validated", s.valid.state === "valid" ? rm(s.valid.amount) : "—", s.valid.state === "valid" ? `Accepted by ${iv.validatedByName}. Only this counts toward ROI.` : s.valid.state === "lapsed" ? `${rm(iv.validatedAmount ?? 0)} was accepted on an older estimate.` : "Accepted by Finance. Only this counts toward ROI."],
    ["Realised", iv.realisedAmount != null && s.valid.state === "valid" ? rm(iv.realisedAmount) : "—", iv.realisedRef && s.valid.state === "valid" ? `Already seen: ${iv.realisedRef}` : "Already seen in the accounts."],
  ];
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={title} sub={`All RM figures are for ${MONTHS} months and assume the result holds that long.`}><InterventionPicker list={list} current={iv.id} /></PageHead>
      <div className="grid gap-6">
        <Panel title="Four kinds of value, kept apart">
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map(([k, x, d], i) => (
              <li key={k} className={`rounded-2xl border p-4 ${i === 2 ? "border-teal bg-teal-soft" : "border-rule"}`}>
                <p className="text-[15px] font-semibold">{k}</p><p className="my-1 text-[28px] font-bold leading-tight tabular-nums">{x}</p><p className="text-[14px] text-mut">{d}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel title="ROI">
            <dl className="grid gap-2.5 text-[16px] tabular-nums">
              {[["Validated benefit", s.valid.state === "valid" && s.financial ? rm(s.valid.amount) : "—"], [`Training cost (${s.trained} trained)`, rm(s.courseCost)], ...(s.fullCost !== s.courseCost ? [["Paid time in class", rm(s.fullCost - s.courseCost)], ["Total cost", rm(s.fullCost)]] : [])].map(([k, x]) => <div key={k} className="flex justify-between border-b border-rule pb-2"><dt>{k}</dt><dd>{x}</dd></div>)}
              <div className="flex justify-between text-[19px] font-bold"><dt>ROI</dt><dd>{pct(s.roi, true)}</dd></div>
              <div className="flex justify-between border-t border-rule pt-2.5"><dt>Benefit-cost ratio (BCR)</dt><dd className="font-semibold">{ratioText(s.bcr)}</dd></div>
              <div className="flex justify-between"><dt>Payback</dt><dd className="font-semibold">{paybackText(s.payback)}</dd></div>
              {s.fullCost !== s.courseCost && <div className="flex justify-between text-mut"><dt>ROI without paid class time</dt><dd>{pct(s.roiCourseOnly, true)}</dd></div>}
            </dl>
            <p className="mt-3 text-[14px] text-mut">ROI = (validated benefit − total cost) ÷ total cost. BCR = validated benefit ÷ total cost. Payback assumes the benefit comes in evenly over the 12 months. Everyone who attended counts as a cost, even if their result does not.</p>
          </Panel>
          <Panel title="Kind of impact" intro={`${iv.unitValue == null ? "No RM value is set for this result." : `One unit (${iv.metricUnit}) is worth ${rm(iv.unitValue)} a month. ${iv.unitValueBasis}`}`}>
            <ActionForm key={iv.id} action={saveImpact} submit="Save" hidden={{ interventionId: iv.id }}>
              <Choices name="impactClass" legend="What kind of value is this?" value={iv.impactClass || undefined} options={IMPACT_CLASSES} />
              <label className={L}>How does the result create that value?<textarea name="impactNote" rows={2} defaultValue={iv.impactNote} className="field font-normal" /></label>
            </ActionForm>
          </Panel>
        </div>

        <Panel title="What is counted in the estimate" intro="No evidence, no RM. Anything held back is listed with the reason.">
          <Table label="What is counted" head={["Who", "Credited to training", `Value over ${MONTHS} months`, "Counted", "Why not"]} rows={v.units.map((u) => [<b key="n">{u.label}</b>, u.effect == null ? "—" : `${numText(u.effect)} ${iv.metricUnit}`, u.amount == null ? "—" : rm(u.amount), rm(u.counted), u.hold ? HOLD_TEXT[u.hold] : ""])} />
        </Panel>

        {user.role === "sponsor" && iv.sponsorId === user.id && (
          <Panel title="Record Finance’s validation" intro="Only record this after Finance has accepted the figure. It lapses if the estimate changes later.">
            {s.financial && v.estimated > 0 ? (
              <ActionForm key={iv.id} action={validateBenefit} submit="Record validation" hidden={{ interventionId: iv.id }} className="grid max-w-3xl gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={L}>Amount Finance accepted (RM)<input name="amount" type="number" step="any" min={0} inputMode="decimal" className="field font-normal" /><span className={H}>Up to the estimate of {rm(v.estimated)}</span></label>
                  <label className={L}>Who in Finance?<input name="byName" className="field font-normal" /></label>
                  <label className={L}>Reference<input name="ref" className="field font-normal" placeholder="e.g. Email or memo number" /></label>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={L}>Already seen in the accounts (RM)<input name="realised" type="number" step="any" min={0} inputMode="decimal" className="field font-normal" /><span className={H}>Optional</span></label>
                  <label className={L}>Which record shows it?<input name="realisedRef" className="field font-normal" /></label>
                </div>
              </ActionForm>
            ) : <p className="text-mut">{s.financial ? "There is no counted benefit to validate yet." : "Choose the kind of impact first. Results that cannot be put in RM never go into ROI."}</p>}
          </Panel>
        )}
        {user.role === "admin" && (
          <details className="card"><summary className="cursor-pointer py-2 text-[19px] font-semibold">Change costs or RM value</summary>
            <ActionForm key={iv.id} action={saveCosts} submit="Save change" hidden={{ interventionId: iv.id }} className="mt-4 grid max-w-3xl gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={L}>Training cost per person (RM)<input name="costPerPerson" type="number" step="any" min={0} defaultValue={iv.costPerPerson} className="field font-normal" /></label>
                <label className={L}>Paid time in class per person (RM)<input name="paidTimePerPerson" type="number" step="any" min={0} defaultValue={iv.paidTimePerPerson} className="field font-normal" /></label>
                <label className={L}>RM value of one unit, each month<input name="unitValue" type="number" step="any" min={0} defaultValue={iv.unitValue ?? ""} className="field font-normal" /></label>
                <label className={L}>Where it comes from<input name="unitValueBasis" defaultValue={iv.unitValueBasis} className="field font-normal" /></label>
              </div>
              <label className={L}>Reason for the change<input name="reason" className="field font-normal" /></label>
            </ActionForm>
          </details>
        )}
        {iv.validatedAt && <p className="text-[14px] text-mut">Last Finance validation: {rm(iv.validatedAmount ?? 0)}, {iv.validatedByName}, {iv.validatedRef}, {fmtDate(iv.validatedAt)}.</p>}
      </div>
    </main>
  );
}
