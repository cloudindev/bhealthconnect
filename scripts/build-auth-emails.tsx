/**
 * Renderiza las plantillas de Supabase Auth a supabase/templates/*.html.
 * Uso: pnpm email:supabase  (no necesita variables de entorno)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { render } from "@react-email/render";
import { AUTH_TEMPLATES } from "../emails/auth/templates";

void (async () => {
  const dir = join(process.cwd(), "supabase", "templates");
  mkdirSync(dir, { recursive: true });
  const subjects: Record<string, string> = {};
  for (const [name, { subject, Component }] of Object.entries(AUTH_TEMPLATES)) {
    const html = await render(createElement(Component));
    // Supabase sustituye {{ .X }}; React escapa las comillas pero no las llaves
    if (!html.includes("{{ .TokenHash }}")) throw new Error(`${name}: falta {{ .TokenHash }}`);
    writeFileSync(join(dir, `${name}.html`), html);
    subjects[name] = subject;
  }
  writeFileSync(join(dir, "subjects.json"), `${JSON.stringify(subjects, null, 2)}\n`);
  console.log(`Plantillas generadas en supabase/templates (${Object.keys(subjects).length})`);
})();
