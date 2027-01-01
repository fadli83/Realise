import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/session";

export default async function Root() {
  const user = await getCurrentUser();
  redirect(user ? homeFor(user.role) : "/who");
}
