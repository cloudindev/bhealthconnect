import { handleRookWebhook } from "@/lib/webhooks/handle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Webhook de ROOK → POST ${APP_URL}/api/webhooks/rook/notifications */
export async function POST(req: Request) {
  return handleRookWebhook(req, "notification");
}
