import { db } from "@/lib/db";
import { GROUPS, getCurrentUser, getSession, signInReady } from "@/lib/session";
import { enterPassword, signOut, switchUser } from "@/app/actions";
import { ROLE_NAME } from "@/lib/constants";
import { ActionForm } from "@/components/action-form";
import { H, L } from "@/components/ui";

const INFO: Record<string, [string, string]> = {
  employee: ["Employees", "Use one agreed behaviour at work, and send what you did with evidence"],
  manager: ["Superiors", "Check the evidence, give feedback and confirm each person’s level"],
  admin: ["L&D Owner", "Set up the intervention, plan the work and check the records"],
  sponsor: ["Business Sponsor", "Review what changed for the business and record Finance’s validation"],
};

export default async function WhoPage() {
  const [session, current] = await Promise.all([getSession(), getCurrentUser()]);
  const open = session?.groups ?? [];
  const roles = GROUPS.filter((g) => open.includes(g.key)).flatMap((g) => [...g.roles]) as string[];
  // Names are only loaded for groups whose password was entered.
  const users = roles.length ? await db.user.findMany({ where: { role: { in: roles } }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true, department: true } }) : [];
  const ready = signInReady();
  return (
    <main className="wrap py-8 sm:py-14">
      <h1 className="text-[clamp(32px,5vw,48px)]">{roles.length ? "Tap your name" : "Sign in to Realise"}</h1>
      <p className="mt-2 max-w-xl text-mut">{roles.length ? "You stay signed in for 12 hours, or until you sign out." : "Enter the demo password for your role. You pick your name next."}</p>
      <div className="mt-8 grid gap-9">
        {roles.map((role) => (
          <section key={role}>
            <h2 className="text-2xl">{INFO[role][0]}</h2>
            <p className="mb-3 text-[14px] text-mut">{INFO[role][1]}</p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {users.filter((u) => u.role === role).map((u) => (
                <form key={u.id} action={switchUser.bind(null, u.id)}>
                  <button className={`flex min-h-16 w-full items-center gap-3.5 rounded-2xl border bg-card p-3 text-left shadow-[var(--shadow)] transition hover:border-teal ${current?.id === u.id ? "border-teal" : "border-rule"}`}>
                    <span className="grid h-11 w-11 flex-none place-items-center rounded-full text-sm font-bold text-on-teal" style={{ background: "var(--grad)" }}>
                      {u.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <span><b className="block text-[17px]">{u.name}</b><span className="text-[13.5px] text-mut">{ROLE_NAME[u.role]}, {u.department}</span></span>
                  </button>
                </form>
              ))}
            </div>
          </section>
        ))}
        {!ready && <p className="max-w-xl rounded-2xl bg-warn-soft px-4 py-3">The demo passwords are not set on this site yet, so nobody can sign in. The README says how to set them.</p>}
        {ready && open.length < GROUPS.length && (
          <section className="card max-w-md">
            {roles.length > 0 && <h2 className="mb-3 text-[20px]">Open another role</h2>}
            <ActionForm key={open.join()} action={enterPassword} submit="Continue" pendingText="Checking…">
              <label className={L}>Demo password<input name="password" type="password" autoComplete="current-password" autoCapitalize="none" className="field font-normal" /><span className={H}>Employees, superiors, and L&amp;D with sponsors each have their own.</span></label>
            </ActionForm>
          </section>
        )}
        {roles.length > 0 && <form action={signOut}><button className="btn-outline">Sign out</button></form>}
      </div>
    </main>
  );
}
