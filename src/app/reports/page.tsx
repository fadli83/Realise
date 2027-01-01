import { getCurrentUser } from "@/lib/session";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { LEVELS, categoryLabel, impactLabel } from "@/lib/constants";
import { HOLD_TEXT, money, numText, paybackText, pct, ratioText } from "@/lib/calc";
import { fmtDate } from "@/lib/format";
import { STAGE_TEXT, scoreText } from "@/lib/competency";
import { InterventionPicker } from "@/components/intervention-picker";
import { PrintButton } from "@/components/print-button";
import { Figures, NoIntervention, PageHead, Panel, Table } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "sponsor") return <WrongRole need="L&D and sponsors" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin={user.role === "admin"} />;
  const s = summarise(iv, policy), v = s.value, rm = (x: number) => money(x, policy.currency);
  const notes = [["Isolation", v.method === "comparison" ? "Comparison group (difference-in-differences)." : "Superior’s estimate, reduced by how sure they are."], ["Why this method", iv.comparisonReason], ["Assumptions", iv.assumptions], ["Limitations", iv.limitations], ["Kind of impact", `${impactLabel(iv.impactClass)}. ${iv.impactNote}`], ["Finance validation", s.valid.state === "valid" ? `${rm(s.valid.amount)}, ${iv.validatedByName}, ${iv.validatedRef}` : s.valid.state === "lapsed" ? "Lapsed, because the estimate changed" : "None"], ["Benefit-cost ratio", ratioText(s.bcr)], ["Payback", s.payback == null ? "—" : `${paybackText(s.payback)}, if the benefit comes in evenly`]];
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={iv.title} sub={`${iv.businessProblem} ${categoryLabel(iv.category)}, ${fmtDate(iv.startDate)} to ${fmtDate(iv.reviewDate)}.`}><InterventionPicker list={list} current={iv.id} /></PageHead>
      <div className="mb-8 flex flex-wrap gap-3 print:hidden">
        <PrintButton /><a className="btn-outline" href={`/api/export?format=csv&id=${iv.id}`}>Export CSV</a><a className="btn-outline" href={`/api/export?format=json&id=${iv.id}`}>Export JSON</a>
      </div>
      <Figures items={[
        { label: "Moved up a level", value: `${s.levels.movedUp} of ${s.levels.total}`, note: "With verified evidence" },
        { label: "Adoption (BAR)", value: pct(s.adoption.bar), note: `${pct(s.adoption.coverage)} of due tasks checked` },
        { label: "Quality (BQS)", value: pct(s.quality.bqs), note: s.quality.bqs == null ? "Not every behaviour is scored" : "Weighted by behaviour" },
        { label: "ROI, validated", value: pct(s.roi, true), note: "12-month projection" },
      ]} />
      <div className="mt-9 grid gap-6">
        <Panel title="Results by person">
          <Table label="Results by person" head={["Person", "Score, before to now", "Level before", "Level now", "Used to standard", iv.metricScope === "team" ? "Team result" : "Result change", "RM counted"]} rows={s.rows.map((r) => [
            <b key="n">{r.name}</b>, r.scores.change == null ? (r.scores.startOnly == null ? "—" : `${scoreText(r.scores.startOnly)} before`) : `${scoreText(r.scores.before)} to ${scoreText(r.scores.after)} of 5`, r.e.levelBefore == null ? "—" : LEVELS[r.e.levelBefore], r.e.levelNow == null ? (r.stage === "confirmed" ? "—" : STAGE_TEXT[r.stage]) : LEVELS[r.e.levelNow], r.verified,
            r.change == null ? "—" : `${r.change < 0 ? "Worse by " : ""}${numText(Math.abs(r.change))} ${iv.metricUnit}`,
            iv.metricScope === "team" ? "Counted once for the team" : r.unit?.hold ? HOLD_TEXT[r.unit.hold] : rm(r.unit?.counted ?? 0)])} />
        </Panel>
        <Panel title="How to read this">
          <dl className="grid gap-3 sm:grid-cols-[12rem_1fr]">{notes.map(([k, x]) => <div key={k} className="contents"><dt className="font-semibold">{k}</dt><dd className="mb-2 sm:mb-0">{x || "Not written yet"}</dd></div>)}</dl>
          <p className="mt-4 text-[15px] text-mut">Scores are early evidence. A level is confirmed by the superior about 90 days after the course. A change after training does not prove the training caused it. RM values assume the result holds for 12 months.</p>
        </Panel>
      </div>
    </main>
  );
}
