import { createClient } from "@supabase/supabase-js";

export const HAS_DB = Boolean(process.env.DATABASE_URL && process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
export const DOMAIN = "it.biow.test";

const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

/** Usuario real de Supabase Auth (el perfil lo crea el trigger). */
export async function createUser(tag: string) {
  const email = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@${DOMAIN}`;
  const { data, error } = await admin().auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  return { id: data.user.id, email };
}

export async function deleteUser(id: string) {
  await admin().auth.admin.deleteUser(id);
}
