import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginFlow } from "@/components/auth/LoginFlow";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Ghumo Northeast with a WhatsApp one-time code.",
  robots: { index: false, follow: false },
};

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  // only allow same-site relative redirects; the server picks a role-based home otherwise
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : null;
  return <LoginFlow next={next} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="w-full max-w-md">
      <h1 className="font-serif text-4xl md:text-5xl">Welcome back.</h1>
      <p className="mb-8 mt-3 text-stone">Log in with a one-time code on WhatsApp. No password needed.</p>
      <Suspense fallback={<div className="h-40" aria-busy />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
