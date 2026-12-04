import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createInvite, inviteInput } from "@/lib/invites";
import { rateLimit } from "@/lib/ratelimit";

/**
 * Alta asistida desde la web/CRM de biow.
 * POST /api/v1/invites  Authorization: Bearer <INVITES_API_KEY>
 * Body: { email, name? }  o  { invites: [{ email, name? }, …] } (máx. 500)
 */
export const runtime = "nodejs";

function authorized(req: NextRequest): boolean {
  const key = process.env.INVITES_API_KEY;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!key || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

const body = z.union([inviteInput, z.object({ invites: z.array(inviteInput).min(1).max(500) })]);

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rl = await rateLimit("api-invites", "global", 30, "1 m");
  if (!rl.success) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });

  const list = "invites" in parsed.data ? parsed.data.invites : [parsed.data];
  const results = [];
  for (const item of list) {
    try {
      const { invite, reused } = await createInvite(item, null);
      results.push({ email: invite.email, id: invite.id, status: invite.status, expiresAt: invite.expiresAt, resent: reused });
    } catch {
      results.push({ email: item.email, error: "failed" });
    }
  }
  return NextResponse.json({ results }, { status: 201 });
}
