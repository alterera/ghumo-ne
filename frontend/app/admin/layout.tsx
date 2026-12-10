import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminMobileNav, AdminSidebar } from "@/components/admin/AdminNav";
import { AdminUserMenu } from "@/components/admin/AdminUserMenu";
import { TooltipProvider } from "@/components/shadcn/tooltip";
import { requireStaff } from "@/lib/admin";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

async function CurrentUser() {
  const session = await requireStaff();
  return <AdminUserMenu phone={session.phone} role={session.role} />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background md:grid md:grid-cols-[240px_1fr]">
        <AdminSidebar />
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur md:px-8">
            <AdminMobileNav />
            <span className="font-serif text-lg md:hidden">Ghumo Admin</span>
            <div className="ml-auto">
              <Suspense fallback={<div className="h-9 w-9 rounded-full bg-muted" />}>
                <CurrentUser />
              </Suspense>
            </div>
          </header>
          <main id="main" className="p-4 md:p-8">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  );
}
