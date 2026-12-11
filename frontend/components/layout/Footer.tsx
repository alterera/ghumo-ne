import Link from "next/link";
import { siteConfig } from "@/lib/seo";
import { LoginLink } from "@/components/auth/LoginDialog";

const cols = [
  {
    title: "Travel",
    links: [
      { href: "/trips", label: "All trips" },
      { href: "/trips?type=day", label: "Day trips" },
      { href: "/destinations", label: "Destinations" },
      { href: "/book", label: "Book a trip" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/faq", label: "FAQ" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms & cancellation" },
    ],
  },
];

async function Year() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

export function Footer() {
  return (
    <footer className="bg-forest text-paper">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-8">
        <div>
          <p className="font-serif text-2xl font-semibold">Ghumo Northeast</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
            Small-group journeys across Northeast India and Bhutan, led by people who live here.
          </p>
          <address className="mt-6 text-sm not-italic leading-relaxed text-paper/70">
            {siteConfig.address}
            <br />
            <a className="hover:text-paper" href={`tel:${siteConfig.phone.replace(/\s/g, "")}`}>
              {siteConfig.phone}
            </a>
            <br />
            <a className="hover:text-paper" href={`mailto:${siteConfig.email}`}>
              {siteConfig.email}
            </a>
          </address>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-xs uppercase tracking-[0.2em] text-ochre">{c.title}</p>
            <ul className="mt-5 space-y-3 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  {l.href === "/login" ? (
                    <LoginLink className="text-paper/80 transition-colors hover:text-paper">{l.label}</LoginLink>
                  ) : (
                    <Link href={l.href} className="text-paper/80 transition-colors hover:text-paper">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-paper/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-paper/60 md:flex-row md:justify-between md:px-8">
          <p>© <Year /> Ghumo Northeast. All rights reserved.</p>
          <p className="flex gap-5">
            <a href={siteConfig.social.instagram} rel="noopener" className="hover:text-paper">Instagram</a>
            <a href={siteConfig.social.facebook} rel="noopener" className="hover:text-paper">Facebook</a>
            <a href={siteConfig.social.youtube} rel="noopener" className="hover:text-paper">YouTube</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
