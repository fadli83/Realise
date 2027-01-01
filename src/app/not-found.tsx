import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap py-14">
      <h1 className="text-4xl">There is no page here</h1>
      <p className="mt-3 max-w-xl text-mut">The link may be old or mistyped.</p>
      <Link href="/" className="btn mt-6">Go to the start</Link>
    </main>
  );
}
