import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

/** Shown to the wrong role. Someone who is not signed in goes to the sign-in page instead. */
export async function WrongRole({ need }: { need: string }) {
  if (!(await getCurrentUser())) redirect("/who");
  return (
    <main className="wrap py-14">
      <h1 className="text-4xl">This page is for {need}</h1>
      <p className="mt-3 max-w-xl text-mut">Switch to another person to see it.</p>
      <Link href="/who" className="btn mt-6">Switch person</Link>
    </main>
  );
}
