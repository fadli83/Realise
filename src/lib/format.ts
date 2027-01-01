// Chosen dates are stored at noon UTC, which is the same calendar day in Malaysia. Times of saving are shown as the day in Malaysia.
const ZONE = "Asia/Kuala_Lumpur";
export const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: ZONE });
export const fmtMonth = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: ZONE });
export const toInputDate = (d: Date) => d.toISOString().slice(0, 10);

export function parseDate(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || toInputDate(d) !== s ? null : d;
}
/** One day of grace, because the server clock can be behind the user's calendar day. */
export const inFuture = (d: Date) => d.getTime() > Date.now() + 864e5;

/** Today's calendar day in Malaysia, at noon UTC like every stored date. */
export const today = () => new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: ZONE })}T12:00:00Z`);
/** Whole days from one date to another, by calendar day. */
export const daysBetween = (from: Date, to: Date) => { const day = (d: Date) => Math.floor((d.getTime() + 8 * 36e5) / 864e5); return day(to) - day(from); };
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
