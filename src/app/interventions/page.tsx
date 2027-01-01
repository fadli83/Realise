import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { chooseIntervention } from "@/app/actions";
import { LEVELS, categoryLabel } from "@/lib/constants";
import { fmtDate, plural } from "@/lib/format";
import { redirect } from "next/navigation";
import { PageHead } from "@/components/ui";
import { WrongRole } from "@/components/wrong-role";

export default async function InterventionsPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return <WrongRole need="L&D" />;
  const list = await db.intervention.findMany({ include: { behaviours: true, sponsor: true, _count: { select: { enrolments: true, opportunities: true } } }, orderBy: { createdAt: "asc" } });
  const open = async (id: string) => { "use server"; await chooseIntervention(id); redirect("/interventions/plan"); };
  return (
    <main className="wrap py-6 sm:py-10">
      <PageHead title="Interventions" sub="Start with one training programme and one clear workplace behaviour." />
      <Link href="/interventions/new" className="btn mb-7">New intervention</Link>
      {!list.length && <p className="text-mut">Nothing is set up yet.</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {list.map((i) => {
          const w = i.behaviours.reduce((t, b) => t + b.weight, 0);
          return (
            <article key={i.id} className="card grid content-between gap-4">
              <div>
                <h2 className="text-[21px]">{i.title}</h2>
                <p className="mt-1 text-[15px] text-mut">{categoryLabel(i.category)}. Aim: {LEVELS[i.targetLevel]}. Sponsor: {i.sponsor.name}</p>
                <p className="mt-3 text-[15px]">{i.businessProblem}</p>
                <p className="mt-3 text-[15px] text-mut">{plural(i._count.enrolments, "participant")}, {plural(i.behaviours.length, "behaviour")}, {plural(i._count.opportunities, "task")}. {fmtDate(i.startDate)} to {fmtDate(i.reviewDate)}</p>
                {w !== 100 && <p className="mt-2 text-[15px] font-medium text-warn">Behaviour weights total {w}%. They must be 100%.</p>}
              </div>
              <form action={open.bind(null, i.id)}><button className="btn-outline">Behaviours and tasks</button></form>
            </article>
          );
        })}
      </div>
    </main>
  );
}
