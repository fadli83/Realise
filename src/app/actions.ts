"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { CATEGORIES, IMPACT_CLASSES, LEVELS, OTHER_FACTORS } from "@/lib/constants";
import { inFuture, parseDate, plural, toInputDate } from "@/lib/format";
import { PICK_COOKIE, getPolicy, loadFull, summarise, visibleTo } from "@/lib/data";
import { resetSample } from "@/lib/sample";
import { becomeUser, endSession, homeFor, openGroup, requireRole } from "@/lib/session";

export type FormState = { error: string | null; ok?: string };
type Act = Promise<FormState>;

const fail = (error: string): FormState => ({ error });
const done = (ok: string): FormState => { revalidatePath("/", "layout"); return { error: null, ok }; };
const text = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);
/** Blank stays null, so an empty box is never read as zero. */
const num = (fd: FormData, k: string) => { const s = text(fd, k, 30); const n = Number(s); return s === "" || !Number.isFinite(n) ? null : n; };
const int = (fd: FormData, k: string, lo: number, hi: number) => { const n = num(fd, k); return n != null && Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
const audit = (interventionId: string, byName: string, what: string, oldValue: string, newValue: string, reason = "") =>
  db.auditEvent.create({ data: { interventionId, byName, what, oldValue, newValue, reason } });

export async function enterPassword(_: FormState, fd: FormData): Act {
  const password = text(fd, "password", 200);
  if (!password) return fail("Enter the password.");
  await new Promise((r) => setTimeout(r, 600)); // slows down guessing
  if (!(await openGroup(password))) return fail("That password is not right. Check capital letters and dashes.");
  return done("");
}

export async function switchUser(userId: string) {
  const user = await becomeUser(userId);
  redirect(user ? homeFor(user.role) : "/who");
}

export async function signOut() {
  await endSession();
  redirect("/who");
}

/** Puts the two sample programmes back to their starting point. Programmes people created stay, unless asked. */
export async function resetDemo(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  if (fd.get("sure") !== "on") return fail("Tick the box first.");
  const all = fd.get("all") === "on";
  const gone = all ? await db.intervention.deleteMany({ where: { isSample: false } }) : { count: 0 };
  await resetSample(db);
  return done(`The samples are back to their starting point.${gone.count ? ` ${plural(gone.count, "other programme")} removed.` : ""}`);
}

export async function chooseIntervention(id: string) {
  await requireRole("admin", "sponsor");
  (await cookies()).set(PICK_COOKIE, id, { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
}

// ---------- Step 1: L&D Owner sets up the intervention ----------

export async function createIntervention(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin");
  const title = text(fd, "title", 200), category = text(fd, "category"), businessProblem = text(fd, "businessProblem");
  const metricName = text(fd, "metricName", 200), metricUnit = text(fd, "metricUnit", 60), metricScope = text(fd, "metricScope");
  const sponsorId = text(fd, "sponsorId"), dataOwnerId = text(fd, "dataOwnerId");
  const people = [...new Set(fd.getAll("participants").map(String))];
  const startDate = parseDate(text(fd, "startDate")), reviewDate = parseDate(text(fd, "reviewDate"));
  const targetLevel = int(fd, "targetLevel", 1, 3), cost = num(fd, "costPerPerson"), paid = num(fd, "paidTimePerPerson") ?? 0, unitValue = num(fd, "unitValue");
  const unitValueBasis = text(fd, "unitValueBasis", 300);

  if (!title) return fail("Enter the programme name.");
  if (!CATEGORIES.some(([k]) => k === category)) return fail("Choose a category.");
  if (!businessProblem) return fail("Describe the business problem this should help.");
  if (!targetLevel) return fail("Choose the level people should reach.");
  if (!startDate || !reviewDate) return fail("Choose the start date and the review date.");
  if (reviewDate <= startDate) return fail("The review date must be after the start date.");
  if (!metricName || !metricUnit) return fail("Enter the result you will measure and its unit.");
  if (!["person", "team"].includes(metricScope)) return fail("Choose whether the result is per person or for the whole team.");
  if (cost == null || cost < 0 || paid < 0) return fail("Enter the cost per person (0 if free).");
  if (unitValue != null && unitValue <= 0) return fail("The RM value must be more than 0. Leave it empty if the result cannot be put in RM.");
  if (unitValue != null && !unitValueBasis) return fail("Say where the RM value comes from.");
  if (!people.length) return fail("Choose at least one participant.");
  const [sponsor, dataOwner, participants] = await Promise.all([
    db.user.findFirst({ where: { id: sponsorId, role: "sponsor" } }),
    db.user.findFirst({ where: { id: dataOwnerId, role: { in: ["admin", "sponsor"] } } }),
    db.user.findMany({ where: { id: { in: people }, role: "employee" } }),
  ]);
  if (!sponsor) return fail("Choose the Business Sponsor.");
  if (!dataOwner) return fail("Choose who supplies the result numbers. It cannot be a participant.");
  if (participants.length !== people.length) return fail("Choose participants from the list.");
  const noSuperior = participants.find((p) => !p.managerId);
  if (noSuperior) return fail(`${noSuperior.name} has no superior yet. Set one in Setup first.`);

  const iv = await db.intervention.create({
    data: {
      title, provider: text(fd, "provider", 200), category, businessProblem, targetLevel, ownerId: user.id, sponsorId, dataOwnerId, startDate, reviewDate,
      metricName, metricUnit, lowerIsBetter: text(fd, "direction") !== "higher", metricScope, metricTarget: num(fd, "metricTarget"),
      costPerPerson: cost, paidTimePerPerson: paid, unitValue, unitValueBasis,
      enrolments: { create: participants.map((p) => ({ userId: p.id })) },
    },
  });
  (await cookies()).set(PICK_COOKIE, iv.id, { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
  redirect("/interventions/plan");
}

/** Wording, the review date and late joiners. What is measured stays as it was agreed at the start. */
export async function updateIntervention(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin");
  const iv = await db.intervention.findUnique({ where: { id: text(fd, "interventionId") }, include: { enrolments: true } });
  if (!iv) return fail("This intervention was not found.");
  const title = text(fd, "title", 200), businessProblem = text(fd, "businessProblem"), reviewDate = parseDate(text(fd, "reviewDate"));
  const add = [...new Set(fd.getAll("participants").map(String))].filter((id) => !iv.enrolments.some((e) => e.userId === id));
  if (!title) return fail("Enter the programme name.");
  if (!businessProblem) return fail("Describe the business problem this should help.");
  if (!reviewDate || reviewDate <= iv.startDate) return fail("The review date must be after the start date.");
  const people = await db.user.findMany({ where: { id: { in: add }, role: "employee", managerId: { not: null } } });
  if (people.length !== add.length) return fail("Everyone you add needs a superior. Set one in Setup first.");
  const from = toInputDate(iv.reviewDate), to = toInputDate(reviewDate);
  await db.$transaction([
    db.intervention.update({ where: { id: iv.id }, data: { title, provider: text(fd, "provider", 200), businessProblem, reviewDate, enrolments: { create: people.map((p) => ({ userId: p.id })) } } }),
    ...(from !== to ? [audit(iv.id, user.name, "Review date", from, to)] : []),
    ...(people.length ? [audit(iv.id, user.name, "Participants added", plural(iv.enrolments.length, "person", "people"), people.map((p) => p.name).join(", "))] : []),
  ]);
  return done("Saved.");
}

/** Only for a programme set up by mistake. Once anything is recorded it stays, so a poor result cannot be removed. */
export async function removeIntervention(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  if (fd.get("sure") !== "on") return fail("Tick the box first.");
  const r = await db.intervention.deleteMany({ where: {
    id: text(fd, "interventionId"), metricValues: { none: {} }, enrolments: { none: { levelBeforeLockedAt: { not: null } } }, opportunities: { none: { OR: [{ submittedAt: { not: null } }, { status: "not_eligible" }] } },
  } });
  if (!r.count) return fail("Something is already recorded here, so this programme stays.");
  revalidatePath("/", "layout");
  redirect("/interventions");
}

// ---------- Step 2: behaviours and opportunities ----------

export async function addBehaviour(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  const interventionId = text(fd, "interventionId"), name = text(fd, "name", 200), success = text(fd, "success"), evidenceNeeded = text(fd, "evidenceNeeded");
  const weight = int(fd, "weight", 1, 100);
  if (!name || !success || !evidenceNeeded) return fail("Fill in the behaviour, what good looks like and the evidence needed.");
  if (!weight) return fail("Enter a weight from 1 to 100.");
  const iv = await db.intervention.findUnique({ where: { id: interventionId }, include: { behaviours: true } });
  if (!iv) return fail("Choose an intervention first.");
  const left = 100 - iv.behaviours.reduce((t, b) => t + b.weight, 0);
  if (weight > left) return fail(left > 0 ? `Only ${left}% is left. All weights together must be 100%.` : "The weights already total 100%. Remove a behaviour first.");
  await db.behaviour.create({ data: { interventionId, name, success, evidenceNeeded, weight } });
  return done("Behaviour added.");
}

export async function removeBehaviour(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  const id = text(fd, "id");
  if (await db.opportunity.count({ where: { behaviourId: id } })) return fail("This behaviour already has planned or sent work, so it stays.");
  await db.behaviour.deleteMany({ where: { id } });
  return done("Behaviour removed.");
}

export async function planOpportunity(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin", "manager");
  const behaviour = await db.behaviour.findUnique({ where: { id: text(fd, "behaviourId") }, include: { intervention: { include: { behaviours: true } } } });
  const dueDate = parseDate(text(fd, "dueDate"));
  const ids = [...new Set(fd.getAll("enrolmentId").map(String))].filter(Boolean);
  if (!behaviour) return fail("Choose a behaviour.");
  if (!ids.length) return fail("Choose at least one person.");
  if (!dueDate) return fail("Choose a date.");
  if (dueDate < behaviour.intervention.startDate) return fail("The date must be on or after the start of the programme.");
  if (behaviour.intervention.behaviours.reduce((t, b) => t + b.weight, 0) !== 100) return fail("The behaviour weights must total 100% before you plan work.");
  const enrolments = await db.enrolment.findMany({
    where: { id: { in: ids }, interventionId: behaviour.interventionId, ...(user.role === "manager" ? { user: { managerId: user.id } } : {}) },
  });
  if (enrolments.length !== ids.length) return fail("Choose people from the list.");
  await db.opportunity.createMany({ data: enrolments.map((e) => ({ interventionId: behaviour.interventionId, enrolmentId: e.id, behaviourId: behaviour.id, dueDate })) });
  return done(enrolments.length === 1 ? "Planned. They will see it on their home page." : `Planned for ${enrolments.length} people.`);
}

/** The chance never came up (leave, job moved). It leaves the adoption rate, so a reason is kept. */
export async function markNotEligible(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin", "manager");
  const reason = text(fd, "reason", 500);
  if (!reason) return fail("Say why this chance did not come up.");
  const o = await db.opportunity.findFirst({
    where: { id: text(fd, "id"), status: "planned", ...(user.role === "manager" ? { enrolment: { user: { managerId: user.id } } } : {}) },
    include: { enrolment: { include: { user: true } }, behaviour: true },
  });
  if (!o) return fail("This one can no longer be changed.");
  await db.$transaction([
    db.opportunity.update({ where: { id: o.id }, data: { status: "not_eligible", feedback: reason, decidedAt: new Date() } }),
    audit(o.interventionId, user.name, `${o.enrolment.user.name}: “${o.behaviour.name}” left out of the adoption rate`, "Planned", "Not applicable", reason),
  ]);
  return done("Left out of the adoption rate.");
}

// ---------- Step 3: employee sends what they did. No result numbers here. ----------

export async function submitApplication(_: FormState, fd: FormData): Act {
  const user = await requireRole("employee");
  const id = text(fd, "opportunityId");
  const doneOn = parseDate(text(fd, "doneOn")), description = text(fd, "description");
  if (!description) return fail("Describe what you did.");
  if (!doneOn) return fail("Choose the date you did it.");
  if (inFuture(doneOn)) return fail("The date cannot be in the future.");
  const data = {
    doneOn, description, context: text(fd, "context"), evidence: text(fd, "evidence", 1000), barrier: text(fd, "barrier"),
    status: "submitted", submittedAt: new Date(),
    // blindRating stays: after a change request the superior has already read the first version.
    compliant: null, quality: null, decidedAt: null,
  };
  if (id) {
    const o = await db.opportunity.findFirst({ where: { id, enrolment: { userId: user.id } }, include: { intervention: true } });
    if (!o) return fail("This was not found.");
    if (doneOn < o.intervention.startDate) return fail("The date must be after the programme started.");
    const r = await db.opportunity.updateMany({ where: { id, status: { in: ["planned", "revision"] } }, data });
    if (!r.count) return fail("You have already sent this one.");
  } else {
    const b = await db.behaviour.findFirst({ where: { id: text(fd, "behaviourId"), intervention: { enrolments: { some: { userId: user.id } } } }, include: { intervention: { include: { enrolments: { where: { userId: user.id } } } } } });
    if (!b) return fail("Choose which behaviour you used.");
    if (doneOn < b.intervention.startDate) return fail("The date must be after the programme started.");
    await db.opportunity.create({ data: { ...data, interventionId: b.interventionId, enrolmentId: b.intervention.enrolments[0].id, behaviourId: b.id, dueDate: doneOn, planned: false } });
  }
  revalidatePath("/", "layout");
  redirect("/home?notice=submitted");
}

// ---------- Step 4: superior ----------

const ownPerson = (managerId: string) => ({ user: { managerId } });

export async function lockStartLevel(_: FormState, fd: FormData): Act {
  const user = await requireRole("manager");
  const level = int(fd, "level", 0, 3), source = text(fd, "source", 300), date = parseDate(text(fd, "date"));
  if (level == null) return fail("Choose the level before training.");
  if (!source) return fail("Say where this level comes from, such as the last competency assessment.");
  if (!date) return fail("Choose the date of that record.");
  const e = await db.enrolment.findFirst({ where: { id: text(fd, "enrolmentId"), ...ownPerson(user.id) }, include: { intervention: true } });
  if (!e) return fail("This person was not found in your team.");
  if (date > e.intervention.startDate) return fail("The record must be dated on or before the start of the programme.");
  const r = await db.enrolment.updateMany({ where: { id: e.id, levelBeforeLockedAt: null }, data: { levelBefore: level, levelBeforeSource: source, levelBeforeDate: date, levelBeforeLockedAt: new Date() } });
  return r.count ? done("Starting level locked.") : fail("The starting level is already locked.");
}

/** The superior's own view is saved before the submission is shown. */
export async function saveBlindRating(_: FormState, fd: FormData): Act {
  const user = await requireRole("manager");
  const rating = int(fd, "rating", 0, 5);
  if (rating == null) return fail("Choose one answer.");
  const r = await db.opportunity.updateMany({
    where: { id: text(fd, "id"), status: "submitted", blindAt: null, enrolment: ownPerson(user.id) },
    data: { blindRating: rating, blindAt: new Date() },
  });
  return r.count ? done("Saved.") : fail("This one is no longer waiting for your view.");
}

export async function decideSubmission(_: FormState, fd: FormData): Act {
  const user = await requireRole("manager");
  const decision = text(fd, "decision"), feedback = text(fd, "feedback"), compliant = text(fd, "compliant"), quality = int(fd, "quality", 1, 5);
  const o = await db.opportunity.findFirst({ where: { id: text(fd, "id"), status: "submitted", enrolment: ownPerson(user.id) } });
  if (!o) return fail("This one is no longer waiting for you.");
  if (!o.blindAt) return fail("Give your own view first.");
  if (!["verify", "revision", "reject"].includes(decision)) return fail("Choose Verify, Ask for changes or Reject.");
  if (!feedback) return fail("Write a short note, so they know why.");
  const verify = decision === "verify";
  if (verify && !["yes", "no"].includes(compliant)) return fail("Say whether it met the agreed standard.");
  if (verify && !quality) return fail("Rate the quality from 1 to 5.");
  const r = await db.opportunity.updateMany({
    where: { id: o.id, status: "submitted" },
    data: {
      status: verify ? "verified" : decision === "reject" ? "rejected" : "revision",
      compliant: verify ? compliant === "yes" : null, quality: verify ? quality : null, feedback, decidedAt: new Date(),
    },
  });
  return r.count ? done("Saved.") : fail("This one is no longer waiting for you.");
}

export async function lockReview(_: FormState, fd: FormData): Act {
  const user = await requireRole("manager");
  const levelNow = int(fd, "levelNow", 0, 3), note = text(fd, "note", 1000), share = int(fd, "trainingShare", 0, 100), confidence = int(fd, "confidence", 0, 100);
  const factors = fd.getAll("otherFactors").map(String).filter((f) => (OTHER_FACTORS as readonly string[]).includes(f));
  const e = await db.enrolment.findFirst({ where: { id: text(fd, "enrolmentId"), ...ownPerson(user.id) }, include: { intervention: true } });
  if (!e) return fail("This person was not found in your team.");
  if (!e.levelBeforeLockedAt) return fail("Lock the level before training first.");
  if (e.intervention.reviewDate.getTime() > Date.now() + 864e5) return fail("The review opens on the review date.");
  if (levelNow == null) return fail("Choose the level you see now.");
  if (!note) return fail("Write one line on what you saw them do.");
  if (share == null) return fail("Enter how much of the change came from training, from 0 to 100.");
  if (confidence == null) return fail("Enter how sure you are, from 0 to 100.");
  const r = await db.enrolment.updateMany({
    where: { id: e.id, reviewLockedAt: null },
    data: { levelNow, levelNowNote: note, otherFactors: JSON.stringify(factors), trainingShare: share, confidence, reviewLockedAt: new Date() },
  });
  return r.count ? done("Review locked.") : fail("This review is already locked.");
}

// ---------- Step 5: impact isolation ----------

async function assessable(fd: FormData, ...roles: ("admin" | "sponsor")[]) {
  const user = await requireRole(...roles);
  const iv = await db.intervention.findFirst({ where: { id: text(fd, "interventionId"), ...visibleTo(user) }, include: { enrolments: true } });
  return { user, iv };
}

/** Before and after values come from the data owner only, and lock on saving. */
export async function saveMetric(_: FormState, fd: FormData): Act {
  const { user, iv } = await assessable(fd, "admin", "sponsor");
  if (!iv) return fail("This intervention was not found.");
  if (iv.dataOwnerId !== user.id) return fail("Only the named data owner can enter these numbers.");
  const slot = text(fd, "slot"), phase = text(fd, "phase"), value = num(fd, "value"), source = text(fd, "source", 300), date = parseDate(text(fd, "date"));
  const person = iv.enrolments.find((e) => e.id === slot);
  const valid = slot === "comparison" || (iv.metricScope === "team" ? slot === "team" : !!person);
  if (!valid) return fail("Choose a row from the list.");
  if (value == null) return fail("Enter the number.");
  if (!date) return fail("Choose the date of the record.");
  if (inFuture(date)) return fail("The date cannot be in the future.");

  if (phase === "before") {
    const isEstimate = fd.get("isEstimate") === "on";
    if (!source && !isEstimate) return fail("Name the record this came from, or tick that it is an estimate.");
    if (date > iv.startDate) return fail("The value before training must be dated on or before the start date.");
    if (await db.metricValue.findUnique({ where: { interventionId_slot: { interventionId: iv.id, slot } } })) return fail("This value is already locked.");
    await db.metricValue.create({
      data: { interventionId: iv.id, slot, kind: person ? "person" : slot, enrolmentId: person?.id ?? null, beforeValue: value, beforeSource: source, beforeDate: date, beforeIsEstimate: isEstimate },
    });
    return done("Saved and locked.");
  }
  if (!source) return fail("Name the record this came from.");
  if (date <= iv.startDate) return fail("The value after training must be dated after the start date.");
  // The random spot-check is drawn here, when the claim is made, so nobody can know in advance.
  const policy = await getPolicy();
  const drawn = slot !== "comparison" && crypto.getRandomValues(new Uint32Array(1))[0] % 100 < policy.spotCheckPercent;
  const r = await db.metricValue.updateMany({
    where: { interventionId: iv.id, slot, afterLockedAt: null },
    data: { afterValue: value, afterSource: source, afterDate: date, afterLockedAt: new Date(), afterById: user.id, ...(drawn ? { checkStatus: "open", checkReason: "random" } : {}) },
  });
  return r.count ? done("Saved and locked.") : fail("Enter the value before training first, or this one is already locked.");
}

export async function saveAssessment(_: FormState, fd: FormData): Act {
  const { user, iv } = await assessable(fd, "admin", "sponsor");
  if (!iv) return fail("This intervention was not found.");
  const credible = text(fd, "credible") === "yes", reason = text(fd, "comparisonReason");
  if (!reason) return fail("Explain why you chose this, so others can judge it.");
  const data = { comparisonCredible: credible, comparisonReason: reason, assumptions: text(fd, "assumptions"), limitations: text(fd, "limitations") };
  const label = (c: boolean) => (c ? "Comparison group" : "Superior’s estimate");
  await db.$transaction([
    db.intervention.update({ where: { id: iv.id }, data }),
    ...(credible !== iv.comparisonCredible ? [audit(iv.id, user.name, "Isolation method", label(iv.comparisonCredible), label(credible), reason)] : []),
  ]);
  return done("Assessment saved.");
}

// ---------- Step 6: value and ROI ----------

export async function saveImpact(_: FormState, fd: FormData): Act {
  const { iv } = await assessable(fd, "admin", "sponsor");
  if (!iv) return fail("This intervention was not found.");
  const impactClass = text(fd, "impactClass"), impactNote = text(fd, "impactNote");
  if (!IMPACT_CLASSES.some(([k]) => k === impactClass)) return fail("Choose the kind of impact.");
  if (!impactNote) return fail("Explain how this result creates value.");
  await db.intervention.update({ where: { id: iv.id }, data: { impactClass, impactNote } });
  return done("Saved.");
}

export async function saveCosts(_: FormState, fd: FormData): Act {
  const { user, iv } = await assessable(fd, "admin");
  if (!iv) return fail("This intervention was not found.");
  const cost = num(fd, "costPerPerson"), paid = num(fd, "paidTimePerPerson") ?? 0, unitValue = num(fd, "unitValue"), basis = text(fd, "unitValueBasis", 300), reason = text(fd, "reason", 500);
  if (cost == null || cost < 0 || paid < 0) return fail("Enter the cost per person (0 if free).");
  if (unitValue != null && unitValue <= 0) return fail("The RM value must be more than 0. Leave it empty if the result cannot be put in RM.");
  if (unitValue != null && !basis) return fail("Say where the RM value comes from.");
  if (!reason) return fail("Give a reason. It stays in the change record.");
  const show = (c: number, p: number, u: number | null) => `Cost ${c}, class time ${p}, value per unit ${u ?? "none"}`;
  await db.$transaction([
    db.intervention.update({ where: { id: iv.id }, data: { costPerPerson: cost, paidTimePerPerson: paid, unitValue, unitValueBasis: basis } }),
    audit(iv.id, user.name, "Costs and RM value", show(iv.costPerPerson, iv.paidTimePerPerson, iv.unitValue), show(cost, paid, unitValue), reason),
  ]);
  return done("Saved.");
}

export async function validateBenefit(_: FormState, fd: FormData): Act {
  const user = await requireRole("sponsor");
  const iv = await loadFull(text(fd, "interventionId"));
  if (!iv || iv.sponsorId !== user.id) return fail("Only the Business Sponsor of this intervention can record this.");
  const amount = num(fd, "amount"), ref = text(fd, "ref", 300), byName = text(fd, "byName", 200), realised = num(fd, "realised"), realisedRef = text(fd, "realisedRef", 300);
  const s = summarise(iv, await getPolicy());
  if (!s.financial) return fail("Set the kind of impact first. Results that cannot be put in RM are not validated.");
  if (s.value.estimated <= 0) return fail("There is no benefit to validate yet.");
  if (amount == null || amount < 0) return fail("Enter the amount Finance accepted.");
  if (amount > s.value.estimated + 0.5) return fail("Finance’s figure cannot be higher than the estimate above.");
  if (!byName || !ref) return fail("Enter who in Finance accepted it, and the reference.");
  if (realised != null && (realised < 0 || realised > amount)) return fail("The amount already seen cannot be higher than the validated amount.");
  if (realised != null && !realisedRef) return fail("Name the record that shows the amount already seen.");
  await db.$transaction([
    db.intervention.update({
      where: { id: iv.id },
      data: { validatedAmount: amount, validatedEstimate: s.value.estimated, validatedRef: ref, validatedByName: byName, validatedAt: new Date(), realisedAmount: realised, realisedRef },
    }),
    audit(iv.id, user.name, "Finance validation", iv.validatedAmount == null ? "None" : String(iv.validatedAmount), String(amount), `${byName}, ${ref}`),
  ]);
  return done("Finance validation recorded.");
}

// ---------- L&D checks and corrections ----------

export async function recordCheck(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin");
  const iv = await loadFull(text(fd, "interventionId"));
  const slot = text(fd, "slot"), result = text(fd, "decision"), note = text(fd, "note");
  const m = iv?.metricValues.find((x) => x.slot === slot);
  if (!iv || !m || m.afterValue == null) return fail("There is nothing to check yet.");
  const unit = summarise(iv, await getPolicy()).value.units.find((u) => u.id === slot);
  const who = unit?.label ?? "Record";
  if (result === "open") {
    await db.metricValue.update({ where: { id: m.id }, data: { checkStatus: "open", checkReason: "manual" } });
    return done("Added to the spot-checks.");
  }
  if (!["passed", "failed"].includes(result)) return fail("Choose Pass or Fail.");
  if (m.afterById === user.id) return fail("You entered this number, so someone else in L&D must check it.");
  if (!note) return fail("Write what you checked.");
  await db.$transaction([
    db.metricValue.update({ where: { id: m.id }, data: { checkStatus: result, checkReason: m.checkReason || "large", checkNote: note, checkedByName: user.name, checkedAt: new Date(), checkedAmount: result === "passed" ? Math.max(0, unit?.amount ?? 0) : null } }),
    audit(iv.id, user.name, `Spot-check: ${who}`, m.checkStatus || "Not checked", result === "passed" ? "Passed" : "Failed", note),
  ]);
  return done("Check recorded.");
}

/** Two programmes measured the same result for the same people. L&D says which one counts the saving. */
export async function decideOverlap(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin");
  const iv = await loadFull(text(fd, "interventionId"));
  const o = iv?.overlaps.find((x) => x.otherId === text(fd, "otherId"));
  const keep = text(fd, "keep"), reason = text(fd, "reason", 500);
  if (!iv || !o || !o.sameMetric) return fail("These programmes no longer overlap.");
  if (!["this", "other", "separate"].includes(keep)) return fail("Choose where the saving counts.");
  if (!reason) return fail("Give a reason. It stays in the change record.");
  const [aId, bId] = [iv.id, o.otherId].sort();
  const keepId = keep === "this" ? iv.id : keep === "other" ? o.otherId : "";
  const data = { keepId, people: JSON.stringify(o.userIds), reason, byName: user.name, at: new Date() };
  const says = (k: string) => (k === "" ? "Two different savings, both count" : `Counts in “${k === iv.id ? iv.title : o.otherTitle}”`);
  const was = o.decision ? says(o.decision.keepId) : "Not decided";
  await db.$transaction([
    db.overlapDecision.upsert({ where: { aId_bId: { aId, bId } }, update: data, create: { aId, bId, ...data } }),
    audit(iv.id, user.name, `Same saving as “${o.otherTitle}”`, was, says(keepId), reason),
    audit(o.otherId, user.name, `Same saving as “${iv.title}”`, was, says(keepId), reason),
  ]);
  return done("Decision recorded.");
}

/** Locked values change only here: L&D, with a reason, and the old value stays in the record. */
export async function correctLocked(_: FormState, fd: FormData): Act {
  const user = await requireRole("admin");
  const iv = await loadFull(text(fd, "interventionId"));
  const [field, slot] = text(fd, "target").split(":"), reason = text(fd, "reason", 500), value = num(fd, "value");
  if (!iv) return fail("This intervention was not found.");
  if (!field || !slot) return fail("Choose what to correct.");
  if (value == null) return fail("Enter the correct value.");
  if (!reason) return fail("Give a reason. It stays in the change record.");
  const m = iv.metricValues.find((x) => x.slot === slot), e = iv.enrolments.find((x) => x.id === slot);
  const who = e?.user.name ?? (slot === "team" ? "Whole team" : "Comparison group");

  if (field === "before" || field === "after") {
    const old = field === "before" ? m?.beforeValue : m?.afterValue;
    if (!m || old == null) return fail("There is no locked value to correct.");
    await db.$transaction([
      db.metricValue.update({ where: { id: m.id }, data: { ...(field === "before" ? { beforeValue: value } : { afterValue: value, afterById: user.id }), ...(slot === "comparison" ? {} : { checkStatus: "open", checkReason: "corrected" }) } }),
      audit(iv.id, user.name, `${who}: value ${field} training`, String(old), String(value), reason),
    ]);
    return done("Corrected. Both values stay in the change record.");
  }
  const levels = field === "levelBefore" || field === "levelNow";
  if (!e || !(levels || field === "trainingShare" || field === "confidence")) return fail("Choose what to correct.");
  const key = field as "levelBefore" | "levelNow" | "trainingShare" | "confidence";
  const old = e[key];
  if (old == null) return fail("There is no locked value to correct.");
  if (!Number.isInteger(value) || value < 0 || value > (levels ? 3 : 100)) return fail(levels ? "Enter a level from 0 to 3: 0 not yet at Skill, 1 Skill, 2 Advance, 3 Expert." : "Enter a percentage from 0 to 100.");
  const name = { levelBefore: "level before training", levelNow: "level now", trainingShare: "share due to training", confidence: "confidence" }[key];
  const show = (v: number) => (levels ? LEVELS[v] : `${v}%`);
  await db.$transaction([
    db.enrolment.update({ where: { id: e.id }, data: { [key]: value } }),
    ...(m && !levels ? [db.metricValue.update({ where: { id: m.id }, data: { checkStatus: "open", checkReason: "corrected" } })] : []),
    audit(iv.id, user.name, `${who}: ${name}`, show(old), show(value), reason),
  ]);
  return done("Corrected. Both values stay in the change record.");
}

export async function savePolicy(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  const spotCheckPercent = int(fd, "spotCheckPercent", 0, 100), largeClaimAmount = num(fd, "largeClaimAmount");
  if (spotCheckPercent == null) return fail("Enter a percentage from 0 to 100.");
  if (largeClaimAmount == null || largeClaimAmount < 0) return fail("Enter the RM amount above which every claim is checked.");
  await db.policy.upsert({ where: { id: 1 }, update: { spotCheckPercent, largeClaimAmount }, create: { id: 1, spotCheckPercent, largeClaimAmount } });
  return done("Saved.");
}

// ---------- People ----------

export async function createPerson(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  const name = text(fd, "name", 200), email = text(fd, "email", 200).toLowerCase(), department = text(fd, "department", 200), role = text(fd, "role"), managerId = text(fd, "managerId");
  if (!name) return fail("Enter the person’s name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (!department) return fail("Enter the department.");
  if (!["employee", "manager", "admin", "sponsor"].includes(role)) return fail("Choose their role.");
  if (role === "employee" && !(await db.user.findFirst({ where: { id: managerId, role: "manager" } }))) return fail("Choose their superior from the list.");
  if (await db.user.findUnique({ where: { email } })) return fail("Someone with that email already exists.");
  await db.user.create({ data: { name, email, department, role, managerId: role === "employee" ? managerId : null } });
  return done(`${name} was added.`);
}

export async function changeSuperior(_: FormState, fd: FormData): Act {
  await requireRole("admin");
  const managerId = text(fd, "managerId");
  const boss = await db.user.findFirst({ where: { id: managerId, role: "manager" } });
  if (!boss) return fail("Choose the new superior.");
  const r = await db.user.updateMany({ where: { id: text(fd, "userId"), role: "employee" }, data: { managerId } });
  return r.count ? done(`${boss.name} is now their superior.`) : fail("Choose the employee.");
}
