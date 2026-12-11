"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { OTHER_FACTORS, QUALITY } from "@/lib/constants";

type Initial = {
  commitmentId?: string;
  description?: string;
  date: string;
  minutesTaken?: number;
  evidence?: string;
  selfQuality?: number;
  otherFactors?: string[];
};

export function LogForm({
  action,
  commitments,
  initial,
  submitLabel,
  lockCommitment = false,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  commitments: { id: string; label: string }[];
  initial: Initial;
  submitLabel: string;
  lockCommitment?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <form action={formAction} className="mt-6 grid max-w-[660px] gap-4">
      <label className="label">
        Learning commitment
        <select name="commitmentId" id="commitmentId" className="field font-normal" defaultValue={initial.commitmentId} disabled={lockCommitment} required>
          {commitments.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label className="label">
        What I did at work
        <textarea name="description" id="description" required defaultValue={initial.description} rows={3}
          className="field min-h-[88px] resize-y font-normal" placeholder="e.g. Produced three visuals for the quarterly town hall deck" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">
          Date
          <input type="date" name="date" id="date" required defaultValue={initial.date} className="field font-normal" />
        </label>
        <label className="label">
          Time taken (minutes)
          <input type="number" name="minutesTaken" id="minutesTaken" min={1} required inputMode="numeric" defaultValue={initial.minutesTaken} placeholder="45" className="field font-normal" />
        </label>
      </div>
      <label className="label">
        Evidence (file link, document name or who received it)
        <input name="evidence" id="evidence" defaultValue={initial.evidence} className="field font-normal" placeholder="e.g. Shared drive › TownHall_Q4.pptx, slides 4–6" />
      </label>
      <label className="label">
        Quality of the result (self-rated)
        <select name="selfQuality" id="selfQuality" defaultValue={initial.selfQuality ?? 3} className="field font-normal">
          {[1, 2, 3, 4, 5].map((q) => <option key={q} value={q}>{q} · {QUALITY[q]}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="mb-1 text-[15px] font-medium">Other factors that may have helped</legend>
        <p className="mb-2 text-[13.5px] text-mut">Be candid. This keeps the training effect from being overstated.</p>
        <div className="flex flex-wrap gap-2">
          {OTHER_FACTORS.map((f) => (
            <label key={f} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-rule px-3.5 py-2 has-[:checked]:border-teal has-[:checked]:bg-teal-soft has-[:checked]:text-teal">
              <input type="checkbox" name="otherFactors" value={f} defaultChecked={initial.otherFactors?.includes(f)} className="accent-[var(--teal)]" />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <p role="alert" className="min-h-5 text-[13.5px] text-bad">{state.error}</p>
      <div className="flex flex-wrap gap-2.5">
        <button className="btn" disabled={pending}>{pending ? "Submitting…" : submitLabel}</button>
        <Link href="/progress" className="btn-outline">Cancel</Link>
      </div>
    </form>
  );
}
