import { LoginDialogProvider } from "@/components/auth/LoginDialog";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SessionProvider } from "@/components/layout/SessionProvider";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { LazyUpdatesPopup } from "@/components/marketing/LazyUpdatesPopup";
import { getSession } from "@/lib/auth";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the page shell renders immediately and the header fills in the
  // signed-in state when it resolves (only phone and role reach the browser).
  const user = getSession().then((s) => (s ? { phone: s.phone, role: s.role } : null));
  return (
    <SessionProvider value={user}>
      <LoginDialogProvider>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <WhatsAppFab />
      <LazyUpdatesPopup />
      </LoginDialogProvider>
    </SessionProvider>
  );
}
