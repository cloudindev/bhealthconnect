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
