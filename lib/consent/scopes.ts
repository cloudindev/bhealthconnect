/** Ámbitos de consentimiento (RGPD art. 9). Casillas separadas y no premarcadas. */
export const CONSENT_SCOPES = {
  wearable_data: {
    label: "Recogida y tratamiento de mis datos de wearables por biow",
    description:
      "Necesario para conectar dispositivos: biow recibe, guarda y te muestra tus datos de sueño, actividad, corazón y cuerpo. Puedes retirarlo cuando quieras.",
    required: true,
  },
  research_anonymized: {
    label: "Uso anonimizado y agregado para mejorar el producto",
    description: "Opcional. Tus datos se usan de forma anonimizada y agregada (nunca individual) para mejorar biow.",
    required: false,
  },
  marketing: {
    label: "Comunicaciones y resumen semanal",
    description: "Opcional. Te enviamos un resumen semanal de tu evolución y novedades de biow.",
    required: false,
  },
} as const;

export type ConsentScope = keyof typeof CONSENT_SCOPES;
export const SCOPE_KEYS = Object.keys(CONSENT_SCOPES) as ConsentScope[];

export function isScope(v: unknown): v is ConsentScope {
  return typeof v === "string" && (SCOPE_KEYS as string[]).includes(v);
}

type ConsentLike = { scopes: string[]; acceptedAt: Date; withdrawnAt: Date | null };

/** Consentimiento vigente: el más reciente no retirado. */
export function currentConsent<T extends ConsentLike>(consents: T[]): T | null {
  return (
    consents
      .filter((c) => !c.withdrawnAt)
      .sort((a, b) => b.acceptedAt.getTime() - a.acceptedAt.getTime())[0] ?? null
  );
}

export function hasScope(consents: ConsentLike[], scope: ConsentScope): boolean {
  return currentConsent(consents)?.scopes.includes(scope) ?? false;
}
