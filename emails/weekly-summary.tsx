import { Column, Row, Text } from "@react-email/components";
import { Box, colors, CTA, EmailLayout, H1, P } from "./components/layout";

export type WeeklyKpi = { label: string; value: string; delta?: string | null; good?: boolean | null };

export default function WeeklySummaryEmail({
  name,
  range = "24 – 30 nov",
  kpis = [
    { label: "Sueño medio", value: "7 h 12 min", delta: "+18 min", good: true },
    { label: "FC en reposo", value: "56 lpm", delta: "−2 lpm", good: true },
    { label: "HRV", value: "48 ms", delta: "+3 ms", good: true },
    { label: "Pasos al día", value: "8.430", delta: "−540", good: false },
  ],
  url = "https://biow.es/app",
  prefsUrl = "https://biow.es/app/ajustes",
}: {
  name?: string;
  range?: string;
  kpis?: WeeklyKpi[];
  url?: string;
  prefsUrl?: string;
}) {
  return (
    <EmailLayout preview={`Tu semana con biow (${range})`}>
      <H1>Tu semana, {range}</H1>
      <P>{name ? `Hola ${name}, ` : "Hola, "}este es el resumen de tus wearables comparado con la semana anterior.</P>
      <Box>
        {kpis.map((k) => (
          <Row key={k.label} style={{ marginBottom: 10 }}>
            <Column>
              <Text style={{ color: colors.muted, fontSize: 13, margin: 0 }}>{k.label}</Text>
            </Column>
            <Column align="right">
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: 600, margin: 0 }}>
                {k.value}
                {k.delta && (
                  <span style={{ color: k.good === null || k.good === undefined ? colors.muted : k.good ? colors.brand : "#F59E0B", fontSize: 12, fontWeight: 400, marginLeft: 8 }}>
                    {k.delta}
                  </span>
                )}
              </Text>
            </Column>
          </Row>
        ))}
      </Box>
      <CTA href={url}>Ver mi evolución</CTA>
      <P muted>Información de bienestar, no sustituye consejo médico. Puedes dejar de recibir este resumen en Ajustes ({prefsUrl}).</P>
    </EmailLayout>
  );
}
