import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

const nav = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/trips", label: "Trips" },
  { href: "/admin/trips/new", label: "New trip" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="bg-forest p-6 text-paper">
        <Link href="/admin" className="font-serif text-xl font-semibold">Ghumo Admin</Link>
        <nav aria-label="Admin" className="mt-8 flex flex-wrap gap-5 text-sm md:flex-col md:gap-3">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-ochre">{n.label}</Link>
          ))}
          <Link href="/" className="text-paper/60 hover:text-paper md:mt-8">← View site</Link>
        </nav>
      </aside>
      <main id="main" className="p-6 md:p-10">{children}</main>
    </div>
  );
}
