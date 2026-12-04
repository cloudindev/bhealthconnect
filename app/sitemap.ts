import type { MetadataRoute } from "next";

const PATHS = ["", "/dispositivos", "/privacidad-y-seguridad", "/soporte", "/legal/privacidad", "/legal/terminos", "/legal/cookies", "/registro", "/entrar"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const now = new Date();
  return PATHS.map((p) => ({
    url: `${base}${p}`,
    lastModified: now,
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : 0.6,
  }));
}
