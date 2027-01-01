export type Role = "employee" | "manager" | "admin" | "sponsor";

// Stored role -> name shown on screen (names follow the Quick Start Playbook).
export const ROLE_NAME: Record<string, string> = {
  admin: "L&D Owner",
  employee: "Employee",
  manager: "Superior",
  sponsor: "Business Sponsor",
};

// Competency levels, the main outcome. 0 = has not reached Skill yet.
export const LEVELS = ["Not yet at Skill", "Skill", "Advance", "Expert"] as const;
export const LEVEL_MEANING = [
  "Has been trained, but cannot do it alone at work yet",
  "Does routine work alone, to the agreed standard",
  "Handles new or difficult cases, and helps others",
  "Sets the standard, teaches others and improves how it is done",
] as const;

export const CATEGORIES = [
  ["technical", "Technical"],
  ["functional", "Non-technical: Functional"],
  ["leadership", "Non-technical: Leadership & Management"],
  ["behavioural", "Non-technical: Behavioural & Soft Skills"],
  ["digital", "Non-technical: General & Digital"],
] as const;
export const categoryLabel = (k: string) => CATEGORIES.find(([c]) => c === k)?.[1] ?? k;

// Starter metrics for each category, so nobody has to invent one. They are suggestions, not agreed measures.
export const METRICS = [
  { category: "technical", name: "Unplanned downtime", unit: "hours a month", lower: true, source: "Maintenance system" },
  { category: "technical", name: "Rework or defects", unit: "cases a month", lower: true, source: "Quality records" },
  { category: "functional", name: "Time on a recurring task", unit: "hours a month", lower: true, source: "Time log or dated samples of work" },
  { category: "functional", name: "Errors", unit: "cases a month", lower: true, source: "Returned or corrected work" },
  { category: "leadership", name: "Team absence", unit: "days a month", lower: true, source: "HR records, team total only" },
  { category: "leadership", name: "Engagement or 360 score", unit: "points", lower: false, source: "Existing team survey" },
  { category: "behavioural", name: "Repeat problems", unit: "cases a month", lower: true, source: "Issue log" },
  { category: "behavioural", name: "Agreed actions finished on time", unit: "% of actions", lower: false, source: "Action log" },
  { category: "digital", name: "Time to prepare a regular report", unit: "hours a month", lower: true, source: "Time log or dated samples of work" },
  { category: "digital", name: "Errors in files or reports", unit: "cases a month", lower: true, source: "Returned or corrected files" },
] as const;

export const OTHER_FACTORS = [
  "New tool or template",
  "Extra staff",
  "Less work",
  "Prior experience",
  "Manager support",
  "Peer help",
  "Other",
] as const;

export const QUALITY = [
  "",
  "Far below the standard",
  "Below the standard",
  "Meets most of it",
  "Meets the standard",
  "Above the standard",
] as const;

export const IMPACT_CLASSES = [
  ["financial", "Saves or earns money", "Shows up as lower cost or higher income"],
  ["capacity", "Frees up time", "Goes into ROI only if Finance accepts the time as money"],
  ["avoidance", "Avoids a cost", "A cost that would have happened did not"],
  ["intangible", "Cannot be put in RM", "Reported in words, never in the ROI"],
  ["none", "No clear change yet", "Nothing to claim at this point"],
] as const;
export const impactLabel = (k: string) => IMPACT_CLASSES.find(([c]) => c === k)?.[1] ?? "Not classified yet";

export const MONTHS = 12;
