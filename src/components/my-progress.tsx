import type { progressOf, teamGoal } from "@/lib/progress";
import { Panel } from "./ui";

export function TeamGoal({ goal, whose }: { goal: ReturnType<typeof teamGoal>; whose: string }) {
  return (
    <div>
      <p className="text-[15px]"><b>{whose} goal:</b> {goal.done} of {goal.of} verified uses{goal.done === goal.of ? ". Goal reached" : ""}</p>
      <div className="meter mt-2" aria-hidden><i style={{ width: `${(goal.done / goal.of) * 100}%` }} /></div>
    </div>
  );
}

export function MyProgress({ behaviours, progress, goal }: { behaviours: { id: string; name: string }[]; progress: ReturnType<typeof progressOf>; goal: ReturnType<typeof teamGoal> | null }) {
  return (
    <Panel title="My progress" intro="Only work your superior verified counts here. Sending more entries does not.">
      <p className="text-[17px]"><b>{progress.done.size} of {behaviours.length}</b> behaviours verified</p>
      <ul className="mt-2 grid gap-1 text-[15px]">
        {behaviours.map((b) => { const ok = progress.done.has(b.id); return <li key={b.id} className={`flex gap-2 ${ok ? "" : "text-mut"}`}><span aria-hidden className={ok ? "font-bold text-teal" : ""}>{ok ? "✓" : "○"}</span><span>{b.name}<span className="sr-only">{ok ? ", verified" : ", not verified yet"}</span></span></li>; })}
      </ul>
      <h3 className="mt-5 text-[16px]">Badges</h3>
      <ul className="mt-2 grid gap-2">
        {progress.badges.map((b) => (
          <li key={b.name} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${b.earned ? "bg-teal-soft" : "border border-dashed border-rule"}`}>
            <span aria-hidden className={`grid h-8 w-8 flex-none place-items-center rounded-full ${b.earned ? "text-on-teal" : "border border-rule text-mut"}`} style={b.earned ? { background: "var(--grad)" } : undefined}>{b.earned ? "★" : "☆"}</span>
            <span className="text-[15px]"><b className="font-semibold">{b.name}</b><span className="sr-only">{b.earned ? ", earned" : ", not earned yet"}</span><span className="block text-[14px] text-mut">{b.how}</span></span>
          </li>
        ))}
      </ul>
      {goal && <div className="mt-5"><TeamGoal goal={goal} whose="Our team" /></div>}
    </Panel>
  );
}
