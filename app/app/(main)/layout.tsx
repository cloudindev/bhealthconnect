import { redirect } from "next/navigation";
import { Sidebar } from "@/components/app/sidebar";
import { requireUser } from "@/lib/auth/guards";

export default async function AppMainLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser({ next: "/app" });
  if (!profile.onboardedAt) redirect("/app/onboarding");
  return (
    <div className="lg:flex">
      <Sidebar
        user={{ name: profile.fullName ?? profile.email.split("@")[0], email: profile.email, isAdmin: profile.role === "ADMIN" }}
        switchHref={profile.role === "ADMIN" ? "/admin" : undefined}
        switchLabel="Panel admin"
      />
      <main id="main" className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-8 lg:pt-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
