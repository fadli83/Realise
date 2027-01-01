import { scoreText, type Scores } from "@/lib/competency";

/** Five steps: light up to the score before training, gradient for what was gained, dashed for what was lost. */
function Steps({ before, after }: { before: number | null; after: number | null }) {
  const at = after ?? before ?? 0;
  return (
    <span aria-hidden className="grid grid-cols-5 gap-1">
      {[1, 2, 3, 4, 5].map((i) => {
        const had = before != null && i <= Math.round(before), has = i <= Math.round(at);
        return <i key={i} className={`h-2.5 rounded-full ${had && has ? "bg-teal/45" : had ? "border border-dashed border-bad" : has ? "" : "bg-teal-soft"}`} style={has && !had ? { background: "var(--grad)" } : undefined} />;
      })}
    </span>
  );
}

/** Each behaviour before and after training, 1 to 5. */
export function ScoreRows({ scores }: { scores: Scores }) {
  return (
    <ul>
      {scores.rows.map((r) => (
        <li key={r.id} className="grid gap-x-5 gap-y-1.5 border-t border-rule py-3 text-[15px] sm:grid-cols-[1fr_9rem_8.5rem] sm:items-center">
          <span>{r.name}{r.note && <span className="block text-[14px] text-mut">{r.note}</span>}</span>
          <Steps before={r.before} after={r.after} />
          <span className="tabular-nums sm:text-right"><span className="text-mut">Before </span><b>{scoreText(r.before)}</b><span className="text-mut">, now </span><b>{scoreText(r.after)}</b></span>
        </li>
      ))}
    </ul>
  );
}
