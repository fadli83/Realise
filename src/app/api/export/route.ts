import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { parseFactors, parseRubric, rubricAverage, skillPercent } from "@/lib/calc";
import { outcomeLabel } from "@/lib/constants";
import { toInputDate } from "@/lib/format";

const q = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Only the L&D admin can export.", { status: 403 });
  const logs = await db.applicationLog.findMany({
    include: { verifiedBy: true, commitment: { include: { course: true, employee: { include: { manager: true } } } } },
    orderBy: [{ commitment: { employee: { name: "asc" } } }, { date: "asc" }],
  });
  const head = [
    "participant", "email", "department", "manager", "course", "work_outcome", "baseline_minutes", "log_date", "description",
    "minutes_taken", "minutes_saved", "self_quality", "reflection", "evidence", "other_factors", "status", "verified_level", "skill_percent",
    "manager_comment", "verified_by", "verified_at", "created_at",
    "result_type", "result_note", "result_value_claimed", "result_value_confirmed",
    "rating_quality", "rating_independence", "rating_impact", "rating_average", "manager_observation",
  ];
  const body = logs.map((l) => {
    const c = l.commitment, e = c.employee, v = l.status === "verified", r = v ? parseRubric(l.rubric) : {}, avg = rubricAverage(r);
    return [
      e.name, e.email, e.department, e.manager?.name ?? "", c.course.title, c.workOutcome, c.baselineMinutes, toInputDate(l.date), l.description,
      l.minutesTaken, v ? Math.max(0, c.baselineMinutes - l.minutesTaken) : 0, l.selfQuality, l.reflection, l.evidence, parseFactors(l.otherFactors).join("; "),
      l.status, v ? `L${l.verifiedLevel}` : "", v ? skillPercent(l.verifiedLevel ?? 0) : "", l.managerComment ?? "", l.verifiedBy?.name ?? "",
      l.verifiedAt ? l.verifiedAt.toISOString() : "", l.createdAt.toISOString(),
      outcomeLabel(l.outcomeType), l.outcomeNote, l.outcomeValue ?? "", v ? (l.confirmedValue ?? "") : "",
      r.quality ?? "", r.independence ?? "", r.impact ?? "", avg == null ? "" : avg.toFixed(2), v ? l.observation : "",
    ].map(q).join(",");
  });
  const csv = "﻿" + [head.join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="realise-pilot-logs-${toInputDate(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
