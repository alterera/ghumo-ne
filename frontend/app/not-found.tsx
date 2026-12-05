import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-moss">Error 404</p>
      <h1 className="mt-4 font-serif text-5xl md:text-7xl">Lost the trail.</h1>
      <p className="mt-4 max-w-md text-stone">That page does not exist. Head back and pick a trip instead.</p>
      <div className="mt-8 flex gap-4 text-sm">
        <Link href="/" className="press rounded-full bg-ochre px-6 py-3 font-medium text-white hover:bg-ochre-dark">Home</Link>
        <Link href="/trips" className="press rounded-full border border-ink/30 px-6 py-3 hover:bg-ink hover:text-paper">Browse trips</Link>
      </div>
    </main>
  );
}
