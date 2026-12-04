import type { Metadata } from "next";
import { AppProviders } from "@/components/app-providers";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: { default: "Mi panel", template: "%s · biow" }, robots: { index: false } };

export default async function AppRootLayout({ children }: { children: React.ReactNode }) {
  await requireUser({ next: "/app" });
  return <AppProviders>{children}</AppProviders>;
}
