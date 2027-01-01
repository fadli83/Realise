import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { LEVELS, categoryLabel } from "@/lib/constants";
import { money, numText, pct } from "@/lib/calc";
import { LatePanel } from "@/components/late-panel";
import { fmtDate, plural } from "@/lib/format";
import { scoreText } from "@/lib/competency";
import { InterventionPicker } from "@/components/intervention-picker";
import { Figures, LevelTrack, NoIntervention, PageHead, Panel } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function OverviewPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin" && user?.role !== "sponsor") return <WrongRole need="L&D and sponsors" />;
  const admin = user.role === "admin";
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin={admin} />;
  const s = summarise(iv, policy);
  const { levels: lv, adoption: a, value: v } = s;
  const counted = iv.opportunities.filter((o) => o.status !== "not_eligible");
  const sent = counted.filter((o) => o.status !== "planned").length, decided = counted.filter((o) => o.status === "verified" || o.status === "rejected").length;
  const withAfter = v.units.filter((u) => u.change != null).length;

  const steps: { who: string; what: string; state: string; ok: boolean; href?: string }[] = [
    { who: "L&D Owner", what: "Set up the intervention", state: `${plural(iv.enrolments.length, "participant")}, one result to move`, ok: true },
    { who: "L&D Owner", what: "Agree behaviours and plan the work", state: `Weights total ${s.weightTotal}%, ${counted.length} planned or added`, ok: s.weightTotal === 100 && counted.length > 0, href: admin ? "/interventions/plan" : undefined },
    { who: "Employee", what: "Use it at work and send evidence", state: `${sent} of ${counted.length} sent`, ok: counted.length > 0 && sent === counted.length },
    { who: "Superior", what: "Verify the work and confirm the level", state: `${decided} of ${sent} decided, ${lv.reviewed} of ${lv.total} levels reviewed`, ok: sent > 0 && decided === sent && lv.reviewed === lv.total, href: admin ? "/tracking" : undefined },
    { who: "Data owner", what: "Measure the change and isolate the training effect", state: `${withAfter} of ${v.units.length} results in`, ok: v.complete && !!iv.comparisonReason, href: "/impact" },
    { who: "Business Sponsor", what: "Classify the impact and record Finance’s validation", state: !iv.impactClass ? "Not classified yet" : !s.financial ? "No RM claim, reported as is" : s.valid.state === "valid" ? "Validated by Finance" : s.valid.state === "lapsed" ? "Figures changed, needs validating again" : "Not validated yet", ok: !!iv.impactClass && (!s.financial || s.valid.state === "valid"), href: "/value" },
  ];
  const nextStep = steps.findIndex((x) => !x.ok);

  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={lv.reviewed ? `${lv.movedUp} of ${lv.total} trained ${lv.total === 1 ? "person has" : "people have"} moved up a level` : "No levels reviewed yet"}
        sub={<>{iv.businessProblem} {lv.unsupported > 0 && <b className="text-warn">{lv.unsupported} more moved up without verified evidence, so {lv.unsupported === 1 ? "it is" : "they are"} not counted.</b>}</>}>
        <InterventionPicker list={list} current={iv.id} />
      </PageHead>

      <Figures items={[
        { label: "At target level", value: `${lv.atTarget} of ${lv.total}`, note: `Target: ${LEVELS[iv.targetLevel]}` },
        { label: "Adoption (BAR)", value: pct(a.bar), note: `${a.compliant} of ${a.eligible} due chances used to standard` },
        { label: iv.metricName, value: v.averageChange == null ? "—" : `${v.averageChange > 0 ? "" : v.averageChange < 0 ? "Worse by " : ""}${numText(Math.abs(v.averageChange))}`, note: v.averageChange == null ? "No result yet" : `${iv.metricUnit} better on average, all causes`.replace("better", v.averageChange < 0 ? "" : "better") },
        { label: "ROI, validated by Finance", value: pct(s.roi, true), note: s.roi != null ? `12-month projection on ${money(s.valid.amount, policy.currency)}` : s.financial && v.estimated > 0 ? `Estimate of ${money(v.estimated, policy.currency)} not validated` : "No validated benefit" },
      ]} />

      {admin && s.checksOpen + s.overlapsOpen > 0 && (
        <p className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warn-soft px-4 py-3">
          <span>{[s.checksOpen && `${plural(s.checksOpen, "result")} waiting for a spot-check`, s.overlapsOpen && `${plural(s.overlapsOpen, "saving")} claimed by two programmes`].filter(Boolean).join(", ")}. The RM is not counted until you check.</span>
          <Link href="/checks" className="btn-outline">Open Checks</Link>
        </p>
      )}

      {s.groups.filter((g) => !g.trained && g.startMissing.length > 0).map((g) => (
        <p key={g.course.getTime()} className="mt-7 rounded-2xl bg-warn-soft px-4 py-3"><b>Before {fmtDate(g.course)}:</b> {g.startMissing.join(", ")} still {g.startMissing.length === 1 ? "needs" : "need"} a score from before the course. It cannot be collected fairly afterwards.</p>
      ))}

      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <Panel title="People and levels" aside={<Link href="/competency" className="inline-flex min-h-11 items-center font-medium text-teal underline">See scores</Link>} intro="The superior confirms the level, before and after. Suggestions are prompts for you to consider, not decisions.">
          <ul>
            {s.rows.map((r) => (
              <li key={r.e.id} className="grid gap-3 border-t border-rule py-4 sm:grid-cols-[1fr_1.1fr] sm:gap-6">
                <div><b className="text-[17px]">{r.name}</b><p className="text-[15px] text-mut">{r.trained ? `${r.verified} verified to standard${r.scores.change == null ? "" : `. Score ${scoreText(r.scores.before)} to ${scoreText(r.scores.after)}`}` : `Training on ${fmtDate(r.course)}`}</p><p className="mt-1 text-[15px]">{r.suggestion}</p></div>
                <LevelTrack before={r.e.levelBefore} now={r.e.levelNow} target={iv.targetLevel} />
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid gap-6">
          <LatePanel items={s.late} title={`Overdue in ${iv.title}`} />
          <Panel title="Where we are">
            <ol>
              {steps.map((x, i) => (
                <li key={x.what} className={`grid grid-cols-[2.2rem_1fr] gap-3 border-t border-rule py-3 ${i === nextStep ? "rounded-xl border-transparent bg-teal-soft px-3" : ""}`}>
                  <span className={`grid h-8 w-8 place-items-center rounded-full text-[14px] font-bold ${x.ok ? "text-on-teal" : "border border-rule bg-card text-mut"}`} style={x.ok ? { background: "var(--grad)" } : undefined}><span aria-hidden>{x.ok ? "✓" : i + 1}</span><span className="sr-only">{x.ok ? "Done" : "Not done"}</span></span>
                  <div>
                    <b>{x.href ? <Link href={x.href} className="underline decoration-rule underline-offset-4 hover:decoration-teal">{x.what}</Link> : x.what}</b>
                    <p className="text-[14px] text-mut">{x.who}. {x.state}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="About this intervention">
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[15px]">
              {[["Category", categoryLabel(iv.category)], ["L&D Owner", iv.owner.name], ["Business Sponsor", iv.sponsor.name], ["Data owner", iv.dataOwner.name], ["Course dates", s.groups.map((g) => fmtDate(g.course)).join(", ")], ["Levels reviewed", s.groups.map((g) => fmtDate(new Date(g.course.getTime() + iv.reviewDate.getTime() - iv.startDate.getTime()))).join(", ")]].map(([k, x]) => <div key={k} className="contents"><dt className="text-mut">{k}</dt><dd>{x}</dd></div>)}
            </dl>
          </Panel>
        </div>
      </div>
    </main>
  );
}
