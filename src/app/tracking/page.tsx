import { getCurrentUser } from "@/lib/session";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { QUALITY } from "@/lib/constants";
import { pct } from "@/lib/calc";
import { MonthBars } from "@/components/month-bars";
import { fmtDate, today } from "@/lib/format";
import { InterventionPicker } from "@/components/intervention-picker";
import { Figures, NoIntervention, PageHead, Panel, StatusChip, Table } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function TrackingPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin />;
  const s = summarise(iv, policy), a = s.adoption, q = s.quality;
  const sent = iv.opportunities.filter((o) => o.submittedAt);
  const waiting = sent.filter((o) => o.status === "submitted").length;
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={a.bar == null ? "No tasks are due yet" : `${a.compliant} of ${a.eligible} due tasks were used to standard`} sub="Application tracking: did people use what they learned, and how well?"><InterventionPicker list={list} current={iv.id} /></PageHead>
      <Figures items={[
        { label: "Adoption (BAR)", value: pct(a.bar), note: "Verified to standard ÷ due tasks" },
        { label: "Quality (BQS)", value: pct(q.bqs), note: q.bqs == null ? `${q.missing} ${q.missing === 1 ? "behaviour has" : "behaviours have"} no verified score yet` : "Weighted by behaviour" },
        { label: "Checked so far", value: pct(a.coverage), note: "Missing evidence is not a failure" },
        { label: "Waiting for a superior", value: String(waiting), note: waiting === 1 ? "submission" : "submissions" },
      ]} />
      <div className="mt-9 grid gap-6">
        {s.months.length > 0 && (
          <Panel title="Month by month" intro="Due tasks, by the month they were due. It shows whether people keep using the skill after the training.">
            <MonthBars rows={s.months} />
          </Panel>
        )}
        <Panel title="By behaviour">
          <Table label="Results by behaviour" head={["Behaviour", "Weight", "Average quality", "Verified", "Due or sent"]} rows={iv.behaviours.map((b) => {
            const o = iv.opportunities.filter((x) => x.behaviourId === b.id);
            return [<b key="n">{b.name}</b>, `${b.weight}%`, pct(q.rows.find((r) => r.id === b.id)?.average ?? null), o.filter((x) => x.status === "verified").length, o.filter((x) => x.submittedAt || x.dueDate <= today()).length];
          })} />
        </Panel>
        <Panel title="What people sent">
          {!sent.length && <p className="text-mut">Nothing sent yet.</p>}
          <ul>
            {[...sent].reverse().map((o) => {
              const e = iv.enrolments.find((x) => x.id === o.enrolmentId);
              return (
                <li key={o.id} className="border-t border-rule py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-[17px]">{e?.user.name}: {iv.behaviours.find((b) => b.id === o.behaviourId)?.name}</b><StatusChip status={o.status} compliant={o.compliant} /></div>
                  <p className="mt-1">{o.description}</p>
                  <p className="text-[15px] text-mut">{o.doneOn && fmtDate(o.doneOn)}. Evidence: {o.evidence || "none"}{!o.planned && ". Not planned, so outside the adoption rate"}</p>
                  {o.barrier && <p className="text-[15px]"><b>Got in the way:</b> {o.barrier}</p>}
                  {o.decidedAt && <p className="text-[15px]"><b>{e?.user.manager?.name}:</b> {o.feedback}{o.quality ? ` (${o.quality} of 5, ${QUALITY[o.quality].toLowerCase()})` : ""}</p>}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </main>
  );
}
