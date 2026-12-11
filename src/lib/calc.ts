// Pure calculations shared by server pages and the live dashboard (client).
import { PRIOR_EXPERIENCE } from "./constants";

export type CalcLog = {
  status: string;
  minutesTaken: number;
  verifiedLevel: number | null;
  otherFactors: string[];
};
export type CalcCommitment = { baselineMinutes: number; logs: CalcLog[] };
export type CalcSettings = { costRatePerHour: number; pocTrainingCost: number; expectedAppsPerYear: number };

export const verifiedLogs = (c: CalcCommitment) => c.logs.filter((l) => l.status === "verified");

/** Current level = highest level among verified logs (0 if none). */
export const currentLevel = (c: CalcCommitment) =>
  Math.max(0, ...verifiedLogs(c).map((l) => l.verifiedLevel ?? 0));

export const skillPercent = (level: number) => level * 20;

/** max(0, baseline − minutesTaken), verified logs only. */
export const minutesSaved = (baseline: number, log: CalcLog) =>
  log.status === "verified" ? Math.max(0, baseline - log.minutesTaken) : 0;

export const hoursSaved = (c: CalcCommitment) =>
  c.logs.reduce((s, l) => s + minutesSaved(c.baselineMinutes, l), 0) / 60;

/** Flag when ≥50% of a commitment's logs list prior experience. */
export const priorExperienceFlag = (c: CalcCommitment) =>
  c.logs.length > 0 &&
  c.logs.filter((l) => l.otherFactors.includes(PRIOR_EXPERIENCE)).length / c.logs.length >= 0.5;

export function programmeTotals(commitments: CalcCommitment[], s: CalcSettings) {
  const n = commitments.length || 1;
  const avgSkill = commitments.reduce((t, c) => t + skillPercent(currentLevel(c)), 0) / n;
  const verifiedApps = commitments.reduce((t, c) => t + verifiedLogs(c).length, 0);
  const hours = commitments.reduce((t, c) => t + hoursSaved(c), 0);
  const realisedBenefit = hours * s.costRatePerHour;
  const benefitVsCost = s.pocTrainingCost > 0 ? ((realisedBenefit - s.pocTrainingCost) / s.pocTrainingCost) * 100 : null;
  const benefitPerApp = verifiedApps ? realisedBenefit / verifiedApps : 0;
  const annualProjection = benefitPerApp * s.expectedAppsPerYear * commitments.length;
  return { avgSkill, verifiedApps, hours, realisedBenefit, benefitVsCost, benefitPerApp, annualProjection };
}

export const parseFactors = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export const money = (v: number, symbol: string) => symbol + Math.round(v).toLocaleString("en-US");
