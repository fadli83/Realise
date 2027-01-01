import { getCurrentUser } from "@/lib/session";
import { addBehaviour, removeBehaviour, removeIntervention, setCourseDate, updateIntervention } from "@/app/actions";
import { pickIntervention } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtDate, toInputDate, today } from "@/lib/format";
import { courseDateOf } from "@/lib/competency";
import { ActionForm } from "@/components/action-form";
import { InterventionPicker } from "@/components/intervention-picker";
import { NotEligible, PlanForm } from "@/components/plan-form";
import { Checks, H, L, NoIntervention, PageHead, Panel, StatusChip } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function PlanPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const { list, iv } = await pickIntervention(user);
  if (!iv) return <NoIntervention admin />;
  const total = iv.behaviours.reduce((t, b) => t + b.weight, 0);
  const outside = await db.user.findMany({ where: { role: "employee", managerId: { not: null }, id: { notIn: iv.enrolments.map((e) => e.userId) } }, orderBy: { name: "asc" } });
  const untouched = !iv.metricValues.length && !iv.enrolments.some((e) => e.levelBeforeLockedAt) && !iv.opportunities.some((o) => o.submittedAt || o.status === "not_eligible");
  const now = today();
  const groups = [...new Set(iv.enrolments.map((e) => courseDateOf(iv, e).getTime()))].sort((a, b) => a - b).map((at) => ({ at, names: iv.enrolments.filter((e) => courseDateOf(iv, e).getTime() === at).map((e) => e.user.name) }));
  const used = new Set(iv.opportunities.map((o) => o.behaviourId));
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title="Behaviours and tasks" sub="Say what good looks like, then give each person a date to use it at work."><InterventionPicker list={list} current={iv.id} /></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="1. Behaviours" aside={<span className={`chip ${total === 100 ? "" : "chip-warn"}`}>Weights: {total}%</span>} intro="Weights show how much each behaviour matters. Together they must be 100%.">
          <ul className="mb-5">
            {iv.behaviours.map((b) => (
              <li key={b.id} className="border-t border-rule py-3.5">
                <div className="flex justify-between gap-3"><b className="text-[17px]">{b.name}</b><b className="tabular-nums">{b.weight}%</b></div>
                <p className="mt-1 text-[15px]">{b.success}</p>
                <p className="text-[15px] text-mut">Evidence: {b.evidenceNeeded}</p>
                {b.followsId && <p className="text-[15px] text-mut">Starts {b.waitDays} days after “{iv.behaviours.find((x) => x.id === b.followsId)?.name}”</p>}
                {!used.has(b.id) && <ActionForm action={removeBehaviour} submit="Remove" variant="btn-outline" hidden={{ id: b.id }} className="mt-2 grid gap-2" />}
              </li>
            ))}
          </ul>
          {total < 100 && (
            <ActionForm key={iv.id} action={addBehaviour} submit="Add behaviour" resetOnOk hidden={{ interventionId: iv.id }}>
              <label className={L}>Behaviour<input name="name" className="field font-normal" placeholder="e.g. Use the agreed file name" /></label>
              <label className={L}>What does good look like?<textarea name="success" rows={2} className="field font-normal" placeholder="Something another person could see and agree on" /></label>
              <label className={L}>Evidence needed<input name="evidenceNeeded" className="field font-normal" placeholder="e.g. A reference to one correctly filed document" /></label>
              <label className={L}>Weight (%), {100 - total}% left<input name="weight" type="number" min={1} max={100 - total} inputMode="numeric" className="field font-normal" /></label>
              {iv.behaviours.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={L}>Does it need time after another one?<select name="followsId" defaultValue="" className="field font-normal"><option value="">No, people can show it at once</option>{iv.behaviours.map((b) => <option key={b.id} value={b.id}>After “{b.name}”</option>)}</select></label>
                  <label className={L}>Weeks to wait<input name="waitWeeks" type="number" min={1} max={26} defaultValue={4} inputMode="numeric" className="field font-normal" /><span className={H}>Used only if it waits.</span></label>
                </div>
              )}
            </ActionForm>
          )}
        </Panel>
        <Panel title="2. Plan a task" intro="The adoption rate counts planned tasks once they are due.">
          {total === 100 ? <PlanForm key={iv.id} behaviours={iv.behaviours} people={iv.enrolments.map((e) => ({ id: e.id, name: e.user.name }))} start={iv.startDate} /> : <p className="text-mut">Finish the behaviours first. {100 - total}% is left to give.</p>}
        </Panel>
      </div>
      <Panel title="Planned and added" className="mt-6">
        {!iv.opportunities.length && <p className="text-mut">Nothing planned yet.</p>}
        <ul className="grid gap-x-10 md:grid-cols-2">
          {iv.opportunities.map((o) => (
            <li key={o.id} className="border-t border-rule py-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><b>{iv.enrolments.find((e) => e.id === o.enrolmentId)?.user.name}</b><StatusChip status={o.status} compliant={o.compliant} late={o.dueDate < now} /></div>
              <p className="text-[15px] text-mut">{iv.behaviours.find((b) => b.id === o.behaviourId)?.name}, {o.waits ? `not due before ${fmtDate(o.dueDate)}` : fmtDate(o.dueDate)}{!o.planned && ", not planned"}</p>
              {o.status === "not_eligible" && <p className="text-[15px]">{o.feedback}</p>}
              {o.status === "planned" && <NotEligible id={o.id} />}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Groups and course dates" className="mt-6" intro="People who attend on different dates are in different groups. Each group is scored before its own course, and its levels are confirmed the same number of days after it.">
        <ul className="mb-5">
          {groups.map((g) => <li key={g.at} className="border-t border-rule py-3 text-[15px]"><b>{g.at <= now.getTime() ? "Trained" : "Training on"} {fmtDate(new Date(g.at))}</b><span className="block text-mut">{g.names.join(", ")}</span></li>)}
        </ul>
        <details><summary className="flex min-h-11 cursor-pointer items-center font-medium text-teal underline">Change someone’s course date</summary>
          <ActionForm key={`${iv.id}-${groups.map((g) => g.at).join()}`} action={setCourseDate} submit="Save course date" hidden={{ interventionId: iv.id }} className="mt-3 grid max-w-2xl gap-5">
            <Checks name="enrolmentId" legend="Who" options={iv.enrolments.map((e) => [e.id, e.user.name] as const)} />
            <label className={L}>Their course date<input type="date" name="courseDate" min={toInputDate(iv.startDate)} className="field font-normal" /></label>
          </ActionForm>
        </details>
      </Panel>
      <details className="card mt-6"><summary className="cursor-pointer py-2 text-[19px] font-semibold">Change the programme or add people</summary>
        <ActionForm key={`${iv.id}-${iv.enrolments.length}`} action={updateIntervention} submit="Save changes" hidden={{ interventionId: iv.id }} className="mt-4 grid max-w-3xl gap-5">
          <label className={L}>Programme name<input name="title" defaultValue={iv.title} className="field font-normal" /></label>
          <label className={L}>Who runs it?<input name="provider" defaultValue={iv.provider} className="field font-normal" /></label>
          <label className={L}>What business problem should it help?<textarea name="businessProblem" rows={2} defaultValue={iv.businessProblem} className="field font-normal" /></label>
          <label className={L}>Review date<input type="date" name="reviewDate" defaultValue={toInputDate(iv.reviewDate)} className="field font-normal" /><span className={H}>A new date is kept in the change record.</span></label>
          {outside.length > 0 && <><Checks name="participants" legend="Add people" options={outside.map((u) => [u.id, u.name] as const)} /><label className={L}>Course date of the people you add<input type="date" name="addDate" min={toInputDate(iv.startDate)} className="field font-normal" /></label></>}
          <p className="text-[14px] text-mut">The result being measured and the target level stay as agreed at the start. Costs and RM value can be changed under Value.</p>
        </ActionForm>
        {untouched && (
          <div className="mt-6 border-t border-rule pt-5">
            <ActionForm key={iv.id} action={removeIntervention} submit="Delete this programme" variant="btn-danger" pendingText="Deleting…" hidden={{ interventionId: iv.id }} className="grid gap-3">
              <p className="text-[15px]">Set up by mistake? You can delete it until the first record is entered.</p>
              <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="sure" className="h-5 w-5 accent-[var(--teal)]" />Yes, delete it</label>
            </ActionForm>
          </div>
        )}
      </details>
    </main>
  );
}
