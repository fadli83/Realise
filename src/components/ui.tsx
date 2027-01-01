import Link from "next/link";
import { LEVELS } from "@/lib/constants";

export const L = "label text-[16px] font-semibold";
export const H = "text-[14px] font-normal text-mut";

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-7 grid gap-3">
      {children}
      <h1 tabIndex={-1} className="max-w-4xl outline-none text-[clamp(28px,4vw,42px)]">{title}</h1>
      {sub && <p className="max-w-3xl text-[16px] text-mut">{sub}</p>}
    </header>
  );
}

export function Panel({ title, intro, aside, children, className = "" }: { title: string; intro?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-[22px]">{title}</h2>{aside}</div>
      {intro && <p className="mt-1.5 max-w-3xl text-[14.5px] text-mut">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Figures({ items }: { items: { label: string; value: string; note: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-4">
      {items.map((f) => (
        <div key={f.label} className="border-t-2 border-teal pt-3">
          <dt className="text-[14px] text-mut">{f.label}</dt>
          <dd className="my-0.5 text-[clamp(25px,3vw,34px)] font-bold leading-tight tabular-nums">{f.value}</dd>
          <dd className="text-[14px] text-mut">{f.note}</dd>
        </div>
      ))}
    </dl>
  );
}

const STATUS: Record<string, [string, string]> = {
  planned: ["Planned", "chip"],
  submitted: ["Submitted", "chip chip-warn"],
  revision: ["Changes needed", "chip chip-bad"],
  verified: ["Verified", "chip"],
  rejected: ["Rejected", "chip chip-bad"],
  not_eligible: ["Not applicable", "chip"],
};
export function StatusChip({ status, compliant, late = false }: { status: string; compliant?: boolean | null; late?: boolean }) {
  if (late && status === "planned") return <span className="chip chip-warn">Overdue</span>;
  const [t, c] = STATUS[status] ?? STATUS.planned;
  return status === "verified" && compliant === false ? <span className="chip chip-warn">Verified, below standard</span> : <span className={c}>{t}</span>;
}

/** Skill > Advance > Expert, with where the person started and where they are. */
export function LevelTrack({ before, now, target }: { before: number | null; now: number | null; target: number }) {
  const at = now ?? before;
  const label = before == null ? "Starting level not recorded yet" : now == null ? `${before ? `Started at ${LEVELS[before]}` : "Not yet at Skill at the start"}, not reviewed yet` : now === before ? (now ? `Still at ${LEVELS[now]}` : LEVELS[0]) : `From ${LEVELS[before]} to ${LEVELS[now]}`;
  return (
    <div role="img" aria-label={`${label}. Target: ${LEVELS[target]}.`}>
      <div className="grid grid-cols-3 gap-1.5">
        {[1, 2, 3].map((i) => {
          const had = before != null && i <= before, gained = now != null && i <= now && !had;
          const lost = now != null && had && i > now;
          return (
            <div key={i}>
              <div className={`h-3 rounded-full ${lost ? "border border-dashed border-bad" : had ? "bg-teal/45" : gained ? "" : "bg-teal-soft"}`} style={gained ? { background: "var(--grad)" } : undefined} />
              <p className={`mt-1.5 text-[13.5px] ${at === i ? "font-bold" : "text-mut"}`}>{LEVELS[i]}{i === target && <span className="block text-[13px] font-normal text-mut">Target</span>}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-[14px]">{label}</p>
    </div>
  );
}

/** Radio choices shown as full-width rows. Nothing is preselected unless a value is passed. */
export function Choices({ name, legend, hint, options, value }: { name: string; legend: string; hint?: string; options: readonly (readonly [string, string, string?])[]; value?: string }) {
  return (
    <fieldset>
      <legend className="text-[16px] font-semibold">{legend}</legend>
      {hint && <p className="text-[14px] text-mut">{hint}</p>}
      <div className="mt-2 grid gap-2">
        {options.map(([v, l, d]) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-rule px-4 py-2.5 has-[:checked]:border-teal has-[:checked]:bg-teal-soft">
            <input type="radio" name={name} value={v} defaultChecked={v === value} className="h-5 w-5 flex-none accent-[var(--teal)]" />
            <span><span className="font-medium">{l}</span>{d && <span className="block text-[14px] text-mut">{d}</span>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Checks({ name, legend, hint, options }: { name: string; legend: string; hint?: string; options: readonly (readonly [string, string])[] }) {
  return (
    <fieldset>
      <legend className="text-[16px] font-semibold">{legend}</legend>
      {hint && <p className="text-[14px] text-mut">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-rule px-3.5 py-2 has-[:checked]:border-teal has-[:checked]:bg-teal-soft">
            <input type="checkbox" name={name} value={v} className="h-4 w-4 accent-[var(--teal)]" />{l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A table on a wide screen. On a phone each row becomes a short list, so nothing is cut off at the side. */
export function Table({ head, rows, label }: { head: string[]; rows: React.ReactNode[][]; label: string }) {
  return (
    <table role="table" aria-label={label} className="w-full border-collapse text-left text-[15px] max-sm:block">
      <thead role="rowgroup" className="max-sm:sr-only"><tr role="row">{head.map((h) => <th key={h} role="columnheader" scope="col" className="border-b border-ink/40 py-2 pr-4 text-[14px] font-semibold text-mut">{h}</th>)}</tr></thead>
      <tbody role="rowgroup" className="max-sm:block">
        {rows.map((r, i) => (
          <tr key={i} role="row" className="max-sm:block max-sm:border-t max-sm:border-rule max-sm:py-3">
            {r.map((c, j) => (
              <td key={j} role="cell" className={`align-top tabular-nums max-sm:py-1 sm:border-b sm:border-rule sm:py-3 sm:pr-4 ${c === "" || c == null ? "max-sm:hidden" : j ? "max-sm:flex max-sm:justify-between max-sm:gap-4" : "max-sm:block max-sm:text-[17px]"}`}>
                {j > 0 && <span aria-hidden className="flex-none text-mut sm:hidden">{head[j]}</span>}<span className={j ? "max-sm:text-right" : ""}>{c}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function NoIntervention({ admin }: { admin: boolean }) {
  return (
    <main className="wrap py-10">
      <PageHead title="No intervention yet" sub={admin ? "Start with one training programme and one clear workplace behaviour." : "The L&D team has not linked you to an intervention yet."} />
      {admin && <Link href="/interventions/new" className="btn">New intervention</Link>}
    </main>
  );
}
