"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { OTHER_FACTORS, OUTCOME_TYPES, QUALITY } from "@/lib/constants";
import { VoiceLanguage, VoiceProvider, VoiceTextarea } from "./voice-input";

type Initial = {
  commitmentId?: string;
  description?: string;
  date: string;
  minutesTaken?: number;
  evidence?: string;
  selfQuality?: number;
  reflection?: string;
  otherFactors?: string[];
  outcomeType?: string;
  outcomeNote?: string;
  outcomeValue?: number | null;
};

export function LogForm({ action, commitments, initial, submitLabel, currency = "$" }: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  commitments: { id: string; label: string }[];
  initial: Initial;
  submitLabel: string;
  lockCommitment?: boolean;
  currency?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const quality = initial.selfQuality ?? 3;
  return (
    <VoiceProvider>
      <form action={formAction} className="mt-6 grid max-w-[660px] gap-7">
        <VoiceLanguage />
        {commitments.length > 1 ? (
          <label className="label text-[17px] font-semibold">
            Which course is this for?
            <select name="commitmentId" id="commitmentId" className="field font-normal" defaultValue={initial.commitmentId}>
              {commitments.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
        ) : (
          <input type="hidden" name="commitmentId" value={commitments[0]?.id ?? ""} />
        )}

        <VoiceTextarea label="What did you do?" hint="In your own words. One or two sentences is enough." name="description" id="description" required
          defaultValue={initial.description} placeholder="e.g. I made 3 posters for the safety campaign" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <label className="label text-[17px] font-semibold">
            How many minutes did it take?
            <span className="text-[14px] font-normal text-mut">A rough number is fine.</span>
            <input type="number" name="minutesTaken" id="minutesTaken" min={1} required inputMode="numeric" defaultValue={initial.minutesTaken} placeholder="e.g. 45" className="field !min-h-12 font-normal" />
          </label>
          <label className="label text-[17px] font-semibold">
            When did you do it?
            <span className="text-[14px] font-normal text-mut">Today is already filled in.</span>
            <input type="date" name="date" id="date" required defaultValue={initial.date} className="field !min-h-12 font-normal" />
          </label>
        </div>

        <fieldset>
          <legend className="mb-2.5 text-[17px] font-semibold">How did it turn out?</legend>
          <div className="grid gap-2">
            {[1, 2, 3, 4, 5].map((q) => (
              <label key={q} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-rule px-4 py-2.5 has-[:checked]:border-teal has-[:checked]:bg-teal-soft has-[:checked]:text-teal">
                <input type="radio" name="selfQuality" value={q} defaultChecked={q === quality} className="h-5 w-5 accent-[var(--teal)]" />
                {QUALITY[q]}
              </label>
            ))}
          </div>
        </fieldset>

        <details className="rounded-xl border border-rule bg-card p-4" open={!!initial.outcomeType}>
          <summary className="cursor-pointer text-[16px] font-semibold">Did it improve a result you can measure? <span className="font-normal text-mut">(optional)</span></summary>
          <p className="mt-2 text-[14px] text-mut">Besides saving time. For example fewer errors, money saved, or a happier customer. Your manager will check it.</p>
          <div className="mt-4 grid gap-6">
            <fieldset>
              <legend className="mb-2.5 text-[16px] font-semibold">What improved?</legend>
              <div className="flex flex-wrap gap-2">
                {([["", "Nothing to add"], ...OUTCOME_TYPES] as const).map(([k, label]) => (
                  <label key={k || "none"} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-rule px-4 py-2 has-[:checked]:border-teal has-[:checked]:bg-teal-soft has-[:checked]:text-teal">
                    <input type="radio" name="outcomeType" value={k} defaultChecked={(initial.outcomeType ?? "") === k} className="h-4 w-4 accent-[var(--teal)]" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <VoiceTextarea label="What changed?" hint="Before and after, with numbers if you have them." name="outcomeNote" id="outcomeNote" defaultValue={initial.outcomeNote} placeholder="e.g. Report errors went from 5 a month to 1, so no late-payment fees" />
            <label className="label text-[16px] font-semibold">
              Roughly what is it worth? <span className="font-normal text-mut">({currency}, optional)</span>
              <span className="text-[14px] font-normal text-mut">Leave empty if you are not sure. Your manager confirms the final amount.</span>
              <input type="number" name="outcomeValue" id="outcomeValue" min={0} step="any" inputMode="decimal" defaultValue={initial.outcomeValue ?? undefined} placeholder="e.g. 400" className="field !min-h-12 font-normal" />
            </label>
          </div>
        </details>

        <details className="rounded-xl border border-rule bg-card p-4" open={!!(initial.evidence || initial.reflection || initial.otherFactors?.length)}>
          <summary className="cursor-pointer text-[16px] font-semibold">Add more details <span className="font-normal text-mut">(optional)</span></summary>
          <div className="mt-5 grid gap-6">
            <label className="label text-[16px] font-semibold">
              Where can your manager see the work?
              <span className="text-[14px] font-normal text-mut">A file name, a link, or who received it.</span>
              <input name="evidence" id="evidence" defaultValue={initial.evidence} className="field font-normal" placeholder="e.g. Safety_Poster_Dec.pdf" />
            </label>
            <VoiceTextarea label="What did you learn?" hint="What went well? What will you do differently next time?" name="reflection" id="reflection" defaultValue={initial.reflection} placeholder="e.g. Making a plan first saved me time." />
            <fieldset>
              <legend className="mb-1 text-[16px] font-semibold">Did anything else help you?</legend>
              <p className="mb-2.5 text-[14px] text-mut">Be honest. It helps us see the real effect of the course.</p>
              <div className="flex flex-wrap gap-2">
                {OTHER_FACTORS.map((f) => (
                  <label key={f} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-rule px-4 py-2 has-[:checked]:border-teal has-[:checked]:bg-teal-soft has-[:checked]:text-teal">
                    <input type="checkbox" name="otherFactors" value={f} defaultChecked={initial.otherFactors?.includes(f)} className="h-4 w-4 accent-[var(--teal)]" />
                    {f}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </details>

        <p role="alert" className="min-h-5 text-[15px] font-medium text-bad">{state.error}</p>
        <div className="grid gap-2.5 sm:flex">
          <button className="btn justify-center !py-4 text-[17px]" disabled={pending}>{pending ? "Sending…" : submitLabel}</button>
          <Link href="/progress" className="btn-outline justify-center !py-4 text-[17px]">Cancel</Link>
        </div>
      </form>
    </VoiceProvider>
  );
}
