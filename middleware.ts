import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Todo salvo estáticos, imágenes, webhooks y crons (no usan sesión)
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|opengraph-image|robots.txt|sitemap.xml|api/webhooks|api/cron|api/v1|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
