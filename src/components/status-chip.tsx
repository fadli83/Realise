export function StatusChip({ status, level }: { status: string; level: number | null }) {
  if (status === "verified") return <span className="chip">Approved · Step {level}</span>;
  if (status === "returned") return <span className="chip chip-bad">Needs changes</span>;
  return <span className="chip chip-warn">Waiting for manager</span>;
}
