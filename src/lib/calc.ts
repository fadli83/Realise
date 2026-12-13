// Pure calculations shared by server pages and the live dashboard (client).
import { PRIOR_EXPERIENCE, RUBRIC, type Rubric } from "./constants";

export type CalcLog = {
  status: string;
  minutesTaken: number;
  verifiedLevel: number | null;
  otherFactors: string[];
  confirmedValue?: number | null;
  rubric?: Rubric;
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

/** Manager-confirmed value of measurable results (beyond time saved), verified logs only. */
export const confirmedValue = (log: CalcLog) => (log.status === "verified" ? Math.max(0, log.confirmedValue ?? 0) : 0);

export const outcomeValue = (c: CalcCommitment) => c.logs.reduce((s, l) => s + confirmedValue(l), 0);

/** Benefit of one log = time saved × hourly cost + manager-confirmed result value. */
export const logBenefit = (baseline: number, log: CalcLog, rate: number) =>
  (minutesSaved(baseline, log) / 60) * rate + confirmedValue(log);

export const commitmentBenefit = (c: CalcCommitment, rate: number) => hoursSaved(c) * rate + outcomeValue(c);

/** Average of a rubric's filled scores (null if none). */
export const rubricAverage = (r: Rubric | undefined) => {
  const v = RUBRIC.map(([k]) => r?.[k]).filter((x): x is number => typeof x === "number");
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Average manager rating across a commitment's verified logs (null if none rated). */
export const managerRating = (c: CalcCommitment) => {
  const v = verifiedLogs(c).map((l) => rubricAverage(l.rubric)).filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

export function programmeTotals(commitments: CalcCommitment[], s: CalcSettings) {
  const n = commitments.length || 1;
  const avgSkill = commitments.reduce((t, c) => t + skillPercent(currentLevel(c)), 0) / n;
  const verifiedApps = commitments.reduce((t, c) => t + verifiedLogs(c).length, 0);
  const hours = commitments.reduce((t, c) => t + hoursSaved(c), 0);
  const timeBenefit = hours * s.costRatePerHour;
  const resultsBenefit = commitments.reduce((t, c) => t + outcomeValue(c), 0);
  const realisedBenefit = timeBenefit + resultsBenefit;
  const benefitVsCost = s.pocTrainingCost > 0 ? ((realisedBenefit - s.pocTrainingCost) / s.pocTrainingCost) * 100 : null;
  const benefitPerApp = verifiedApps ? realisedBenefit / verifiedApps : 0;
  const annualProjection = benefitPerApp * s.expectedAppsPerYear * commitments.length;
  return { avgSkill, verifiedApps, hours, timeBenefit, resultsBenefit, realisedBenefit, benefitVsCost, benefitPerApp, annualProjection };
}

export const parseFactors = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export const parseRubric = (json: string): Rubric => {
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return {};
    const out: Rubric = {};
    for (const [k] of RUBRIC) if (Number.isInteger(v[k]) && v[k] >= 1 && v[k] <= 5) out[k] = v[k];
    return out;
  } catch {
    return {};
  }
};

export const money = (v: number, symbol: string) => symbol + Math.round(v).toLocaleString("en-US");
