import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/guards";

export default async function AdminHome() {
  await requireAdmin();
  return <PageHeader title="Resumen" description="Panel de administración de biow Health Connect." />;
}
