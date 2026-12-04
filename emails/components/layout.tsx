import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export const colors = {
  bg: "#07090B",
  surface: "#0E1114",
  surface2: "#14181C",
  border: "#1F252B",
  text: "#E8EAED",
  muted: "#8B949E",
  brand: "#3DDBB8",
  brandInk: "#04140F",
};

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://biow.es";

/** Layout oscuro común a todos los emails, a juego con la web. */
export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="es">
      <Head>
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.bg, margin: 0, padding: "32px 0", fontFamily: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif" }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "0 16px" }}>
          <Section style={{ padding: "8px 4px 24px" }}>
            <Text style={{ margin: 0, color: colors.text, fontSize: 20, fontWeight: 600, letterSpacing: "-0.5px" }}>
              <span style={{ color: colors.brand }}>●</span> biow
              <span style={{ color: colors.muted, fontSize: 12, fontWeight: 400 }}> Health Connect</span>
            </Text>
          </Section>
          <Section style={{ backgroundColor: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 20, padding: "32px 28px" }}>
            {children}
          </Section>
          <Hr style={{ borderColor: colors.border, margin: "28px 0 16px" }} />
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: "18px", margin: 0 }}>
            Información de bienestar, no sustituye consejo médico. ·{" "}
            <Link href={`${appUrl}/legal/privacidad`} style={{ color: colors.muted, textDecoration: "underline" }}>
              Privacidad
            </Link>{" "}
            ·{" "}
            <Link href={`${appUrl}/soporte`} style={{ color: colors.muted, textDecoration: "underline" }}>
              Soporte
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={{ color: colors.text, fontSize: 26, lineHeight: "32px", fontWeight: 600, letterSpacing: "-0.6px", margin: "0 0 12px" }}>{children}</Text>;
}

export function P({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={{ color: muted ? colors.muted : colors.text, fontSize: 15, lineHeight: "24px", margin: "0 0 16px" }}>{children}</Text>;
}

export function CTA({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={{ margin: "24px 0" }}>
      <Link
        href={href}
        style={{ backgroundColor: colors.brand, color: colors.brandInk, borderRadius: 999, padding: "13px 24px", fontSize: 15, fontWeight: 600, textDecoration: "none", display: "inline-block" }}
      >
        {children}
      </Link>
    </Section>
  );
}

export function Box({ children }: { children: ReactNode }) {
  return <Section style={{ backgroundColor: colors.surface2, border: `1px solid ${colors.border}`, borderRadius: 14, padding: "16px 18px", margin: "16px 0" }}>{children}</Section>;
}
