"use client";

/** Anything unexpected on a page. Nothing that was saved before is lost. */
export default function ErrorPage() {
  return (
    <main className="wrap py-14">
      <h1 className="text-4xl">This page did not load</h1>
      <p className="mt-3 max-w-xl text-mut">What you saved before is safe. Try again. If it keeps happening, sign in again.</p>
      <div className="mt-6 flex flex-wrap gap-3"><button className="btn" onClick={() => location.reload()}>Try again</button><a className="btn-outline" href="/who">Sign in again</a></div>
    </main>
  );
}
