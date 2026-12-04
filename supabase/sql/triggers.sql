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
