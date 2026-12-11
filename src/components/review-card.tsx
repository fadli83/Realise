"use client";

import { useActionState } from "react";
import { reviewLog } from "@/app/actions";
import { LEVELS } from "@/lib/constants";

export type ReviewItem = {
  id: string;
  employee: string;
  department: string;
  date: string;
  description: string;
  course: string;
  minutesTaken: number;
  baseline: number;
  selfQuality: number;
  evidence: string;
  reflection: string;
  factors: string[];
  currentLevel: number;
};

export function ReviewCard({ item }: { item: ReviewItem }) {
  const [state, action, pending] = useActionState(reviewLog, { error: null });
  const saved = Math.max(0, item.baseline - item.minutesTaken);
  return (
    <article className="card mt-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b>{item.employee}</b>
        <span className="text-[13.5px] text-mut">{item.department} · {item.date}</span>
      </div>
      <p className="mt-2 mb-1.5 text-[17px]">{item.description}</p>
      <p className="text-[13.5px] text-mut tabular-nums">
        {item.course} · {item.minutesTaken} min vs {item.baseline} min baseline ({saved} min saved) · self-rated {item.selfQuality}/5 · evidence: {item.evidence || "—"}
      </p>
      {item.reflection && (
        <p className="mt-2 border-l-2 border-teal px-2.5 py-0.5 text-sm"><span className="text-mut">Reflection:</span> {item.reflection}</p>
      )}
      {item.factors.length > 0 && <p className="mt-1.5 text-[13.5px]">Other factors: {item.factors.join(", ")}</p>}
      <form action={action} className="mt-4 grid gap-3">
        <input type="hidden" name="logId" value={item.id} />
        <label className="label">
          Skill level observed (current: L{item.currentLevel})
          <select name="level" id={`level-${item.id}`} defaultValue={Math.min(5, item.currentLevel + 1)} className="field font-normal">
            {[1, 2, 3, 4, 5].map((i) => <option key={i} value={i}>L{i} · {LEVELS[i]}</option>)}
          </select>
        </label>
        <label className="label">
          Comment
          <input name="comment" id={`comment-${item.id}`} className="field font-normal" placeholder="e.g. Visual used directly by the director" />
        </label>
        <p role="alert" className="min-h-5 text-[13.5px] text-bad">{state.error}</p>
        <div className="flex flex-wrap gap-2.5">
          <button name="decision" value="verify" className="btn" disabled={pending}>Verify</button>
          <button name="decision" value="return" className="btn-danger" disabled={pending}>Return</button>
        </div>
      </form>
    </article>
  );
}
