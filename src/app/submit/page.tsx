import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { submitApplication } from "@/app/actions";
import { fmtDate, toInputDate, today } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { H, L, PageHead } from "@/components/ui";
import { VoiceLanguage, VoiceProvider, VoiceTextarea } from "@/components/voice-input";
import { WrongRole } from "@/components/wrong-role";

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const user = await getCurrentUser();
  if (user?.role !== "employee") return <WrongRole need="employees" />;
  const want = (await searchParams).o;
  const o = typeof want === "string" ? await db.opportunity.findFirst({ where: { id: want, status: { in: ["planned", "revision"] }, enrolment: { userId: user.id } }, include: { behaviour: true } }) : null;
  const open = o ? [] : await db.opportunity.findMany({ where: { status: { in: ["planned", "revision"] }, enrolment: { userId: user.id } }, include: { behaviour: true }, orderBy: { dueDate: "asc" } });
  const behaviours = o ? [] : await db.behaviour.findMany({ where: { intervention: { enrolments: { some: { userId: user.id } } } }, include: { intervention: true } });

  return (
    <main className="wrap py-6 sm:py-10">
      <div className="mx-auto max-w-[680px]">
        <PageHead title={o ? o.behaviour.name : "Add what you did"} sub={o ? `What good looks like: ${o.behaviour.success}` : "Use this when you applied the training without a plan. It supports your level, but stays out of the adoption rate."} />
        {open.length > 0 && (
          <section className="mb-7 rounded-2xl bg-teal-soft p-4">
            <h2 className="text-[17px]">Was it one of these planned tasks?</h2>
            <ul className="mt-2 grid gap-2">{open.map((x) => <li key={x.id}><Link className="font-medium text-teal-deep underline" href={`/submit?o=${x.id}`}>{x.behaviour.name}, {fmtDate(x.dueDate)}</Link></li>)}</ul>
          </section>
        )}
        {o?.status === "revision" && <p className="mb-6 rounded-xl bg-bad-soft px-4 py-3"><b>Your superior wrote:</b> {o.feedback}</p>}
        {!o && !behaviours.length ? <p className="text-mut">No behaviours are set up for you yet.</p> : (
          <VoiceProvider>
            <ActionForm action={submitApplication} submit="Send to my superior" pendingText="Sending…" className="grid gap-7" hidden={o ? { opportunityId: o.id } : {}}>
              <VoiceLanguage />
              {!o && (
                <label className={L}>Which behaviour did you use?
                  <select name="behaviourId" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>
                    {behaviours.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.intervention.title})</option>)}
                  </select>
                </label>
              )}
              <VoiceTextarea label="What did you do?" hint="One or two sentences is enough." name="description" id="description" defaultValue={o?.description} placeholder="e.g. I renamed and filed this week’s inspection reports" />
              <label className={L}>When did you do it?<input type="date" name="doneOn" defaultValue={toInputDate(o?.doneOn ?? today())} className="field font-normal" /></label>
              <VoiceTextarea label="Where or for what work?" hint="Optional. It helps your superior picture it." name="context" id="context" defaultValue={o?.context} placeholder="e.g. Weekly site inspection, Block B" />
              <label className={L}>Evidence
                <span className={H}>{o ? `Needed: ${o.behaviour.evidenceNeeded.replace(/\.$/, "")}.` : "A link, a file name or a reference your superior can open."} Without evidence, no RM value is counted.</span>
                <input name="evidence" defaultValue={o?.evidence} className="field font-normal" placeholder="e.g. Shared drive, Inspection/2026/IR-014" />
              </label>
              <VoiceTextarea label="Did anything get in your way?" hint="Optional. Your superior and L&D can help remove it." name="barrier" id="barrier" defaultValue={o?.barrier} placeholder="e.g. I do not have access to the new folder" />
              <p className="text-[14px] text-mut">You are not asked for time saved or RM. Those numbers come from someone else.</p>
            </ActionForm>
          </VoiceProvider>
        )}
      </div>
    </main>
  );
}
