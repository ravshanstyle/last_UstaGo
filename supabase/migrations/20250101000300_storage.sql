-- =============================================================================
-- UstaGO — Storage buketlari va yuklash limitlari (TZ 17: file upload limitlari)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars',      'avatars',      true, 2 * 1024 * 1024, array['image/jpeg','image/png','image/webp']),
  ('order-photos', 'order-photos', true, 5 * 1024 * 1024, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ommaviy o'qish
create policy "public_read_avatars" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "public_read_order_photos" on storage.objects
  for select using (bucket_id = 'order-photos');

-- Foydalanuvchi faqat o'z papkasiga yozadi: <uid>/fayl.jpg
create policy "own_folder_write_avatars" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_update_avatars" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_delete_avatars" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_write_order_photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'order-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_delete_order_photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'order-photos' and (storage.foldername(name))[1] = auth.uid()::text);
