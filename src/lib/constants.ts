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
