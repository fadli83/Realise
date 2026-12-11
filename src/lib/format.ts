export const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const toInputDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const daysBetween = (a: Date, b: Date) => Math.floor((b.getTime() - a.getTime()) / 864e5);
export const daysLeft = (end: Date) => Math.max(0, Math.ceil((end.getTime() - Date.now()) / 864e5));
