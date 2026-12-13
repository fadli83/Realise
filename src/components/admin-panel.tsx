"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { NUDGE_DAYS, outcomeLabel, sentence } from "@/lib/constants";
import { commitmentBenefit, currentLevel, hoursSaved, logBenefit, managerRating, money, priorExperienceFlag, programmeTotals, rubricAverage, verifiedLogs, type CalcLog } from "@/lib/calc";

type AdminLog = CalcLog & {
  id: string; date: string; description: string; reflection: string;
  outcomeType: string; outcomeNote: string; observation: string;
};
export type AdminRow = {
  id: string; name: string; department: string; manager: string; course: string; outcome: string;
  baselineMinutes: number; startDate: string; endDate: string; logs: AdminLog[];
};
type Settings = { costRatePerHour: number; pocTrainingCost: number; currencySymbol: string; expectedAppsPerYear: number };
type SortKey = "name" | "lv" | "n" | "h" | "ben" | "cost" | "roi" | "idle" | "st";

const pd = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const days = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5);
const fmt = (s: string) => pd(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function AdminPanel({ rows, settings: s, today }: { rows: AdminRow[]; settings: Settings; today: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "risk" | "flag">("all");
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "roi", d: -1 });
  const [open, setOpen] = useState<string | null>(null);
  const cur = s.currencySymbol;

  const T = programmeTotals(rows, s);
  const share = rows.length ? s.pocTrainingCost / rows.length : 0;
  const data = useMemo(() => rows.map((r) => {
    const h = hoursSaved(r), ben = commitmentBenefit(r, s.costRatePerHour), rating = managerRating(r);
    const last = r.logs[0]?.date ?? r.startDate, idle = days(last, today);
    const n = verifiedLogs(r).length;
    const pend = r.logs.filter((l) => l.status === "pending").length;
    const ret = r.logs.filter((l) => l.status === "returned").length;
    const risk = idle >= NUDGE_DAYS || n === 0;
    const st = risk ? "At risk" : pend ? "Awaiting review" : "On track";
    return { r, lv: currentLevel(r), n, h, ben, cost: share, roi: share ? ((ben - share) / share) * 100 : 0, rec: share ? (ben / share) * 100 : 0, idle, pend, ret, risk, st, rating, flag: priorExperienceFlag(r) };
  }), [rows, s.costRatePerHour, share, today]);

  const recovered = s.pocTrainingCost ? (T.realisedBenefit / s.pocTrainingCost) * 100 : 0;
  const start = rows[0]?.startDate ?? today;
  const windowDays = rows[0] ? Math.max(1, days(rows[0].startDate, rows[0].endDate)) : 30;
  const elapsed = Math.max(1, Math.min(windowDays, days(start, today)));
  const pace = (T.realisedBenefit / elapsed) * windowDays;

  const alerts: [string, React.ReactNode][] = [];
  data.filter((d) => d.idle >= NUDGE_DAYS).forEach((d) => alerts.push(["red", <><b>{d.r.name}</b> has not logged an application in {d.idle} days.</>]));
  data.filter((d) => d.flag).forEach((d) => alerts.push(["gold", <><b>{d.r.name}</b> lists prior experience on half or more logs. Consider discounting.</>]));
  data.filter((d) => d.ret).forEach((d) => alerts.push(["gold", <><b>{d.r.name}</b> has {d.ret} returned log{d.ret > 1 ? "s" : ""} to fix and resubmit.</>]));
  const pending = data.reduce((t, d) => t + d.pend, 0);
  if (pending) alerts.push(["gold", <><b>{pending} log{pending > 1 ? "s" : ""}</b> awaiting manager verification.</>]);

  const list = data
    .filter((d) => (!q || `${d.r.name} ${d.r.department} ${d.r.manager}`.toLowerCase().includes(q.toLowerCase())) && (filter === "all" || (filter === "risk" ? d.risk : d.flag)))
    .sort((a, b) => {
      const x = sort.k === "name" ? a.r.name : a[sort.k], y = sort.k === "name" ? b.r.name : b[sort.k];
      return (typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number)) * sort.d;
    });
  const sortBy = (k: SortKey) => setSort((p) => (p.k === k ? { k, d: (-p.d) as 1 | -1 } : { k, d: k === "name" || k === "st" ? 1 : -1 }));

  const kpis: [string, string, string, boolean][] = [
    ["Realised benefit", money(T.realisedBenefit, cur), `${money(T.timeBenefit, cur)} time + ${money(T.resultsBenefit, cur)} results`, false],
    ["Training cost", money(s.pocTrainingCost, cur), `${rows.length} participants`, false],
    ["Return on cost", T.benefitVsCost == null ? "—" : `${T.benefitVsCost >= 0 ? "+" : ""}${T.benefitVsCost.toFixed(0)}%`, "realised to date", (T.benefitVsCost ?? 0) < 0],
    ["Cost recovered", `${recovered.toFixed(0)}%`, "break-even at 100%", false],
    ["Annual projection", money(T.annualProjection, cur), "estimate, not realised", false],
  ];
  const cols: [SortKey, string, boolean][] = [["name", "Participant", false], ["lv", "Level", true], ["n", "Verified", true], ["h", "Hours saved", true], ["ben", "Benefit", true], ["cost", "Cost", true], ["roi", "ROI", true], ["idle", "Last log", true], ["st", "Status", false]];

  return (
    <>
      <h1 className="text-[clamp(28px,4.4vw,46px)]">
        The pilot has recovered <span className="text-[var(--gold-light)]">{recovered.toFixed(0)}%</span> of its {money(s.pocTrainingCost, cur)} training cost
      </h1>
      <p className="mt-2 text-[13.5px] text-mut">
        Day {elapsed} of {windowDays} · {T.verifiedApps} verified applications · at this pace the window ends near {money(pace, cur)} ({s.pocTrainingCost ? ((pace / s.pocTrainingCost) * 100).toFixed(0) : 0}% of cost).
      </p>

      <div className="mt-6 mb-8 grid grid-cols-2 border-t border-[var(--gold)] lg:grid-cols-5">
        {kpis.map(([k, v, sub, neg], i) => (
          <div key={k} className={`py-3.5 pr-3.5 ${i % 2 ? "border-l border-rule pl-3.5" : ""} ${i >= 2 ? "border-t border-rule lg:border-t-0" : ""} ${i === 4 ? "col-span-2 lg:col-span-1" : ""} ${i === 2 || i === 4 ? "lg:border-l lg:pl-3.5" : ""}`}>
            <span className="text-[13.5px] text-mut">{k}</span>
            <strong className={`mt-1 block whitespace-nowrap text-[clamp(26px,3.4vw,38px)] font-bold leading-tight tabular-nums ${neg ? "text-[var(--red-light)]" : "text-[var(--gold-light)]"}`}>{v}</strong>
            <small className="text-[12.5px] text-mut">{sub}</small>
          </div>
        ))}
      </div>

      <div className="grid items-stretch gap-4.5 lg:grid-cols-[1.45fr_1fr]">
        <section className="card flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl">Cumulative realised benefit against cost</h2>
            <span className="text-[13.5px] text-mut">Day {elapsed} of {windowDays}</span>
          </div>
          <BenefitChart rows={rows} settings={s} start={start} windowDays={windowDays} elapsed={elapsed} />
        </section>
        <section className="card">
          <h2 className="text-xl">Cost recovered by participant</h2>
          <p className="mt-1 mb-1.5 text-[13.5px] text-mut">Red line = break-even on each person’s share of the training cost.</p>
          {[...data].sort((a, b) => b.rec - a.rec).map((d) => (
            <div key={d.r.id} className="grid grid-cols-[minmax(6em,8.5em)_minmax(0,1fr)_3.4em] items-center gap-2.5 border-b border-rule py-2.5 text-sm">
              <span>{d.r.name}</span>
              <div className="relative h-3 rounded-sm bg-teal-soft">
                <i className="absolute inset-y-0 left-0 rounded-sm bg-gradient-to-r from-[var(--gold-deep)] to-[var(--gold)]" style={{ width: `${Math.min(100, d.rec)}%` }} />
                <b className="absolute -inset-y-1 right-0 w-0.5 bg-[var(--red)]" />
              </div>
              <span className="text-right tabular-nums text-[var(--gold-light)]">{d.rec.toFixed(0)}%</span>
            </div>
          ))}
          <h2 className="mt-6 text-xl">Needs attention</h2>
          <div className="mt-2">
            {alerts.length === 0 && <p className="text-[13.5px] text-mut">Nothing needs attention.</p>}
            {alerts.map(([c, t], i) => (
              <div key={i} className="flex gap-3 border-t border-rule py-2.5 text-sm">
                <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${c === "red" ? "bg-[var(--red)]" : "bg-[var(--gold)]"}`} />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-9 mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-[22px]">Participants</h2>
        <input type="search" id="admin-search" aria-label="Search participants" placeholder="Search name or department" value={q} onChange={(e) => setQ(e.target.value)} className="field !w-[min(220px,100%)]" />
        <div role="group" aria-label="Filter" className="flex overflow-hidden rounded-lg border border-rule">
          {(["all", "risk", "flag"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`min-h-11 px-3.5 text-sm font-medium ${filter === f ? "bg-[var(--gold)] text-white" : "text-mut"}`}>
              {f === "all" ? "All" : f === "risk" ? "At risk" : "Flagged"}
            </button>
          ))}
        </div>
        <a href="/api/export" className="btn-outline">Export CSV</a>
      </div>

      {/* Phone: cards */}
      <div className="md:hidden">
        {list.map((d) => (
          <article key={d.r.id} className="border-b border-rule py-3.5">
            <div className="flex items-baseline justify-between gap-2"><b>{d.r.name}</b><Status st={d.st} flag={d.flag} /></div>
            <p className="text-[13.5px] text-mut">{d.r.department} · {d.r.manager}</p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-[13.5px]">
              <div><dt className="text-mut">Benefit</dt><dd className="tabular-nums text-[var(--gold-light)]">{money(d.ben, cur)}</dd></div>
              <div><dt className="text-mut">ROI</dt><dd className={`tabular-nums ${d.roi < 0 ? "text-[var(--red-light)]" : "text-[var(--gold-light)]"}`}>{d.roi >= 0 ? "+" : ""}{d.roi.toFixed(0)}%</dd></div>
              <div><dt className="text-mut">Level</dt><dd className="tabular-nums">L{d.lv}</dd></div>
              <div><dt className="text-mut">Verified</dt><dd className="tabular-nums">{d.n}</dd></div>
              <div><dt className="text-mut">Hours saved</dt><dd className="tabular-nums">{d.h.toFixed(1)}</dd></div>
              <div><dt className="text-mut">Last log</dt><dd className="tabular-nums">{d.idle === 0 ? "Today" : `${d.idle}d ago`}</dd></div>
            </dl>
            <button onClick={() => setOpen(open === d.r.id ? null : d.r.id)} className="mt-2 min-h-11 text-sm font-semibold text-[var(--gold-light)]" aria-expanded={open === d.r.id}>
              {open === d.r.id ? "Hide history" : "Show history"}
            </button>
            {open === d.r.id && <History d={d} cur={cur} rate={s.costRatePerHour} />}
          </article>
        ))}
      </div>

      {/* Laptop: sortable table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-[14.5px]">
          <thead>
            <tr className="border-b border-[var(--gold)] text-left text-[13px] text-mut">
              {cols.map(([k, label, num]) => (
                <th key={k} aria-sort={sort.k === k ? (sort.d > 0 ? "ascending" : "descending") : "none"} className={`px-2 py-2.5 font-semibold ${num ? "text-right" : ""}`}>
                  <button onClick={() => sortBy(k)} className="whitespace-nowrap hover:text-ink">
                    {label}{sort.k === k && <span className="text-[var(--gold)]">{sort.d > 0 ? " ↑" : " ↓"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((d) => (
              <Fragment key={d.r.id}>
                <tr onClick={() => setOpen(open === d.r.id ? null : d.r.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(open === d.r.id ? null : d.r.id); } }}
                  tabIndex={0} aria-expanded={open === d.r.id} className="cursor-pointer border-b border-rule align-top hover:bg-teal-soft">
                  <td className="px-2 py-3"><b>{d.r.name}</b><br /><span className="text-[13.5px] text-mut">{d.r.department} · {d.r.manager}</span></td>
                  <td className="px-2 py-3 text-right tabular-nums">L{d.lv}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{d.n}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{d.h.toFixed(1)}</td>
                  <td className="px-2 py-3 text-right tabular-nums text-[var(--gold-light)]">{money(d.ben, cur)}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{money(d.cost, cur)}</td>
                  <td className={`px-2 py-3 text-right tabular-nums ${d.roi < 0 ? "text-[var(--red-light)]" : "text-[var(--gold-light)]"}`}>{d.roi >= 0 ? "+" : ""}{d.roi.toFixed(0)}%</td>
                  <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums">{d.idle === 0 ? "Today" : `${d.idle}d ago`}</td>
                  <td className="px-2 py-3"><Status st={d.st} flag={d.flag} /></td>
                </tr>
                {open === d.r.id && (
                  <tr className="bg-teal-soft/60"><td colSpan={9} className="px-4 py-3.5"><History d={d} cur={cur} rate={s.costRatePerHour} /></td></tr>
                )}
              </Fragment>
            ))}
            {list.length === 0 && <tr><td colSpan={9} className="px-2 py-4 text-mut">No participants match.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3.5 text-[13.5px] text-mut">Select a participant for their application history. Each person’s cost is an equal share of the pilot training cost.</p>
    </>
  );
}

function Status({ st, flag }: { st: string; flag: boolean }) {
  const cls = st === "At risk" ? "border-[var(--red)] bg-[var(--red)] text-white" : st === "On track" ? "border-[var(--gold-deep)] text-[var(--gold-light)]" : "border-rule text-mut";
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{st}</span>
      {flag && <span className="whitespace-nowrap rounded-full border border-rule px-2.5 py-0.5 text-xs font-semibold text-mut">Discount</span>}
    </span>
  );
}

function History({ d, cur, rate }: { d: { r: AdminRow; rating: number | null }; cur: string; rate: number }) {
  const { r } = d;
  return (
    <div className="mt-1 grid gap-1.5 text-sm">
      <p className="mb-1 text-[13.5px] text-mut">
        {r.course} → {r.outcome} · baseline {r.baselineMinutes} min
        {d.rating != null && <> · manager rating {d.rating.toFixed(1)} / 5</>}
      </p>
      {r.logs.length === 0 && <p className="text-mut">No logs yet.</p>}
      {r.logs.map((l) => (
        <div key={l.id} className="flex flex-wrap justify-between gap-2.5 border-b border-dashed border-rule pb-1.5">
          <span>
            {fmt(l.date)} · {l.description}
            {l.reflection && <><br /><span className="text-mut">Reflection: {l.reflection}</span></>}
            {l.outcomeType && <><br /><span className="text-mut">Result: {outcomeLabel(l.outcomeType)}. {sentence(l.outcomeNote)}</span></>}
            {l.status === "verified" && (l.observation || rubricAverage(l.rubric) != null) && (
              <><br /><span className="text-mut">Manager{rubricAverage(l.rubric) != null && ` rated ${rubricAverage(l.rubric)!.toFixed(1)} / 5`}{l.observation && `: ${l.observation}`}</span></>
            )}
          </span>
          <span className="tabular-nums">
            {l.minutesTaken} min · {l.status === "verified" ? `L${l.verifiedLevel} · ${money(logBenefit(r.baselineMinutes, l, rate), cur)}` : l.status}
          </span>
        </div>
      ))}
    </div>
  );
}

function BenefitChart({ rows, settings: s, start, windowDays, elapsed }: { rows: AdminRow[]; settings: Settings; start: string; windowDays: number; elapsed: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { w: W, h: H } = size;
  const ev = rows
    .flatMap((r) => r.logs.filter((l) => l.status === "verified").map((l) => ({ x: Math.max(0, Math.min(windowDays, days(start, l.date))), v: logBenefit(r.baselineMinutes, l, s.costRatePerHour) })))
    .sort((a, b) => a.x - b.x);
  let cum = 0;
  const pts: [number, number][] = [[0, 0]];
  ev.forEach((e) => { pts.push([e.x, cum]); cum += e.v; pts.push([e.x, cum]); });
  pts.push([elapsed, cum]);
  const pace = (cum / elapsed) * windowDays, cost = s.pocTrainingCost;
  const ymax = Math.max(cost, pace, cum, 1) * 1.08;
  const narrow = W < 520;
  const m = { l: narrow ? 44 : 58, r: narrow ? 12 : 20, t: 18, b: 30 };
  const iw = Math.max(1, W - m.l - m.r), ih = Math.max(1, H - m.t - m.b);
  const X = (x: number) => m.l + (x / windowDays) * iw, Y = (v: number) => m.t + ih - (v / ymax) * ih;
  const short = (v: number) => s.currencySymbol + (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : Math.round(v));
  const grid = [cost / 4, cost / 2, (cost * 3) / 4, cost].filter((v) => v > 0 && v <= ymax);
  const ticks = narrow ? [0, 10, 20, 30] : [0, 5, 10, 15, 20, 25, 30];
  const line = pts.map(([x, v], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${X(elapsed)},${Y(0)} L${X(0)},${Y(0)} Z`;
  return (
    <div ref={box} className="relative mt-2.5 min-h-[300px] flex-1">
      {W > 0 && (
        <svg width={W} height={H} className="absolute inset-0" role="img" aria-label={`Cumulative realised benefit ${money(cum, s.currencySymbol)} against training cost ${money(cost, s.currencySymbol)}`}>
          <defs>
            <linearGradient id="gold-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--gold)" stopOpacity=".55" />
              <stop offset="1" stopColor="var(--gold)" stopOpacity=".04" />
            </linearGradient>
          </defs>
          {grid.map((v) => (
            <g key={v}>
              <line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke="var(--rule)" />
              <text x={m.l - 8} y={Y(v) + 4} textAnchor="end">{short(v)}</text>
            </g>
          ))}
          <line x1={m.l} x2={W - m.r} y1={Y(0)} y2={Y(0)} stroke="var(--mut)" />
          {ticks.filter((t) => t <= windowDays).map((t) => <text key={t} x={X(t)} y={H - 8} textAnchor="middle">{t === 0 ? "Day 0" : t}</text>)}
          <line x1={m.l} x2={W - m.r} y1={Y(cost)} y2={Y(cost)} stroke="var(--red)" strokeWidth={2} strokeDasharray="6 5" />
          <text x={W - m.r} y={Y(cost) - 8} textAnchor="end" style={{ fill: "var(--red-light)" }}>Training cost {money(cost, s.currencySymbol)}</text>
          <path d={area} fill="url(#gold-fill)" />
          <path d={line} fill="none" stroke="var(--gold-light)" strokeWidth={2.5} />
          <line x1={X(elapsed)} y1={Y(cum)} x2={X(windowDays)} y2={Y(pace)} stroke="var(--gold)" strokeWidth={1.5} strokeDasharray="2 4" />
          <circle cx={X(elapsed)} cy={Y(cum)} r={5} fill="var(--gold-light)" stroke="var(--card)" strokeWidth={2} />
          <text x={X(elapsed) - 10} y={Y(cum) - 12} textAnchor="end" style={{ fill: "var(--gold-light)", fontWeight: 600 }}>{money(cum, s.currencySymbol)} today</text>
          {W >= 420 && <text x={X(windowDays)} y={Y(pace) - 10} textAnchor="end">Pace to day {windowDays}</text>}
        </svg>
      )}
    </div>
  );
}
