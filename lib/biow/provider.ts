/**
 * Interfaz preparada para cuando el biow exponga datos o API. SIN implementación:
 * de momento solo existe la vinculación del dispositivo (no se importan sesiones
 * ni se cruza ningún dato). Ver también `ExternalSeries` en lib/analytics.
 */
export interface BiowSession {
  deviceSerial: string;
  startedAt: Date;
  durationMin: number;
  program?: string;
}

export interface BiowDataProvider {
  /** Sesiones de uso del dispositivo en un rango de fechas. */
  listSessions(serialNumber: string, from: Date, to: Date): Promise<BiowSession[]>;
}
