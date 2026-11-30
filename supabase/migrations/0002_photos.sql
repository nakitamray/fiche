-- a photo per bake. the column holds a storage path ("<user id>/<file>"),
-- the file lives in the private "bakes" bucket and is read through
-- short-lived signed urls.

alter table commits add column photo text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bakes', 'bakes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- everyone gets a folder named after their user id, and only that folder
create policy "own bake photos: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'bakes' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "own bake photos: add" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bakes' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "own bake photos: replace" on storage.objects
  for update to authenticated
  using (bucket_id = 'bakes' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "own bake photos: remove" on storage.objects
  for delete to authenticated
  using (bucket_id = 'bakes' and (storage.foldername(name))[1] = (select auth.uid())::text);
