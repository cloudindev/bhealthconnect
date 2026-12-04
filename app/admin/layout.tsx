import type { Metadata } from "next";
import { AppProviders } from "@/components/app-providers";
import { ADMIN_NAV } from "@/components/admin/nav";
import { Sidebar } from "@/components/app/sidebar";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin biow" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <AppProviders>
      <div className="lg:flex">
        <Sidebar
          user={{ name: admin.fullName ?? admin.email, email: admin.email, isAdmin: true }}
          items={ADMIN_NAV}
          root="/admin"
          switchHref="/app"
          switchLabel="Mi panel"
          badge="admin"
        />
        <main id="main" className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-8 lg:pt-8">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>
    </AppProviders>
  );
}
