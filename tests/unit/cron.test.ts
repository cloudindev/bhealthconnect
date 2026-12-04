import { describe, expect, it } from "vitest";
import { isCronAuthorized, localDate, forEachLimited } from "@/lib/cron/auth";
import { inviteResendDue, reminderDue } from "@/lib/cron/reminders-rules";

const day = 86_400_000;
const now = new Date("2026-12-04T09:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * day);

describe("cron auth", () => {
  it("requires the exact bearer secret", () => {
    expect(isCronAuthorized("Bearer s3cret", "s3cret")).toBe(true);
    expect(isCronAuthorized("Bearer nope", "s3cret")).toBe(false);
    expect(isCronAuthorized(null, "s3cret")).toBe(false);
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
  });
  it("computes local dates per time zone", () => {
    const t = new Date("2026-12-03T23:30:00Z");
    expect(localDate("Europe/Madrid", 0, t)).toBe("2026-12-04");
    expect(localDate("America/New_York", 0, t)).toBe("2026-12-03");
    expect(localDate("Europe/Madrid", -1, t)).toBe("2026-12-03");
    expect(localDate("Not/AZone", 0, t)).toBe("2026-12-03");
  });
  it("runs with limited concurrency and stops at the deadline", async () => {
    let active = 0;
    let peak = 0;
    const r = await forEachLimited([1, 2, 3, 4, 5], 2, Date.now() + 10_000, async () => {
      peak = Math.max(peak, ++active);
      await new Promise((res) => setTimeout(res, 5));
      active--;
    });
    expect(r).toEqual({ done: 5, timedOut: false });
    expect(peak).toBe(2);
    expect((await forEachLimited([1, 2], 1, Date.now() - 1, async () => {})).timedOut).toBe(true);
  });
});

describe("reminders", () => {
  it("sends at days 3, 7 and 14, max 3", () => {
    expect(reminderDue({ createdAt: ago(2), reminderCount: 0, lastReminderAt: null }, now)).toBe(false);
    expect(reminderDue({ createdAt: ago(3), reminderCount: 0, lastReminderAt: null }, now)).toBe(true);
    expect(reminderDue({ createdAt: ago(6), reminderCount: 1, lastReminderAt: ago(3) }, now)).toBe(false);
    expect(reminderDue({ createdAt: ago(7), reminderCount: 1, lastReminderAt: ago(4) }, now)).toBe(true);
    expect(reminderDue({ createdAt: ago(30), reminderCount: 2, lastReminderAt: ago(1) }, now)).toBe(false);
    expect(reminderDue({ createdAt: ago(30), reminderCount: 3, lastReminderAt: ago(10) }, now)).toBe(false);
  });
  it("resends pending invites at day 3 and 7", () => {
    expect(inviteResendDue({ sentCount: 1, lastSentAt: ago(2) }, now)).toBe(false);
    expect(inviteResendDue({ sentCount: 1, lastSentAt: ago(3) }, now)).toBe(true);
    expect(inviteResendDue({ sentCount: 2, lastSentAt: ago(3) }, now)).toBe(false);
    expect(inviteResendDue({ sentCount: 2, lastSentAt: ago(4) }, now)).toBe(true);
    expect(inviteResendDue({ sentCount: 3, lastSentAt: ago(30) }, now)).toBe(false);
  });
});
