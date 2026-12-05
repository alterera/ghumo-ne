import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto w-full max-w-7xl px-5 py-6 md:px-8">
        <Link href="/" className="font-serif text-2xl font-semibold">
          Ghumo <span className="text-ochre-dark">Northeast</span>
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-5 pb-20">
        {children}
      </main>
    </div>
  );
}
