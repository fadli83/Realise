import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { switchUser } from "@/app/actions";

const GROUPS = [
  ["employee", "I’m an employee", "See my progress and add what I did at work"],
  ["manager", "I’m a manager", "Check what my team members did"],
  ["admin", "I’m in L&D", "See the results and set up the pilot"],
] as const;

export default async function WhoPage() {
  const [users, current] = await Promise.all([
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, role: true, department: true } }),
    getCurrentUser(),
  ]);
  return (
    <main className="wrap py-8 sm:py-14">
      <h1 className="text-[clamp(32px,5vw,48px)]">Who are you?</h1>
      <p className="mt-2 max-w-xl text-mut">Tap your name to start. This demo has no password yet.</p>
      <div className="mt-8 grid gap-9">
        {GROUPS.map(([role, title, sub]) => (
          <section key={role}>
            <h2 className="text-2xl">{title}</h2>
            <p className="mb-3 text-[14px] text-mut">{sub}</p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {users.filter((u) => u.role === role).map((u) => (
                <form key={u.id} action={switchUser.bind(null, u.id)}>
                  <button className={`flex min-h-16 w-full items-center gap-3.5 rounded-2xl border bg-card p-3 text-left shadow-[var(--shadow)] transition hover:border-teal ${current?.id === u.id ? "border-teal" : "border-rule"}`}>
                    <span className="grid h-11 w-11 flex-none place-items-center rounded-full text-sm font-bold text-on-teal" style={{ background: "var(--grad)" }}>
                      {u.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <span><b className="block text-[17px]">{u.name}</b><span className="text-[13.5px] text-mut">{u.department}</span></span>
                  </button>
                </form>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
