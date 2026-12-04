-- Generado desde supabase/sql/*.sql (pnpm db:sql-sync)
-- =====================================================================
-- biow Health Connect — triggers de Supabase
-- Fuente de verdad: este fichero. Se copia a una migración de Prisma.
-- =====================================================================

-- Defaults a nivel de BD (los inserts del trigger no pasan por Prisma)
alter table public.profiles alter column "rookUserId" set default gen_random_uuid()::text;

-- 1:1 con auth.users: borrar el usuario de auth borra su perfil (y en cascada sus datos)
alter table public.profiles
  drop constraint if exists profiles_id_fkey,
  add constraint profiles_id_fkey foreign key (id) references auth.users(id) on delete cascade;

-- Crear Profile al registrarse (registro, magic link, invitación u OAuth).
-- El rol ADMIN se asigna en la app (ADMIN_EMAILS vive en Vercel, no en la BD) y la
-- zona horaria se envía a ROOK en segundo plano desde la app (ver docs/decisions.md).
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, "fullName", locale, "timeZone")
  values (
    new.id,
    lower(new.email),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'locale', ''), 'es'),
    coalesce(nullif(new.raw_user_meta_data ->> 'time_zone', ''), 'Europe/Madrid')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Mantener el email sincronizado si cambia en auth
create or replace function public.handle_auth_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = lower(new.email), "updatedAt" = now() where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_auth_user_email_change();

-- Un usuario autenticado (PostgREST) nunca puede cambiar columnas sensibles de su perfil
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon') then
    new.role := old.role;
    new."rookUserId" := old."rookUserId";
    new.email := old.email;
    new."disabledAt" := old."disabledAt";
    new."deletedAt" := old."deletedAt";
    new."reminderCount" := old."reminderCount";
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();
-- =====================================================================
-- biow Health Connect — Row Level Security (segunda barrera)
-- El servidor usa Prisma (rol owner, sin RLS) con comprobación explícita de
-- permisos; estas políticas protegen cualquier acceso vía PostgREST con la
-- publishable key. Los admins operan solo desde el servidor.
-- =====================================================================

alter table public.profiles      enable row level security;
alter table public.invites       enable row level security;
alter table public.consents      enable row level security;
alter table public.connections   enable row level security;
alter table public.biow_devices  enable row level security;
alter table public.raw_payloads  enable row level security;
alter table public.daily_metrics enable row level security;
alter table public.health_events enable row level security;
alter table public.incidents     enable row level security;
alter table public.audit_logs    enable row level security;
alter table public._prisma_migrations enable row level security;

-- profiles: solo el propio perfil (columnas sensibles protegidas por trigger)
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- consents: ver, aceptar y retirar los propios
drop policy if exists consents_select_own on public.consents;
create policy consents_select_own on public.consents
  for select to authenticated using ("profileId" = (select auth.uid()));
drop policy if exists consents_insert_own on public.consents;
create policy consents_insert_own on public.consents
  for insert to authenticated with check ("profileId" = (select auth.uid()));
drop policy if exists consents_update_own on public.consents;
create policy consents_update_own on public.consents
  for update to authenticated using ("profileId" = (select auth.uid())) with check ("profileId" = (select auth.uid()));

-- connections
drop policy if exists connections_select_own on public.connections;
create policy connections_select_own on public.connections
  for select to authenticated using ("profileId" = (select auth.uid()));
drop policy if exists connections_insert_own on public.connections;
create policy connections_insert_own on public.connections
  for insert to authenticated with check ("profileId" = (select auth.uid()));
drop policy if exists connections_update_own on public.connections;
create policy connections_update_own on public.connections
  for update to authenticated using ("profileId" = (select auth.uid())) with check ("profileId" = (select auth.uid()));

-- biow_devices
drop policy if exists biow_devices_select_own on public.biow_devices;
create policy biow_devices_select_own on public.biow_devices
  for select to authenticated using ("profileId" = (select auth.uid()));
drop policy if exists biow_devices_insert_own on public.biow_devices;
create policy biow_devices_insert_own on public.biow_devices
  for insert to authenticated with check ("profileId" = (select auth.uid()));
drop policy if exists biow_devices_update_own on public.biow_devices;
create policy biow_devices_update_own on public.biow_devices
  for update to authenticated using ("profileId" = (select auth.uid())) with check ("profileId" = (select auth.uid()));

-- Datos de salud: solo lectura de los propios (la escritura es exclusiva del servidor)
drop policy if exists raw_payloads_select_own on public.raw_payloads;
create policy raw_payloads_select_own on public.raw_payloads
  for select to authenticated using ("profileId" = (select auth.uid()));
drop policy if exists daily_metrics_select_own on public.daily_metrics;
create policy daily_metrics_select_own on public.daily_metrics
  for select to authenticated using ("profileId" = (select auth.uid()));
drop policy if exists health_events_select_own on public.health_events;
create policy health_events_select_own on public.health_events
  for select to authenticated using ("profileId" = (select auth.uid()));

-- invites, incidents, audit_logs, _prisma_migrations: sin políticas → denegado a anon/authenticated
-- =====================================================================
-- biow Health Connect — Supabase Storage
-- biow-proofs: privado; cada usuario solo accede a <uid>/...
-- avatars: lectura pública, escritura solo en la carpeta propia
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('biow-proofs', 'biow-proofs', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "biow_proofs_select_own" on storage.objects;
create policy "biow_proofs_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'biow-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "biow_proofs_insert_own" on storage.objects;
create policy "biow_proofs_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'biow-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "biow_proofs_update_own" on storage.objects;
create policy "biow_proofs_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'biow-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "biow_proofs_delete_own" on storage.objects;
create policy "biow_proofs_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'biow-proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
