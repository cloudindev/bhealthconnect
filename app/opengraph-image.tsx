import { ImageResponse } from "next/og";
import { MARK_RINGS, MARK_STROKE, arcPath } from "@/components/brand/mark";

export const alt = "biow Health Connect — Tus datos de salud, en un solo lugar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** OG generado con los mismos vectores (anillos + ECG) que el hero. */
export default function OgImage() {
  const rings = [90, 140, 190, 240];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#07090B", color: "#E8EAED", fontFamily: "sans-serif", position: "relative" }}>
        <svg width="700" height="630" viewBox="0 0 700 630" style={{ position: "absolute", right: -80, top: 0 }}>
          <defs>
            <radialGradient id="g" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3DDBB8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#07090B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="350" cy="315" r="300" fill="url(#g)" />
          {rings.map((r, i) => (
            <circle key={r} cx="350" cy="315" r={r} fill="none" stroke={i % 2 ? "#6EA8FF" : "#3DDBB8"} strokeOpacity={0.35 - i * 0.06} />
          ))}
          <circle cx="350" cy="315" r="60" fill="#0E1114" stroke="#1F252B" />
          <path d="M60 315 H280 l8 -8 l8 8 H320 l6 14 l12 -84 l14 116 l10 -46 H420 q10 -18 20 0 H640" fill="none" stroke="#3DDBB8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, width: 720 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 32, fontWeight: 600 }}>
            <svg width="34" height="34" viewBox="0 0 24 24">
              {MARK_RINGS.map((ring) => (
                <g key={ring.r} fill="none" strokeWidth={MARK_STROKE} strokeLinecap="round">
                  <circle cx="12" cy="12" r={ring.r} stroke={ring.color} strokeOpacity="0.16" />
                  <path d={arcPath(12, 12, ring.r, ring.frac)} stroke={ring.color} />
                </g>
              ))}
            </svg> biow
            <span style={{ fontSize: 20, color: "#8B949E", fontWeight: 400 }}>Health Connect</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>Tus datos de salud, en un solo lugar.</div>
            <div style={{ fontSize: 26, color: "#8B949E", marginTop: 24 }}>Garmin · Oura · Fitbit · Polar · Withings · Apple · Google</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
