import { fmtMonth } from "@/lib/format";

/** Due tasks by month. Every bar carries its numbers, so nothing depends on colour or hovering. */
export function MonthBars({ rows }: { rows: { month: Date; eligible: number; compliant: number }[] }) {
  const max = Math.max(...rows.map((r) => r.eligible), 1);
  return (
    <>
      <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-mut" aria-hidden>
        <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-[3px] bg-teal" />Used to standard</span>
        <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-[3px] border border-teal bg-teal-soft" />Due, not verified to standard</span>
      </p>
      <ul className="grid gap-3">
        {rows.map((r) => (
          <li key={r.month.toISOString()} className="grid grid-cols-[4.6rem_1fr_6.2rem] items-center gap-3 text-[15px]">
            <span>{fmtMonth(r.month)}</span>
            <span className="flex h-5 gap-0.5" aria-hidden>
              {r.compliant > 0 && <i className="rounded-r-[4px] bg-teal" style={{ width: `${(r.compliant / max) * 100}%` }} />}
              {r.eligible > r.compliant && <i className="rounded-r-[4px] border border-teal bg-teal-soft" style={{ width: `${((r.eligible - r.compliant) / max) * 100}%` }} />}
            </span>
            <span className="text-right tabular-nums">{r.eligible ? <><b>{r.compliant} of {r.eligible}</b><span className="sr-only"> due tasks used to standard</span>, {Math.round((r.compliant / r.eligible) * 100)}%</> : <span className="text-mut">None due</span>}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
