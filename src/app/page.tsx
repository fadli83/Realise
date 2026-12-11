import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor, SESSION_COOKIE } from "@/lib/session";

export default async function Home() {
  const picked = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!picked) redirect("/who");
  const user = await getCurrentUser();
  redirect(homeFor(user?.role ?? "employee"));
}
