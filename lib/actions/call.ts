export type ActionOutcome = { ok: boolean; error?: string; message?: string };

const STALE = "No se ha podido completar. Recarga la página e inténtalo de nuevo.";

/**
 * Llama a una Server Action desde el cliente sin dejar que un fallo de red o una acción
 * de un despliegue anterior ("Failed to find Server Action") tumbe la página.
 * Las redirecciones de Next (NEXT_REDIRECT) se dejan pasar.
 */
export async function callAction<T extends ActionOutcome>(fn: () => Promise<T>): Promise<T | ActionOutcome> {
  try {
    return await fn();
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK"))) throw e;
    return { ok: false, error: STALE };
  }
}
