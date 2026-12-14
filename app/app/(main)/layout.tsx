import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/app/sidebar";
import type { SwitcherDevice } from "@/components/app/device-switcher";
import { pickSource } from "@/lib/analytics/combine";
import { loadMetricRows } from "@/lib/analytics/data";
import { SOURCE_COOKIE } from "@/lib/analytics/source-cookie";
import { requireUser } from "@/lib/auth/guards";
import { listConnections } from "@/lib/connections";
import { deviceBySource } from "@/lib/devices";

export default async function AppMainLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser({ next: "/app" });
  if (!profile.onboardedAt) redirect("/app/onboarding");
  const [connections, jar, { sources, prefs }] = await Promise.all([listConnections(profile.id), cookies(), loadMetricRows(profile.id)]);
  const devices: SwitcherDevice[] = connections.map((c) => ({ source: c.dataSource, kind: deviceBySource(c.dataSource)?.kind ?? "watch", status: c.status, isPrimary: c.isPrimary }));
  const remembered = jar.get(SOURCE_COOKIE)?.value;
  // Mismo criterio que getDashboard: el recordado, si no el principal, si no el primero
  const selected = pickSource(sources, remembered ? decodeURIComponent(remembered) : null, prefs.primary);
  return (
    <div className="lg:flex">
      <Sidebar
        user={{ name: profile.fullName ?? profile.email.split("@")[0], email: profile.email, isAdmin: profile.role === "ADMIN" }}
        switchHref={profile.role === "ADMIN" ? "/admin" : undefined}
        switchLabel="Panel admin"
        devices={devices}
        selectedSource={selected}
      />
      <main id="main" className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-8 lg:pt-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
