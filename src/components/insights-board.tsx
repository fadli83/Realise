"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { updateSettings } from "@/app/actions";
import { OTHER_FACTORS } from "@/lib/constants";
import { currentLevel, hoursSaved, managerRating, money, outcomeValue, priorExperienceFlag, programmeTotals, skillPercent, verifiedLogs, type CalcLog } from "@/lib/calc";

export type BoardRow = {
  id: string;
  name: string;
  department: string;
  course: string;
  outcome: string;
  baselineMinutes: number;
  logs: CalcLog[];
};
type Settings = { costRatePerHour: number; pocTrainingCost: number; currencySymbol: string; expectedAppsPerYear: number };

export function InsightsBoard({ rows, initialSettings }: { rows: BoardRow[]; initialSettings: Settings }) {
  const [s, setS] = useState(initialSettings);
  const [saving, start] = useTransition();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => start(() => updateSettings(s)), 500);
    return () => clearTimeout(t);
  }, [s]);

  const T = programmeTotals(rows, s);
  const cur = s.currencySymbol;
  const enriched = rows.map((r) => ({ r, lv: currentLevel(r), n: verifiedLogs(r).length, h: hoursSaved(r), flag: priorExperienceFlag(r), res: outcomeValue(r), rating: managerRating(r), factors: [...new Set(r.logs.flatMap((l) => l.otherFactors))] }));
  const allLogs = rows.flatMap((r) => r.logs);
  const factorCounts = OTHER_FACTORS.map((f) => [f, allLogs.filter((l) => l.otherFactors.includes(f)).length] as const);
  const fmax = Math.max(1, ...factorCounts.map(([, n]) => n));
  const roi = T.benefitVsCost;

  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS((p) => ({ ...p, [k]: Number(e.target.value) || 0 }));

  return (
    <>
      <h1 className="text-[clamp(28px,4.4vw,44px)]">
        Verified skill averages {T.avgSkill.toFixed(0)}%, with {T.hours.toFixed(1)} hours saved in the pilot
      </h1>
      <p className="mt-2 text-[13.5px] text-mut">
        Only manager-verified applications are counted. Realised benefit is {money(T.timeBenefit, cur)} from time saved plus {money(T.resultsBenefit, cur)} in measurable results confirmed by managers.
      </p>

      <div className="mt-6 mb-8 grid grid-cols-2 border-t border-ink md:grid-cols-4">
        {[
          ["Average skill", `${T.avgSkill.toFixed(0)}%`],
          ["Verified applications", String(T.verifiedApps)],
          ["Realised benefit", money(T.realisedBenefit, cur)],
          ["Return on training cost", roi == null ? "—" : `${roi >= 0 ? "+" : ""}${roi.toFixed(0)}%`],
        ].map(([k, v], i) => (
          <div key={k} className={`py-3.5 pr-4 ${i % 2 ? "border-l border-rule pl-4" : ""} ${i === 2 ? "md:border-l md:pl-4" : ""} ${i >= 2 ? "border-t border-rule md:border-t-0" : ""}`}>
            <span className="text-[13.5px] text-mut">{k}</span>
            <strong className="mt-1 block whitespace-nowrap text-[clamp(28px,4vw,40px)] font-bold leading-tight tabular-nums">{v}</strong>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <section>
          <h2 className="mb-1.5 text-[22px]">Verified skill level by participant</h2>
          {enriched.map(({ r, lv, flag }) => (
            <div key={r.id} className="grid grid-cols-[minmax(6.5em,9em)_minmax(0,1fr)_3em] items-center gap-3 border-b border-rule py-2">
              <span className="text-[13.5px]">{r.name}{flag && <><br /><span className="text-xs font-semibold text-warn">Prior experience ≥50%</span></>}</span>
              <div className="h-3.5 overflow-hidden rounded-sm bg-teal-soft"><i className="block h-full bg-teal transition-[width] duration-500" style={{ width: `${lv * 20}%` }} /></div>
              <span className="text-right text-[13.5px] tabular-nums">L{lv}</span>
            </div>
          ))}
          <p className="mt-2 text-[13.5px] text-mut">L1 Applied once 20% · L2 With guidance 40% · L3 Independent 60% · L4 Consistent 80% · L5 Mastery 100%</p>
          <h2 className="mt-7 mb-2 text-xl">Other factors reported</h2>
          {factorCounts.map(([f, n]) => (
            <div key={f} className="grid grid-cols-[minmax(0,11em)_minmax(0,1fr)_2em] items-center gap-2.5 py-1 text-sm">
              <span>{f}</span>
              <div className="h-2 overflow-hidden rounded-sm bg-teal-soft"><i className="block h-full bg-mut" style={{ width: `${(n / fmax) * 100}%` }} /></div>
              <span className="text-right tabular-nums">{n}</span>
            </div>
          ))}
        </section>

        <section className="card">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-xl">Benefit assumptions</h2>
            <span className="text-xs text-mut" aria-live="polite">{saving ? "Saving…" : "Saved"}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {([
              ["costRatePerHour", "Cost of time per hour", 1],
              ["pocTrainingCost", "Pilot training cost", 100],
              ["expectedAppsPerYear", "Applications per person per year", 1],
            ] as const).map(([k, label, step]) => (
              <label key={k} className="grid gap-1 text-[13px] text-mut">
                {label}
                <input type="number" min={0} step={step} id={k} value={s[k]} onChange={num(k)} className="field text-ink" />
              </label>
            ))}
            <label className="grid gap-1 text-[13px] text-mut">
              Currency symbol
              <input id="currencySymbol" maxLength={4} value={s.currencySymbol} onChange={(e) => setS((p) => ({ ...p, currencySymbol: e.target.value.slice(0, 4) }))} className="field text-ink" />
            </label>
          </div>
          <p className="mt-3 text-[13.5px] text-mut">
            Realised benefit = Σ max(0, baseline − time taken) on verified applications ÷ 60 × hourly cost, plus the value of measurable results each manager confirmed. Return = (benefit − training cost) ÷ training cost.
          </p>
          <div className="mt-4 border-t border-dashed border-rule pt-3.5">
            <span className="text-[13.5px] text-mut">Annualised projection, not realised</span>
            <strong className="block whitespace-nowrap text-[28px] font-bold tabular-nums">{money(T.annualProjection, cur)} / year</strong>
            <p className="mt-1 text-[13.5px] text-mut">
              {money(T.benefitPerApp, cur)} per verified application × {s.expectedAppsPerYear} applications × {rows.length} participants. An estimate for budgeting.
            </p>
          </div>
        </section>
      </div>

      <div className="mt-9 mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Participant detail</h2>
        <a href="/api/export" className="btn-outline">Export CSV</a>
      </div>
      <div className="md:hidden">
        {enriched.map(({ r, lv, n, h, flag, factors, res, rating }) => (
          <article key={r.id} className="border-b border-rule py-3.5">
            <div className="flex items-baseline justify-between gap-2"><b>{r.name}</b><span className="text-[13.5px] text-mut">{r.department}</span></div>
            <p className="mt-1 text-sm">{r.course} → {r.outcome}</p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-[13.5px]">
              <div><dt className="text-mut">Verified</dt><dd className="tabular-nums">{n}</dd></div>
              <div><dt className="text-mut">Hours saved</dt><dd className="tabular-nums">{h.toFixed(1)}</dd></div>
              <div><dt className="text-mut">Skill</dt><dd className="tabular-nums">{skillPercent(lv)}%</dd></div>
              <div><dt className="text-mut">Results</dt><dd className="tabular-nums">{money(res, cur)}</dd></div>
              <div><dt className="text-mut">Manager rating</dt><dd className="tabular-nums">{rating == null ? "—" : `${rating.toFixed(1)} / 5`}</dd></div>
            </dl>
            <p className="mt-1.5 text-[13.5px] text-mut">Other factors: {factors.length ? factors.join(", ") : "none"}</p>
            {flag && <p className="text-xs font-semibold text-warn">Discount: prior experience</p>}
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-[15px]">
          <thead>
            <tr className="border-b border-ink text-left text-[13px] text-mut">
              <th className="px-2 py-2.5 font-semibold">Participant</th>
              <th className="px-2 py-2.5 font-semibold">Course → work outcome</th>
              <th className="px-2 py-2.5 text-right font-semibold">Verified</th>
              <th className="px-2 py-2.5 text-right font-semibold">Hours saved</th>
              <th className="px-2 py-2.5 text-right font-semibold">Skill</th>
              <th className="px-2 py-2.5 text-right font-semibold">Results confirmed</th>
              <th className="px-2 py-2.5 text-right font-semibold">Manager rating</th>
              <th className="px-2 py-2.5 font-semibold">Other factors</th>
            </tr>
          </thead>
          <tbody>
            {enriched.map(({ r, lv, n, h, flag, factors, res, rating }) => (
              <tr key={r.id} className="border-b border-rule align-top">
                <td className="px-2 py-3"><b>{r.name}</b><br /><span className="text-[13.5px] text-mut">{r.department}</span></td>
                <td className="px-2 py-3">{r.course} → {r.outcome}</td>
                <td className="px-2 py-3 text-right tabular-nums">{n}</td>
                <td className="px-2 py-3 text-right tabular-nums">{h.toFixed(1)}</td>
                <td className="px-2 py-3 text-right tabular-nums">{skillPercent(lv)}%</td>
                <td className="px-2 py-3 text-right tabular-nums">{money(res, cur)}</td>
                <td className="px-2 py-3 text-right tabular-nums">{rating == null ? "—" : `${rating.toFixed(1)} / 5`}</td>
                <td className="px-2 py-3 text-[13.5px]">
                  {factors.length ? factors.join(", ") : "—"}
                  {flag && <><br /><span className="text-xs font-semibold text-warn">Discount: prior experience</span></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
