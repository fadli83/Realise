export function StatusChip({ status, level }: { status: string; level: number | null }) {
  if (status === "verified") return <span className="chip">Verified · L{level}</span>;
  if (status === "returned") return <span className="chip chip-bad">Returned</span>;
  return <span className="chip chip-warn">Awaiting manager</span>;
}
