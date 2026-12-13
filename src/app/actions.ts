"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OTHER_FACTORS, OUTCOME_TYPES, RUBRIC, type Rubric } from "@/lib/constants";
import { SESSION_COOKIE, homeFor, requireRole } from "@/lib/session";

export type FormState = { error: string | null; ok?: string };

export async function switchUser(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return;
  (await cookies()).set(SESSION_COOKIE, user.id, { path: "/", sameSite: "lax", httpOnly: true });
  redirect(homeFor(user.role));
}

function parseLogForm(fd: FormData) {
  const description = String(fd.get("description") ?? "").trim();
  const dateStr = String(fd.get("date") ?? "");
  const minutesTaken = Number(fd.get("minutesTaken"));
  const selfQuality = Number(fd.get("selfQuality"));
  const evidence = String(fd.get("evidence") ?? "").trim();
  const reflection = String(fd.get("reflection") ?? "").trim().slice(0, 4000);
  const factors = fd.getAll("otherFactors").map(String).filter((f) => (OTHER_FACTORS as readonly string[]).includes(f));
  const outcomeType = String(fd.get("outcomeType") ?? "");
  const outcomeNote = String(fd.get("outcomeNote") ?? "").trim().slice(0, 1000);
  const valueStr = String(fd.get("outcomeValue") ?? "").trim();
  const outcomeValue = valueStr === "" ? null : Number(valueStr);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!description) return { error: "Describe what you did at work." } as const;
  if (!m) return { error: "Choose the date you applied it." } as const;
  if (!Number.isInteger(minutesTaken) || minutesTaken < 1 || minutesTaken > 10000)
    return { error: "Enter the minutes taken as a whole number." } as const;
  if (!(selfQuality >= 1 && selfQuality <= 5)) return { error: "Choose a quality rating from 1 to 5." } as const;
  const date = new Date(+m[1], +m[2] - 1, +m[3], 12);
  if (date.getTime() > Date.now() + 864e5) return { error: "The date cannot be in the future." } as const;
  const hasOutcome = OUTCOME_TYPES.some(([k]) => k === outcomeType);
  if (outcomeType && !hasOutcome) return { error: "Choose what kind of result improved." } as const;
  if (hasOutcome && !outcomeNote) return { error: "Describe the result that improved, e.g. errors went from 5 to 1." } as const;
  if (outcomeValue != null && !(Number.isFinite(outcomeValue) && outcomeValue >= 0 && outcomeValue <= 10_000_000))
    return { error: "Enter the value as a number, or leave it empty." } as const;
  return {
    data: {
      description, date, minutesTaken, selfQuality, evidence, reflection, otherFactors: JSON.stringify(factors),
      outcomeType: hasOutcome ? outcomeType : "",
      outcomeNote: hasOutcome ? outcomeNote : "",
      outcomeValue: hasOutcome ? outcomeValue : null,
    },
  } as const;
}

export async function submitLog(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireRole("employee");
  const commitmentId = String(fd.get("commitmentId") ?? "");
  const commitment = await db.commitment.findFirst({ where: { id: commitmentId, employeeId: user.id } });
  if (!commitment) return { error: "Choose one of your learning commitments." };
  const parsed = parseLogForm(fd);
  if ("error" in parsed) return { error: parsed.error ?? null };
  await db.applicationLog.create({ data: { commitmentId, ...parsed.data, status: "pending" } });
  revalidatePath("/", "layout");
  redirect("/progress?notice=submitted");
}

export async function resubmitLog(logId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireRole("employee");
  const log = await db.applicationLog.findFirst({ where: { id: logId, commitment: { employeeId: user.id } } });
  if (!log) return { error: "This log was not found." };
  if (log.status !== "returned") return { error: "Only returned logs can be edited." };
  const parsed = parseLogForm(fd);
  if ("error" in parsed) return { error: parsed.error ?? null };
  await db.applicationLog.update({
    where: { id: logId },
    data: {
      ...parsed.data, status: "pending", verifiedLevel: null, verifiedAt: null, verifiedById: null,
      confirmedValue: null, rubric: "{}", observation: "",
    },
  });
  revalidatePath("/", "layout");
  redirect("/progress?notice=resubmitted");
}

export async function reviewLog(_: FormState, fd: FormData): Promise<FormState> {
  const manager = await requireRole("manager");
  const logId = String(fd.get("logId") ?? "");
  const decision = String(fd.get("decision") ?? "");
  const comment = String(fd.get("comment") ?? "").trim();
  const level = Number(fd.get("level"));
  const observation = String(fd.get("observation") ?? "").trim().slice(0, 2000);
  const confirmedStr = String(fd.get("confirmedValue") ?? "").trim();
  const confirmedValue = confirmedStr === "" ? null : Number(confirmedStr);
  const rubric: Rubric = {};
  for (const [k] of RUBRIC) {
    const v = Number(fd.get(`rubric_${k}`));
    if (Number.isInteger(v) && v >= 1 && v <= 5) rubric[k] = v;
  }
  const log = await db.applicationLog.findFirst({
    where: { id: logId, status: "pending", commitment: { employee: { managerId: manager.id } } },
  });
  if (!log) return { error: "This log is no longer awaiting your review." };
  if (decision === "verify") {
    if (!Number.isInteger(level) || level < 1 || level > 5) return { error: "Choose a skill level from L1 to L5." };
    if (Object.keys(rubric).length < RUBRIC.length) return { error: "Rate all three things you observed, from 1 to 5." };
    if (confirmedValue != null && !(Number.isFinite(confirmedValue) && confirmedValue >= 0 && confirmedValue <= 10_000_000))
      return { error: "Enter the value you can confirm as a number, or leave it empty." };
    await db.applicationLog.update({
      where: { id: logId },
      data: {
        status: "verified", verifiedLevel: level, managerComment: comment || null, verifiedById: manager.id, verifiedAt: new Date(),
        rubric: JSON.stringify(rubric), observation, confirmedValue,
      },
    });
  } else if (decision === "return") {
    if (!comment) return { error: "A comment is required when returning a log." };
    await db.applicationLog.update({
      where: { id: logId },
      data: {
        status: "returned", verifiedLevel: null, managerComment: comment, verifiedById: manager.id, verifiedAt: new Date(),
        rubric: "{}", observation: "", confirmedValue: null,
      },
    });
  } else return { error: "Choose Verify or Return." };
  revalidatePath("/", "layout");
  redirect(`/approvals?notice=${decision === "verify" ? "verified" : "returned"}`);
}

export async function updateSettings(input: {
  costRatePerHour: number;
  pocTrainingCost: number;
  currencySymbol: string;
  expectedAppsPerYear: number;
}) {
  await requireRole("admin");
  const clean = {
    costRatePerHour: Math.max(0, Number(input.costRatePerHour) || 0),
    pocTrainingCost: Math.max(0, Number(input.pocTrainingCost) || 0),
    currencySymbol: String(input.currencySymbol ?? "").slice(0, 4),
    expectedAppsPerYear: Math.max(0, Math.round(Number(input.expectedAppsPerYear) || 0)),
  };
  await db.settings.upsert({ where: { id: 1 }, update: clean, create: { id: 1, ...clean } });
  revalidatePath("/insights");
}

// ---- Admin setup: people, courses and who takes which course ----

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function createPerson(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const name = text(fd, "name"), email = text(fd, "email").toLowerCase(), department = text(fd, "department");
  const role = text(fd, "role"), managerId = text(fd, "managerId");
  if (!name) return { error: "Enter the person’s name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!department) return { error: "Enter the department." };
  if (!["employee", "manager", "admin"].includes(role)) return { error: "Choose what this person does." };
  if (role === "employee" && managerId && !(await db.user.findFirst({ where: { id: managerId, role: "manager" } })))
    return { error: "Choose a manager from the list." };
  if (await db.user.findUnique({ where: { email } })) return { error: "Someone with that email already exists." };
  await db.user.create({ data: { name, email, department, role, managerId: role === "employee" && managerId ? managerId : null } });
  revalidatePath("/", "layout");
  return { error: null, ok: `${name} was added.` };
}

export async function createCourse(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const title = text(fd, "title"), provider = text(fd, "provider");
  const hours = Number(fd.get("hours")), cost = Number(fd.get("cost"));
  if (!title) return { error: "Enter the course name." };
  if (!(hours > 0)) return { error: "Enter how many hours the course takes." };
  if (!(cost >= 0)) return { error: "Enter the course cost (0 if free)." };
  await db.course.create({ data: { title, provider: provider || "—", hours, cost } });
  revalidatePath("/", "layout");
  return { error: null, ok: `${title} was added.` };
}

export async function createCommitment(_: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const employeeId = text(fd, "employeeId"), courseId = text(fd, "courseId"), workOutcome = text(fd, "workOutcome");
  const baselineMinutes = Number(fd.get("baselineMinutes")), startStr = text(fd, "startDate");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startStr);
  if (!employeeId || !courseId) return { error: "Choose the person and the course." };
  if (!workOutcome) return { error: "Describe the work result we will measure." };
  if (!Number.isInteger(baselineMinutes) || baselineMinutes < 1) return { error: "Enter the usual minutes as a whole number." };
  if (!m) return { error: "Choose the start date." };
  if (!(await db.user.findFirst({ where: { id: employeeId, role: "employee" } }))) return { error: "Choose an employee." };
  if (!(await db.course.findUnique({ where: { id: courseId } }))) return { error: "Choose a course from the list." };
  if (await db.commitment.findFirst({ where: { employeeId } })) return { error: "This person already has a course set up. The pilot allows one each." };
  const startDate = new Date(+m[1], +m[2] - 1, +m[3], 12);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 30);
  await db.commitment.create({ data: { employeeId, courseId, workOutcome, baselineMinutes, startDate, endDate } });
  revalidatePath("/", "layout");
  return { error: null, ok: "Done. The person can now add what they did." };
}
