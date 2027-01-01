import { getCurrentUser } from "@/lib/session";
import { correctLocked, decideOverlap, recordCheck } from "@/app/actions";
import { getPolicy, pickIntervention, summarise } from "@/lib/data";
import { money, numText } from "@/lib/calc";
import { fmtDate } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { InterventionPicker } from "@/components/intervention-picker";
import { Choices, L, NoIntervention, PageHead, Panel } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

const REASON: Record<string, string> = { random: "Picked at random", large: "Large claim", corrected: "A locked value was corrected", manual: "Added by L&D" };

export default async function ChecksPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const [{ list, iv }, policy] = await Promise.all([pickIntervention(user), getPolicy()]);
  if (!iv) return <NoIntervention admin />;
  const s = summarise(iv, policy), rm = (x: number) => money(x, policy.currency);
  const units = s.value.units.map((u) => ({ u, m: s.slot(u.id) })).filter((x) => x.m?.afterValue != null);
  const isOpen = (x: (typeof units)[number]) => x.m?.checkStatus === "open" || x.u.hold === "check_open";
  const open = units.filter(isOpen), other = units.filter((x) => !isOpen(x));
  const shared = iv.overlaps.filter((o) => o.slots.length || o.decision), undecided = shared.filter((o) => !o.decision).length;
  const todo = [open.length && `${open.length} ${open.length === 1 ? "record needs" : "records need"} a spot-check`, undecided && `${undecided} ${undecided === 1 ? "saving needs" : "savings need"} a decision`].filter(Boolean).join(", ");
  const people = iv.enrolments.filter((e) => e.levelBeforeLockedAt);
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title={todo || "No checks are waiting"}
        sub={`About ${policy.spotCheckPercent}% of results are picked at random when they are entered, plus every claim above ${rm(policy.largeClaimAmount)}. RM under an open check is not counted.`}>
        <InterventionPicker list={list} current={iv.id} />
      </PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-6">
          {shared.length > 0 && (
            <Panel title="Same saving, two programmes" intro="Both programmes measure the same result for the same people. The claim recorded first keeps counting until you decide.">
              {shared.map((o) => {
                const form = (
                  <ActionForm key={`${iv.id}-${o.decision?.at.getTime()}`} action={decideOverlap} submit="Record decision" hidden={{ interventionId: iv.id, otherId: o.otherId }} className="mt-3 grid gap-4">
                    <Choices name="keep" legend="Where does the saving count?" options={[["this", `In “${iv.title}”`, "This programme"], ["other", `In “${o.otherTitle}”`], ["separate", "In both", "They are two different savings"]]} />
                    <label className={L}>Why?<input name="reason" className="field font-normal" placeholder="e.g. Both use the same issue log" /></label>
                  </ActionForm>
                );
                return (
                  <article key={o.otherId} className="border-t border-rule py-4">
                    <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-[18px]">{iv.title} and {o.otherTitle}</h3><span className={`chip ${o.decision ? "" : "chip-warn"}`}>{o.decision ? "Decided" : "Needs a decision"}</span></div>
                    <p className="mt-1 text-[15px]">{iv.metricName}, for {o.names.join(", ")}.</p>
                    {o.decision ? (
                      <>
                        <p className="mt-1 text-[15px]"><b>{o.decision.state === "separate" ? "Counts in both." : `Counts in “${o.decision.state === "mine" ? iv.title : o.otherTitle}” only.`}</b> {o.decision.reason.replace(/\.$/, "")}. <span className="text-mut">{o.decision.byName}, {fmtDate(o.decision.at)}</span></p>
                        <details><summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-teal underline">Change this decision</summary>{form}</details>
                      </>
                    ) : form}
                  </article>
                );
              })}
            </Panel>
          )}
          <Panel title="Spot-checks">
            {!units.length && <p className="text-mut">Records appear here once results after training are in.</p>}
            {open.map(({ u, m }) => m && (
              <article key={u.id} className="border-t border-rule py-4">
                <div className="flex flex-wrap justify-between gap-2"><h3 className="text-[18px]">{u.label}</h3><span className="chip chip-warn">{u.large && m.checkReason !== "corrected" ? REASON.large : REASON[m.checkReason] ?? "To check"}</span></div>
                <p className="my-2 text-[15px]">{numText(m.beforeValue)} ({m.beforeSource || "estimate"}) to {numText(m.afterValue)} ({m.afterSource}) {iv.metricUnit}. Claim: {u.amount == null ? "not worked out yet" : rm(u.amount)}.</p>
                <ActionForm key={iv.id} action={recordCheck} hidden={{ interventionId: iv.id, slot: u.id }} className="grid gap-3" buttons={[{ value: "passed", label: "Pass", variant: "btn" }, { value: "failed", label: "Fail", variant: "btn-danger" }]}>
                  <label className={L}>What did you check?<input name="note" className="field font-normal" placeholder="e.g. Opened both time logs, numbers match" /></label>
                </ActionForm>
              </article>
            ))}
            {other.map(({ u, m }) => m && (
              <article key={u.id} className="border-t border-rule py-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><b>{u.label}</b><span className={`chip ${m.checkStatus === "failed" ? "chip-bad" : ""}`}>{m.checkStatus === "passed" ? "Passed" : m.checkStatus === "failed" ? "Failed" : "Not picked"}</span></div>
                {m.checkNote && <p className="text-[15px] text-mut">{m.checkNote} ({m.checkedByName})</p>}
                <ActionForm key={iv.id} action={recordCheck} hidden={{ interventionId: iv.id, slot: u.id }} className="mt-2 grid gap-2" buttons={[{ value: "open", label: m.checkStatus ? "Check again" : "Check this one", variant: "btn-outline" }]} />
              </article>
            ))}
          </Panel>
          <Panel title="Change record" intro="Every correction, with the old and the new value.">
            {!iv.events.length && <p className="text-mut">No changes yet.</p>}
            <ul>{iv.events.map((e) => <li key={e.id} className="border-t border-rule py-3 text-[15px]"><b>{e.what}</b><p>{e.oldValue} → {e.newValue}</p><p className="text-mut">{e.reason && `${e.reason}. `}{e.byName}, {fmtDate(e.at)}</p></li>)}</ul>
          </Panel>
        </div>
        <div className="grid gap-6">
          <Panel title="Worth a second look" intro="A flag is a question to ask, not proof of anything wrong.">
            {!s.flags.length && <p className="text-mut">Nothing stands out.</p>}
            <ul>{s.flags.map((f, i) => <li key={i} className="border-t border-rule py-3 text-[15px]"><b>{f.who}</b><p>{f.text}</p></li>)}</ul>
          </Panel>
          <Panel title="Correct a locked value" intro="Only L&D can do this, and both values stay visible. A corrected result goes back to the spot-checks.">
            <ActionForm key={iv.id} action={correctLocked} submit="Correct it" resetOnOk hidden={{ interventionId: iv.id }}>
              <label className={L}>What needs correcting?
                <select name="target" defaultValue="" className="field font-normal"><option value="" disabled>Choose…</option>
                  {iv.metricValues.map((m) => { const who = iv.enrolments.find((e) => e.id === m.slot)?.user.name ?? (m.slot === "team" ? "Whole team" : "Comparison group"); return [<option key={`b${m.id}`} value={`before:${m.slot}`}>{who}: value before, {numText(m.beforeValue)}</option>, m.afterValue != null && <option key={`a${m.id}`} value={`after:${m.slot}`}>{who}: value after, {numText(m.afterValue)}</option>]; })}
                  {people.map((e) => [<option key={`l${e.id}`} value={`levelBefore:${e.id}`}>{e.user.name}: level before</option>, ...e.startScores.map((x) => <option key={x.id} value={`score:${e.id}/${x.behaviourId}`}>{e.user.name}: score before, {iv.behaviours.find((b) => b.id === x.behaviourId)?.name}</option>), ...(e.reviewLockedAt ? [<option key={`n${e.id}`} value={`levelNow:${e.id}`}>{e.user.name}: level now</option>, <option key={`s${e.id}`} value={`trainingShare:${e.id}`}>{e.user.name}: share from training</option>, <option key={`c${e.id}`} value={`confidence:${e.id}`}>{e.user.name}: how sure</option>] : [])])}
                </select>
              </label>
              <label className={L}>Correct value<input name="value" type="number" step="any" className="field font-normal" /><span className="text-[14px] font-normal text-mut">For a level: 0 not yet at Skill, 1 Skill, 2 Advance, 3 Expert. For a score: 1 to 5.</span></label>
              <label className={L}>Reason<input name="reason" className="field font-normal" /></label>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </main>
  );
}
