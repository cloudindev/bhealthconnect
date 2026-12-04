"use client";

/** Último recurso si falla el layout raíz: HTML mínimo sin dependencias. */
export default function GlobalError() {
  return (
    <html lang="es">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#0a0c0f", color: "#e8ecef", fontFamily: "system-ui, sans-serif" }}>
        <div role="alert" style={{ textAlign: "center", maxWidth: 420, padding: 24 }}>
          <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Algo ha fallado</h1>
          <p style={{ color: "#9aa4ad", fontSize: 14 }}>Recarga la página para continuar.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 12, padding: "10px 20px", borderRadius: 999, border: 0, background: "#3DDBB8", color: "#06110e", fontWeight: 600, cursor: "pointer" }}>
            Recargar
          </button>
        </div>
      </body>
    </html>
  );
}
