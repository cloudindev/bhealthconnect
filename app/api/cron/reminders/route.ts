import { NextResponse } from "next/server";
import { remindersJob } from "@/lib/cron/jobs";
import { isCronAuthorized } from "@/lib/cron/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Cron de Vercel (vercel.json). Protegido con CRON_SECRET. */
export async function GET(req: Request) {
  if (!isCronAuthorized(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const started = Date.now();
  try {
    const result = await remindersJob();
    console.log("[cron:reminders]", JSON.stringify(result), `${Date.now() - started} ms`);
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("[cron:reminders] falló", e instanceof Error ? e.message : "error");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
