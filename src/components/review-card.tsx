"use client";

import { useActionState } from "react";
import { reviewLog } from "@/app/actions";
import { LEVELS, LEVEL_MEANING, RUBRIC, outcomeLabel, sentence } from "@/lib/constants";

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
  outcomeType: string;
  outcomeNote: string;
  outcomeValue: number | null;
  currency: string;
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
      {item.outcomeType && (
        <p className="mt-2 rounded-xl bg-teal-soft px-3 py-2 text-[15px]">
          <b>Result they report: {outcomeLabel(item.outcomeType)}.</b> {sentence(item.outcomeNote)}
          {item.outcomeValue != null && <span className="tabular-nums"> They estimate it is worth {item.currency}{item.outcomeValue.toLocaleString("en-US")}.</span>}
        </p>
      )}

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
        <fieldset>
          <legend className="mb-1 text-[16px] font-semibold">What did you observe?</legend>
          <p className="mb-2.5 text-[14px] text-mut">Rate each from 1 to 5. Needed to approve.</p>
          <div className="grid gap-3">
            {RUBRIC.map(([k, label, ends]) => {
              const [lo, hi] = ends.split(" · ");
              return (
                <div key={k} role="radiogroup" aria-label={label}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[15px]">
                    <span>{label}</span>
                    <span className="text-[13px] text-mut">1 {lo} · 5 {hi}</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((v) => (
                      <label key={v} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-rule tabular-nums has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal">
                        <input type="radio" name={`rubric_${k}`} value={v} className="sr-only" />
                        {v}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>
        <label className="label text-[16px] font-semibold">
          What you saw them do <span className="font-normal text-mut">(optional)</span>
          <textarea name="observation" rows={2} className="field font-normal" placeholder="e.g. Built the report alone and walked the team through it" />
        </label>
        <label className="label text-[16px] font-semibold">
          Value of the result you can confirm <span className="font-normal text-mut">({item.currency}, optional)</span>
          <span className="text-[14px] font-normal text-mut">
            Money saved or earned because of this work, on top of time saved. Put 0 if it was not due to the course. Leave empty if there is none.
          </span>
          <input type="number" name="confirmedValue" min={0} step="any" inputMode="decimal" defaultValue={item.outcomeValue ?? undefined} className="field !min-h-12 font-normal" />
        </label>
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
