"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <h1 className="font-serif text-4xl md:text-6xl">Something went wrong.</h1>
      <p className="mt-4 max-w-md text-stone">Please try again. If it keeps happening, message us on WhatsApp.</p>
      <button onClick={reset} className="press mt-8 rounded-full bg-ochre px-6 py-3 text-sm font-medium text-white hover:bg-ochre-dark">
        Try again
      </button>
    </main>
  );
}
