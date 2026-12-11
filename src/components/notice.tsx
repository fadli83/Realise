const TEXT: Record<string, string> = {
  submitted: "Submitted. Your manager will verify it.",
  resubmitted: "Resubmitted. Awaiting your manager.",
  verified: "Verified. The employee's skill level has been updated.",
  returned: "Returned to the employee with your comment.",
};

export function Notice({ code }: { code?: string | string[] }) {
  const msg = typeof code === "string" ? TEXT[code] : undefined;
  if (!msg) return null;
  return (
    <p role="status" className="mt-4 rounded-lg border border-teal/30 bg-teal-soft px-4 py-3 text-[15px] text-teal">
      {msg}
    </p>
  );
}
