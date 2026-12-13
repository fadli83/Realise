// Plain-language names for the five skill steps (0 = nothing approved yet).
export const LEVELS = ["Not started", "Tried once", "With help", "On my own", "Every time", "Teaches others"] as const;

export const LEVEL_MEANING = [
  "Nothing approved yet",
  "Used it at work one time",
  "Used it at work, with someone helping",
  "Does it alone, more than once",
  "Does it well every time, few corrections",
  "Can teach others or improve how it is done",
] as const;

export const OTHER_FACTORS = [
  "Prior experience",
  "Manager support",
  "Change in work assignment",
  "Peer help",
  "New tool or template",
] as const;

export const PRIOR_EXPERIENCE = OTHER_FACTORS[0];

export const QUALITY = [
  "",
  "Needed lots of help",
  "Rough, but usable",
  "Good enough to use",
  "Good, only small fixes",
  "Perfect, accepted as is",
] as const;

export type Role = "employee" | "manager" | "admin";
export type LogStatus = "pending" | "verified" | "returned";

export const NUDGE_DAYS = 7;

// Measurable work results beyond time saved. Value is in the settings currency.
export const OUTCOME_TYPES = [
  ["cost", "Saved money"],
  ["revenue", "Brought in money"],
  ["errors", "Fewer errors or rework"],
  ["quality", "Better quality or customer result"],
  ["other", "Other result"],
] as const;
export type OutcomeType = (typeof OUTCOME_TYPES)[number][0];
/** Ends a free-text note with a full stop so following text reads as a new sentence. */
export const sentence = (t: string) => (t && !/[.!?]$/.test(t.trim()) ? `${t.trim()}.` : t.trim());
export const outcomeLabel = (t: string) => OUTCOME_TYPES.find(([k]) => k === t)?.[1] ?? "";

// Manager feedback on each approval: three things they observed, rated 1–5.
export const RUBRIC = [
  ["quality", "Quality of the work", "Poor · Excellent", "Quality"],
  ["independence", "How independently they did it", "Lots of help · Fully alone", "Independence"],
  ["impact", "Effect on the work result", "None yet · Clear improvement", "Effect"],
] as const;
export type RubricKey = (typeof RUBRIC)[number][0];
export type Rubric = Partial<Record<RubricKey, number>>;
