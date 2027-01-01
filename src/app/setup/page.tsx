import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { changeSuperior, createPerson, resetDemo, savePolicy } from "@/app/actions";
import { ROLE_NAME } from "@/lib/constants";
import { getPolicy } from "@/lib/data";
import { ActionForm } from "@/components/action-form";
import { H, L, PageHead, Panel, Table } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function SetupPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const [users, policy, others] = await Promise.all([db.user.findMany({ include: { manager: true }, orderBy: [{ role: "asc" }, { name: "asc" }] }), getPolicy(), db.intervention.findMany({ where: { isSample: false }, select: { title: true }, orderBy: { createdAt: "asc" } })]);
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title="People and checks" sub="Add people, set the spot-check rules, and get the demo ready." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Add a person">
          <ActionForm action={createPerson} submit="Add person" resetOnOk>
            <label className={L}>Full name<input name="name" className="field font-normal" /></label>
            <label className={L}>Work email<input name="email" type="email" className="field font-normal" placeholder="name@company.com" /></label>
            <label className={L}>Department<input name="department" className="field font-normal" /></label>
            <label className={L}>Role<select name="role" defaultValue="employee" className="field font-normal">{Object.entries(ROLE_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className={L}>Their superior<select name="managerId" defaultValue="" className="field font-normal"><option value="">None</option>{users.filter((u) => u.role === "manager").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select><span className={H}>Needed for employees.</span></label>
          </ActionForm>
        </Panel>
        <Panel title="Spot-check rules" intro="Tell everyone at the start that checks happen. In a small pilot, set this to 100%.">
          <ActionForm action={savePolicy} submit="Save rules">
            <label className={L}>Results picked at random (%)<input name="spotCheckPercent" type="number" min={0} max={100} defaultValue={policy.spotCheckPercent} className="field font-normal" /></label>
            <label className={L}>Always check a claim above (RM over 12 months)<input name="largeClaimAmount" type="number" min={0} step="any" defaultValue={policy.largeClaimAmount} className="field font-normal" /></label>
          </ActionForm>
        </Panel>
        <Panel title="Change someone’s superior" intro="The new superior takes over what is waiting for that person.">
          <ActionForm action={changeSuperior} submit="Change superior" resetOnOk>
            <label className={L}>Employee<select name="userId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>{users.filter((u) => u.role === "employee").map((u) => <option key={u.id} value={u.id}>{u.name}, now with {u.manager?.name ?? "no one"}</option>)}</select></label>
            <label className={L}>New superior<select name="managerId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>{users.filter((u) => u.role === "manager").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          </ActionForm>
        </Panel>
        <Panel title="Reset the demo" intro="Use this before a presentation. Changes made to the two sample programmes are erased. People stay.">
          <ActionForm action={resetDemo} submit="Reset sample programmes" variant="btn-danger" pendingText="Resetting…" resetOnOk>
            <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="sure" className="h-5 w-5 accent-[var(--teal)]" />Yes, erase changes to the samples</label>
            {others.length > 0 && <label className="flex min-h-11 items-start gap-2.5"><input type="checkbox" name="all" className="mt-1 h-5 w-5 flex-none accent-[var(--teal)]" /><span>Also delete everything in the programmes created since: <b>{others.map((o) => o.title).join(", ")}</b></span></label>}
          </ActionForm>
        </Panel>
      </div>
      <Panel title="Everyone" className="mt-6"><Table label="Everyone in Realise" head={["Name", "Role", "Department", "Superior"]} rows={users.map((u) => [<b key="n">{u.name}</b>, ROLE_NAME[u.role] ?? u.role, u.department, u.manager?.name ?? ""])} /></Panel>
    </main>
  );
}
