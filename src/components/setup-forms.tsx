"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCommitment, createCourse, createPerson, type FormState } from "@/app/actions";

function SetupForm({ title, intro, action, button, children }: {
  title: string; intro: string; button: string;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <section className="card">
      <h2 className="text-[22px]">{title}</h2>
      <p className="mt-1 mb-4 text-[14.5px] text-mut">{intro}</p>
      <form ref={ref} action={formAction} className="grid gap-4">
        {children}
        {state.error && <p role="alert" className="text-[15px] font-medium text-[var(--red-light)]">{state.error}</p>}
        {state.ok && <p role="status" className="text-[15px] font-medium text-[var(--gold-light)]">{state.ok}</p>}
        <button className="btn justify-center !py-3.5" disabled={pending}>{pending ? "Saving…" : button}</button>
      </form>
    </section>
  );
}

const L = "label text-[15px] font-semibold";
const H = "text-[14px] font-normal text-mut";

export function SetupForms({ managers, employees, courses, today }: {
  managers: { id: string; name: string }[];
  employees: { id: string; name: string }[];
  courses: { id: string; title: string }[];
  today: string;
}) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      <SetupForm title="1. Add a person" intro="Employees take the course. Managers approve their work." action={createPerson} button="Add person">
        <label className={L}>Full name<input name="name" className="field font-normal" placeholder="e.g. Aisha Rahman" /></label>
        <label className={L}>Work email<input name="email" type="email" inputMode="email" className="field font-normal" placeholder="name@company.com" /></label>
        <label className={L}>Department<input name="department" className="field font-normal" placeholder="e.g. Finance" /></label>
        <label className={L}>What do they do here?
          <select name="role" defaultValue="employee" className="field font-normal">
            <option value="employee">Employee (takes the course)</option>
            <option value="manager">Manager (approves work)</option>
            <option value="admin">L&amp;D team (sees results)</option>
          </select>
        </label>
        <label className={L}>Their manager <span className={H}>(for employees)</span>
          <select name="managerId" defaultValue="" className="field font-normal">
            <option value="">Not set yet</option>
            {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </SetupForm>

      <SetupForm title="2. Add a course" intro="The training people will take." action={createCourse} button="Add course">
        <label className={L}>Course name<input name="title" className="field font-normal" placeholder="e.g. Excel for Finance" /></label>
        <label className={L}>Who runs it?<input name="provider" className="field font-normal" placeholder="e.g. In-house L&D" /></label>
        <label className={L}>Hours<input name="hours" type="number" min="0" step="0.5" inputMode="decimal" className="field font-normal" placeholder="e.g. 6" /></label>
        <label className={L}>Cost per person <span className={H}>(0 if free)</span><input name="cost" type="number" min="0" step="1" inputMode="decimal" className="field font-normal" placeholder="e.g. 1500" /></label>
      </SetupForm>

      <SetupForm title="3. Give a course to a person" intro="Say what work result we will measure. The 30-day pilot starts on the date you pick." action={createCommitment} button="Start their pilot">
        <label className={L}>Person
          <select name="employeeId" defaultValue="" className="field font-normal">
            <option value="" disabled>Choose…</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className={L}>Course
          <select name="courseId" defaultValue="" className="field font-normal">
            <option value="" disabled>Choose…</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <label className={L}>Which work result will we measure?<input name="workOutcome" className="field font-normal" placeholder="e.g. Monthly report" /></label>
        <label className={L}>How many minutes does it usually take?<span className={H}>Before the course. A rough number is fine.</span>
          <input name="baselineMinutes" type="number" min="1" inputMode="numeric" className="field font-normal" placeholder="e.g. 120" /></label>
        <label className={L}>Start date<input name="startDate" type="date" defaultValue={today} className="field font-normal" /></label>
      </SetupForm>
    </div>
  );
}
