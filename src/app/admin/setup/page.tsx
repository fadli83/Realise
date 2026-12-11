import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { toInputDate } from "@/lib/format";
import { SetupForms } from "@/components/setup-forms";
import { WrongRole } from "@/components/wrong-role";

const ROLE: Record<string, string> = { employee: "Employee", manager: "Manager", admin: "L&D team" };

export default async function SetupPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return <WrongRole need="the L&D team" />;
  const [people, courses, commitments] = await Promise.all([
    db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], include: { manager: true } }),
    db.course.findMany({ orderBy: { title: "asc" } }),
    db.commitment.findMany({ include: { employee: true, course: true }, orderBy: { employee: { name: "asc" } } }),
  ]);
  const takenIds = new Set(commitments.map((c) => c.employeeId));
  return (
    <div className="noir min-h-[calc(100vh-60px)]">
      <main className="wrap py-7 sm:py-12">
        <h1 className="text-[clamp(30px,4.6vw,46px)]">Set up the pilot</h1>
        <p className="mt-2 max-w-2xl text-mut">Do the three steps in order. After step 3 the person can open the app and start adding what they did.</p>
        <div className="mt-7">
          <SetupForms
            managers={people.filter((p) => p.role === "manager").map((p) => ({ id: p.id, name: p.name }))}
            employees={people.filter((p) => p.role === "employee" && !takenIds.has(p.id)).map((p) => ({ id: p.id, name: p.name }))}
            courses={courses.map((c) => ({ id: c.id, title: c.title }))}
            today={toInputDate(new Date())}
          />
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-[22px]">People ({people.length})</h2>
            <div className="mt-2">
              {people.map((p) => (
                <div key={p.id} className="flex flex-wrap justify-between gap-x-4 border-t border-rule py-2.5 text-[15px]">
                  <span><b>{p.name}</b> <span className="text-mut">· {p.department}</span></span>
                  <span className="text-mut">{ROLE[p.role]}{p.manager ? ` · reports to ${p.manager.name}` : ""}</span>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-[22px]">Who is taking which course ({commitments.length})</h2>
            <div className="mt-2">
              {commitments.map((c) => (
                <div key={c.id} className="border-t border-rule py-2.5 text-[15px]">
                  <b>{c.employee.name}</b> <span className="text-mut">· {c.course.title}</span>
                  <div className="text-[14px] text-mut">{c.workOutcome} · usually {c.baselineMinutes} min</div>
                </div>
              ))}
              {commitments.length === 0 && <p className="text-mut">No one yet. Use step 3.</p>}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
