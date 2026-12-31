-- Contact form: phone number replaces email, and an optional CV can be attached.
-- Existing messages keep their email address.
alter table public.contact_messages
  alter column email drop not null,
  add column if not exists phone text not null default '',
  add column if not exists cv_original_name text,
  add column if not exists cv_storage_path text,
  add column if not exists cv_mime_type text;

notify pgrst, 'reload schema';
