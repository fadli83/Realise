import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { createIntervention } from "@/app/actions";
import { LEVELS, LEVEL_MEANING, ROLE_NAME } from "@/lib/constants";
import { toInputDate, today as todayMY } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { MetricFields } from "@/components/metric-fields";
import { Checks, Choices, H, L, PageHead, Panel } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function NewInterventionPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const users = await db.user.findMany({ orderBy: { name: "asc" } });
  const today = todayMY(), review = new Date(today.getTime() + 90 * 864e5);
  return (
    <main className="wrap py-6 sm:py-10">
      <div className="mx-auto max-w-[780px]">
        <PageHead title="New intervention" sub="Set this up before the training, so the starting point is recorded first." />
        <ActionForm action={createIntervention} submit="Create and add behaviours" pendingText="Creating…" className="grid gap-6">
          <Panel title="Programme">
            <div className="grid gap-5">
              <label className={L}>Programme name<input name="title" className="field font-normal" placeholder="e.g. Records management" /></label>
              <label className={L}>Who runs it?<input name="provider" className="field font-normal" placeholder="e.g. In-house L&D" /></label>
              <label className={L}>What business problem should it help?<textarea name="businessProblem" rows={2} className="field font-normal" placeholder="e.g. Teams lose time searching for inspection records" /></label>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={L}>Course date<input type="date" name="startDate" defaultValue={toInputDate(today)} className="field font-normal" /><span className={H}>Two groups? Use the earlier date. You can set the later one next.</span></label>
                <label className={L}>Review date<input type="date" name="reviewDate" defaultValue={toInputDate(review)} className="field font-normal" /><span className={H}>90 days later is filled in.</span></label>
              </div>
            </div>
          </Panel>
          <Panel title="People">
            <div className="grid gap-6">
              <Checks name="participants" legend="Participants" options={users.filter((u) => u.role === "employee").map((u) => [u.id, u.name] as const)} />
              <Choices name="targetLevel" legend="Which level should they reach?" options={[1, 2, 3].map((i) => [String(i), LEVELS[i], LEVEL_MEANING[i]] as const)} />
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={L}>Business Sponsor<select name="sponsorId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>{users.filter((u) => u.role === "sponsor").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
                <label className={L}>Who supplies the result numbers?<select name="dataOwnerId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>{users.filter((u) => u.role === "sponsor" || u.role === "admin").map((u) => <option key={u.id} value={u.id}>{u.name}, {ROLE_NAME[u.role]}</option>)}</select><span className={H}>Never a participant.</span></label>
              </div>
            </div>
          </Panel>
          <Panel title="Result to measure">
            <div className="grid gap-5">
              <MetricFields />
              <Choices name="metricScope" legend="Is there one number for each person, or one for the team?" value="person" options={[["person", "One for each person"], ["team", "One for the whole team", "Counted once, so the same change is not claimed by everyone"]]} />
              <label className={L}>Target <span className={H}>Optional. It gives a what-if value only.</span><input name="metricTarget" type="number" step="any" inputMode="decimal" className="field font-normal" /></label>
            </div>
          </Panel>
          <Panel title="Cost and RM value">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={L}>Training cost per person (RM)<input name="costPerPerson" type="number" min={0} step="any" inputMode="decimal" className="field font-normal" /></label>
              <label className={L}>Paid time in class per person (RM)<input name="paidTimePerPerson" type="number" min={0} step="any" inputMode="decimal" className="field font-normal" /><span className={H}>Optional. ROI is shown with and without it.</span></label>
              <label className={L}>RM value of one unit, each month<input name="unitValue" type="number" min={0} step="any" inputMode="decimal" className="field font-normal" /><span className={H}>Leave empty if the result cannot be put in RM.</span></label>
              <label className={L}>Where does that value come from?<input name="unitValueBasis" className="field font-normal" placeholder="e.g. Finance rate, RM50 for one staff hour" /></label>
            </div>
          </Panel>
        </ActionForm>
      </div>
    </main>
  );
}
