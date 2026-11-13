import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="bg-forest p-6 text-paper">
        <Link href="/admin" className="font-serif text-xl font-semibold">Ghumo Admin</Link>
        <nav aria-label="Admin" className="mt-8 flex gap-5 text-sm md:flex-col md:gap-3">
          <Link href="/admin" className="hover:text-ochre">Dashboard</Link>
          <Link href="/admin/trips" className="hover:text-ochre">Trips</Link>
          <Link href="/admin/trips/new" className="hover:text-ochre">New trip</Link>
          <Link href="/" className="text-paper/60 hover:text-paper md:mt-8">← View site</Link>
        </nav>
      </aside>
      <main id="main" className="p-6 md:p-10">{children}</main>
    </div>
  );
}
