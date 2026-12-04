/** FC intradía desde el raw de un resumen físico (hr_granular_data_array). Puro. */
export function extractHrGranular(doc: unknown): Array<{ t: string; bpm: number }> {
  const queue: unknown[] = [doc];
  while (queue.length) {
    const cur = queue.shift();
    if (Array.isArray(cur)) queue.push(...cur);
    else if (cur && typeof cur === "object") {
      for (const [k, v] of Object.entries(cur)) {
        if (k === "hr_granular_data_array" && Array.isArray(v)) {
          return v
            .flatMap((p) => {
              if (!p || typeof p !== "object") return [];
              const r = p as Record<string, unknown>;
              const bpm = typeof r.hr_bpm_int === "number" ? r.hr_bpm_int : typeof r.hr_bpm === "number" ? r.hr_bpm : null;
              const m = typeof r.datetime_string === "string" ? r.datetime_string.match(/[T ](\d{2}):(\d{2})/) : null;
              return bpm !== null && bpm > 20 && bpm < 250 && m ? [{ t: `${m[1]}:${m[2]}`, bpm }] : [];
            })
            .sort((a, b) => a.t.localeCompare(b.t));
        }
        if (typeof v === "object" && v !== null && k !== "non_structured_data_array") queue.push(v);
      }
    }
  }
  return [];
}

/** Hora local "registrada" de un datetime de ROOK como horas decimales (sin convertir de zona). */
export function clockHours(s: unknown): number | null {
  if (typeof s !== "string") return null;
  const m = s.match(/[T ](\d{2}):(\d{2})/);
  return m ? Number(m[1]) + Number(m[2]) / 60 : null;
}
