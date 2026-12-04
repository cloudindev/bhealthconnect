import "server-only";
import { appUrl } from "@/lib/env";
import type { AuthorizedSource, AuthorizerResponse, BindingResponse, RookDocument } from "./schemas";
import { mockBodySummary, mockEvent, mockPhysicalSummary, mockSleepSummary, MOCK_PILLARS } from "./mock-data";
import type { PillarKey } from "./config";

/**
 * Implementación mock de ROOK (ROOK_MOCK=true): sin red, para desarrollo y tests.
 * El estado de autorizaciones vive en memoria del proceso (suficiente en `next dev`).
 */
type MockState = { authorized: Map<string, Set<string>>; timeZones: Map<string, string> };
const g = globalThis as unknown as { __rookMock?: MockState };
const state: MockState = (g.__rookMock ??= { authorized: new Map(), timeZones: new Map() });

const ALL_SOURCES = ["Oura", "Polar", "Fitbit", "Garmin", "Withings", "Google Health", "Whoop", "Dexcom", "Apple Health", "Health Connect"];
const clientUuid = () => process.env.ROOK_CLIENT_UUID || "00000000-0000-4000-8000-000000000000";

export function mockAuthorize(userId: string, source: string) {
  const set = state.authorized.get(userId) ?? new Set();
  set.add(source);
  state.authorized.set(userId, set);
}

export const mockRook = {
  async getAuthorizer(userId: string, source: string, redirectUrl: string): Promise<AuthorizerResponse> {
    if (state.authorized.get(userId)?.has(source)) return { data_source: source, authorized: true, authorization_url: null };
    const u = new URL(appUrl("/connect/mock-authorize"));
    u.searchParams.set("user_id", userId);
    u.searchParams.set("data_source", source);
    u.searchParams.set("redirect_url", redirectUrl);
    return { data_source: source, authorized: false, authorization_url: u.toString() };
  },
  async getAuthorizedSources(userId: string): Promise<AuthorizedSource[]> {
    const set = state.authorized.get(userId) ?? new Set<string>();
    return ALL_SOURCES.map((s) => ({ data_source: s, authorized: set.has(s), image: null }));
  },
  async setTimeZone(userId: string, timeZone: string): Promise<void> {
    state.timeZones.set(userId, timeZone);
  },
  async revokeSource(userId: string, source: string): Promise<void> {
    state.authorized.get(userId)?.delete(source);
  },
  async createAppBinding(userId: string): Promise<BindingResponse> {
    // QR de ejemplo: un SVG mínimo codificado como data URL (no es un QR real)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29"><rect width="29" height="29" fill="#fff"/><path d="M2 2h7v7H2zM20 2h7v7h-7zM2 20h7v7H2z" fill="none" stroke="#000" stroke-width="1.6"/><path d="M12 3h2v2h-2zM15 6h2v2h-2zM12 12h5v5h-5zM20 13h3v3h-3zM13 21h3v3h-3zM21 21h4v4h-4z"/></svg>`;
    return {
      qr_code: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
      universal_link: `https://rook.link/mock?user_id=${encodeURIComponent(userId)}`,
    };
  },
  async getSummary(pillar: PillarKey, userId: string, date: string): Promise<RookDocument | null> {
    const sources = [...(state.authorized.get(userId) ?? [])].filter((s) => (MOCK_PILLARS[s] ?? []).includes(pillar));
    if (!sources.length) return null;
    const o = { userId, clientUuid: clientUuid(), source: sources[0], date };
    const doc = pillar === "sleep" ? mockSleepSummary(o) : pillar === "physical" ? mockPhysicalSummary(o) : mockBodySummary(o);
    return doc as RookDocument;
  },
  async getEvents(pillar: PillarKey, type: string, userId: string, date: string): Promise<RookDocument | null> {
    const sources = [...(state.authorized.get(userId) ?? [])];
    if (!sources.length) return null;
    const o = { userId, clientUuid: clientUuid(), source: sources[0], date };
    if (pillar === "physical" && type === "heart_rate") return mockEvent("physical.heart_rate_event", o) as RookDocument;
    if (pillar === "physical" && type === "activity") return mockEvent("physical.activity_event", o) as RookDocument;
    if (pillar === "body" && type === "body_metrics") return mockEvent("body.body_metrics_event", o) as RookDocument;
    if (pillar === "body" && type === "blood_pressure") return mockEvent("body.blood_pressure_event", o) as RookDocument;
    return null;
  },
  async resendRejected(): Promise<{ message: string }> {
    return { message: "mock: nothing to resend" };
  },
  async getUsersStatus() {
    return { total_created_users: state.authorized.size, users: [...state.authorized.keys()].map((user_id) => ({ user_id, active: true })) };
  },
};
