"use client";

import { useActionState } from "react";
import { reviewLog } from "@/app/actions";
import { LEVELS, LEVEL_MEANING } from "@/lib/constants";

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
  const suggested = Math.min(5, item.currentLevel + 1);
  return (
    <article className="card mt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b className="text-[18px]">{item.employee}</b>
        <span className="text-[14px] text-mut">{item.department} · {item.date}</span>
      </div>
      <p className="mt-2 text-[17px]">{item.description}</p>
      <p className="mt-1.5 text-[14.5px] text-mut tabular-nums">
        Took {item.minutesTaken} min. Usually {item.baseline} min, so about {saved} min saved.
        {item.evidence && <> Proof: {item.evidence}.</>}
      </p>
      {item.reflection && <p className="mt-2 border-l-2 border-teal px-2.5 py-0.5 text-[15px]"><span className="text-mut">What they learned:</span> {item.reflection}</p>}
      {item.factors.length > 0 && <p className="mt-1.5 text-[14.5px]">Also helped: {item.factors.join(", ")}</p>}

      <form action={action} className="mt-5 grid gap-4">
        <input type="hidden" name="logId" value={item.id} />
        <fieldset>
          <legend className="mb-2 text-[16px] font-semibold">How well did you see them do it?</legend>
          <div className="grid gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <label key={i} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-rule px-4 py-2.5 has-[:checked]:border-teal has-[:checked]:bg-teal-soft">
                <input type="radio" name="level" value={i} defaultChecked={i === suggested} className="h-5 w-5 flex-none accent-[var(--teal)]" />
                <span><b>{LEVELS[i]}</b><span className="block text-[14px] text-mut">{LEVEL_MEANING[i]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="label text-[16px] font-semibold">
          Short note <span className="font-normal text-mut">(needed if you send it back)</span>
          <input name="comment" id={`comment-${item.id}`} className="field !min-h-12 font-normal" placeholder="e.g. Good work, the poster was used on site" />
        </label>
        <p role="alert" className="min-h-5 text-[15px] font-medium text-bad">{state.error}</p>
        <div className="grid gap-2.5 sm:flex">
          <button name="decision" value="verify" className="btn justify-center !py-3.5" disabled={pending}>Approve</button>
          <button name="decision" value="return" className="btn-danger justify-center !py-3.5" disabled={pending}>Send back</button>
        </div>
      </form>
    </article>
  );
}
