const TEXT: Record<string, string> = {
  submitted: "Sent. Your superior will check it.",
};

export function Notice({ code }: { code?: string | string[] }) {
  const msg = typeof code === "string" ? TEXT[code] : undefined;
  if (!msg) return null;
  return (
    <p role="status" className="mt-4 rounded-lg border border-teal/30 bg-teal-soft px-4 py-3 text-[16px] text-teal">
      {msg}
    </p>
  );
}
