import Link from "next/link";

export function WrongRole({ need }: { need: string }) {
  return (
    <main className="wrap py-14">
      <h1 className="text-4xl">This page is for {need}</h1>
      <p className="mt-3 max-w-xl text-mut">Choose a different person to see it.</p>
      <Link href="/who" className="btn mt-6">Switch person</Link>
    </main>
  );
}
