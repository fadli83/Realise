import { getCurrentUser } from "@/lib/session";
import { getPolicy, loadFull, summarise } from "@/lib/data";
import { HOLD_TEXT, parseFactors } from "@/lib/calc";
import { STAGE_TEXT } from "@/lib/competency";
import { LEVELS } from "@/lib/constants";
import { toInputDate } from "@/lib/format";

/** Text that a spreadsheet could run as a formula gets a leading apostrophe; numbers stay numbers. */
const q = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const level = (n: number | null) => (n == null ? "" : LEVELS[n]);

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const url = new URL(req.url);
  const iv = user ? await loadFull(url.searchParams.get("id") ?? "") : null;
  if (!user || !iv || !(user.role === "admin" || (user.role === "sponsor" && (iv.sponsorId === user.id || iv.dataOwnerId === user.id))))
    return new Response("You cannot export this.", { status: 403 });
  const s = summarise(iv, await getPolicy());
  const people = s.rows.map((r) => ({
    participant: r.name, superior: r.superior, course_date: toInputDate(r.course), stage: STAGE_TEXT[r.stage], score_before: r.scores.change == null ? r.scores.startOnly : r.scores.before, score_now: r.scores.after, behaviours_scored_both_times: r.scores.both, level_before: level(r.e.levelBefore), level_now: level(r.e.levelNow), target_level: LEVELS[iv.targetLevel],
    used_to_standard: r.verified, metric: iv.metricName, unit: iv.metricUnit, metric_scope: iv.metricScope,
    value_before: s.slot(iv.metricScope === "team" ? "team" : r.e.id)?.beforeValue ?? null, value_after: s.slot(iv.metricScope === "team" ? "team" : r.e.id)?.afterValue ?? null,
    training_share_percent: r.e.trainingShare, confidence_percent: r.e.confidence, other_factors: parseFactors(r.e.otherFactors).join("; "),
    // A team result is one amount, so it is reported in the summary and not repeated on every person.
    rm_counted_12_months: iv.metricScope === "team" ? null : r.unit?.counted ?? 0, held_back_because: r.unit?.hold ? HOLD_TEXT[r.unit.hold] : "",
  }));
  const name = `realise-${iv.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-${toInputDate(new Date())}`;
  const headers = (type: string, ext: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="${name}.${ext}"`, "Cache-Control": "no-store" });

  if (url.searchParams.get("format") === "json") {
    const body = {
      intervention: { title: iv.title, category: iv.category, businessProblem: iv.businessProblem, startDate: toInputDate(iv.startDate), reviewDate: toInputDate(iv.reviewDate) },
      summary: {
        levels: s.levels, adoption: s.adoption, qualityPercent: s.quality.bqs, isolationMethod: s.value.method,
        hypotheticalRM: s.hypothetical, estimatedRM: s.value.estimated, validatedRM: s.valid.state === "valid" ? s.valid.amount : null, realisedRM: s.valid.state === "valid" ? iv.realisedAmount : null,
        totalCostRM: s.fullCost, roiPercent: s.roi, benefitCostRatio: s.bcr, paybackMonthsIfEven: s.payback, assumptions: iv.assumptions, limitations: iv.limitations,
      },
      people,
      competency: s.rows.map((r) => ({ participant: r.name, problemBefore: r.e.startProblem, recordBefore: r.e.levelBeforeSource, dateBefore: r.e.levelBeforeDate && toInputDate(r.e.levelBeforeDate), behaviours: r.scores.rows.map(({ name, weight, before, after, note }) => ({ behaviour: name, weight, before, after, note })) })),
      applications: iv.opportunities.map((o) => ({ participant: iv.enrolments.find((e) => e.id === o.enrolmentId)?.user.name, behaviour: iv.behaviours.find((b) => b.id === o.behaviourId)?.name, planned: o.planned, status: o.status, dueDate: toInputDate(o.dueDate), doneOn: o.doneOn && toInputDate(o.doneOn), description: o.description, evidence: o.evidence, barrier: o.barrier, superiorOwnView: o.blindRating, toStandard: o.compliant, quality: o.quality, feedback: o.feedback })),
      changes: iv.events.map(({ what, oldValue, newValue, reason, byName, at }) => ({ what, oldValue, newValue, reason, byName, at })),
    };
    return new Response(JSON.stringify(body, null, 2), { headers: headers("application/json; charset=utf-8", "json") });
  }
  const keys = Object.keys(people[0] ?? { participant: "" }) as (keyof (typeof people)[number])[];
  const csv = "\uFEFF" + [keys.join(","), ...people.map((p) => keys.map((k) => q(p[k])).join(","))].join("\r\n");
  return new Response(csv, { headers: headers("text/csv; charset=utf-8", "csv") });
}
