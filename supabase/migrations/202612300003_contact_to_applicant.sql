-- Lets an admin turn a contact form message into an application.
-- These applicants have no account, so user_id is empty and contact_message_id is set.
-- unique: one message can be transferred only once.
alter table public.applications
  alter column user_id drop not null,
  add column if not exists contact_message_id uuid unique references public.contact_messages(id),
  add column if not exists contact_cv_name text;

alter table public.applications drop constraint if exists applications_has_applicant;
alter table public.applications
  add constraint applications_has_applicant check (user_id is not null or contact_message_id is not null);

notify pgrst, 'reload schema';
