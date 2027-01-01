import { markNotEligible, planOpportunity } from "@/app/actions";
import { toInputDate } from "@/lib/format";
import { ActionForm } from "./action-form";
import { Checks, L } from "./ui";

export function PlanForm({ behaviours, people, start }: { behaviours: { id: string; name: string }[]; people: { id: string; name: string }[]; start: Date }) {
  if (!behaviours.length) return <p className="text-mut">L&amp;D needs to add the behaviours first.</p>;
  return (
    <ActionForm action={planOpportunity} submit="Plan it" resetOnOk>
      <label className={L}>Behaviour
        <select name="behaviourId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>{behaviours.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      </label>
      <Checks name="enrolmentId" legend="Who" options={people.map((p) => [p.id, p.name] as const)} />
      <label className={L}>By when<input type="date" name="dueDate" min={toInputDate(start)} className="field font-normal" /></label>
    </ActionForm>
  );
}

export function NotEligible({ id }: { id: string }) {
  return (
    <details className="mt-1">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-[14px] text-mut underline">This chance did not come up</summary>
      <ActionForm action={markNotEligible} submit="Leave it out" variant="btn-outline" hidden={{ id }} className="mt-1 grid gap-3">
        <label className={L}>Why?<input name="reason" className="field font-normal" placeholder="e.g. On leave that week" /></label>
      </ActionForm>
    </details>
  );
}
