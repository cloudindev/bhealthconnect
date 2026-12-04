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
