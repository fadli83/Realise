export function WrongRole({ need }: { need: string }) {
  return (
    <main className="wrap py-14">
      <h1 className="text-4xl">This page is for {need}</h1>
      <p className="mt-3 max-w-xl text-mut">Use “Viewing as” in the header to switch to someone with that role.</p>
    </main>
  );
}
