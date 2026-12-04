import type { Metadata } from "next";
import { ChartCard } from "@/components/dashboard/blocks";
import { NotificationSettings, ProfileSettings, SourceSettings } from "@/components/settings/settings-forms";
import { requireUser } from "@/lib/auth/guards";
import { loadMetricRows } from "@/lib/analytics/data";
import { PREF_METRICS } from "@/lib/analytics/prefs";
import { profileHasScope } from "@/lib/consent";
import { wantsEmail } from "@/lib/notify/prefs";
import { timeZones } from "@/lib/timezones";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const profile = await requireUser();
  const [{ sources, prefs }, marketing] = await Promise.all([loadMetricRows(profile.id), profileHasScope(profile.id, "marketing")]);
  return (
    <div className="space-y-6">
      <h1 className="pb-2 pt-2 text-3xl font-semibold">Ajustes</h1>
      <ChartCard title="Perfil">
        <ProfileSettings zones={timeZones()} defaults={{ fullName: profile.fullName ?? "", timeZone: profile.timeZone, locale: profile.locale, bodyFigure: profile.bodyFigure ?? "" }} />
      </ChartCard>
      <ChartCard title="Fuente preferida por métrica">
        <SourceSettings metrics={PREF_METRICS.map(({ key, label }) => ({ key, label }))} sources={sources} current={(prefs.perMetric ?? {}) as Record<string, string>} primary={prefs.primary ?? null} />
      </ChartCard>
      <ChartCard title="Notificaciones por email">
        <NotificationSettings
          marketing={marketing}
          prefs={{
            weeklySummary: marketing && wantsEmail(profile.notificationPrefs, "weeklySummary"),
            reconnect: wantsEmail(profile.notificationPrefs, "reconnect"),
            reminders: wantsEmail(profile.notificationPrefs, "reminders"),
          }}
        />
      </ChartCard>
    </div>
  );
}
