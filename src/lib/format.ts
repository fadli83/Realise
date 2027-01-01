// Dates are stored at noon UTC, so the calendar day is the same everywhere.
export const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const toInputDate = (d: Date) => d.toISOString().slice(0, 10);

export function parseDate(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || toInputDate(d) !== s ? null : d;
}
/** One day of grace, because the server clock can be behind the user's calendar day. */
export const inFuture = (d: Date) => d.getTime() > Date.now() + 864e5;
