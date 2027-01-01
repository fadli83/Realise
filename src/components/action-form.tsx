"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions";

/**
 * Every form in the app. Errors show beside the button and nothing typed is lost
 * (React clears a plain `action` form even when the server answers with an error).
 */
export function ActionForm({ action, submit, pendingText = "Saving…", variant = "btn", resetOnOk = false, hidden = {}, buttons, className = "grid gap-5", children }: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  submit?: string;
  pendingText?: string;
  variant?: "btn" | "btn-outline" | "btn-danger";
  resetOnOk?: boolean;
  hidden?: Record<string, string>;
  /** Several ways to send the same form; the value arrives as "decision". */
  buttons?: { value: string; label: string; variant: "btn" | "btn-outline" | "btn-danger" }[];
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, { error: null });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      if (pending) return;
      const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => run(fd));
    }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {state.error && <p role="alert" className="text-[15px] font-medium text-bad">{state.error}</p>}
      {state.ok && <p role="status" className="text-[15px] font-medium text-teal">{state.ok}</p>}
      <div className="grid gap-2.5 sm:flex sm:flex-wrap">
        {(buttons ?? [{ value: "", label: submit ?? "Save", variant }]).map((b) => (
          <button key={b.label} {...(buttons ? { name: "decision", value: b.value } : {})} disabled={pending} className={`${b.variant} justify-center`}>
            {pending && !buttons ? pendingText : b.label}
          </button>
        ))}
      </div>
    </form>
  );
}
