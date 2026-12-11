export const LEVELS = ["Not yet", "Applied once", "With guidance", "Independent", "Consistent", "Mastery"] as const;

export const LEVEL_MEANING = [
  "No verified application",
  "Applied at work once",
  "Applied with guidance",
  "Applied independently, repeatedly",
  "Consistent quality, little correction",
  "Teaches others or improves the method",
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
  "Needed a lot of help",
  "Usable but rough",
  "Fit for use",
  "Good, minor corrections",
  "Accepted as is",
] as const;

export type Role = "employee" | "manager" | "admin";
export type LogStatus = "pending" | "verified" | "returned";

export const NUDGE_DAYS = 7;
