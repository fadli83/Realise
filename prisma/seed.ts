//   --if-empty  used on every deploy: loads the sample only when there is no intervention yet.
//   (no flag)   `npm run db:reset`: puts the sample programmes back to their starting point.
// Neither one deletes people, version 1.0 records, or programmes that people created.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { resetSample } from "../src/lib/sample";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/realise" }),
});

async function main() {
  // Refiles a Problem Solving sample loaded before this category existed. Nothing else in it is touched.
  await db.intervention.updateMany({ where: { isSample: true, category: "functional", title: "Problem Solving & Critical Thinking" }, data: { category: "behavioural" } });
  if (process.argv.includes("--if-empty") && (await db.intervention.count()) > 0) return console.log("Interventions already exist; skipping the sample.");
  await resetSample(db);
  await db.policy.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  console.log("Sample data loaded: 2 interventions, 9 people.");
}

main().finally(() => db.$disconnect());
