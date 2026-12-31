-- Details the candidate enters in the Apply form. Older applications keep nulls
-- and continue to show the candidate's profile.
alter table public.applications
  alter column resume_id drop not null,
  add column if not exists applicant_name text,
  add column if not exists applicant_email text,
  add column if not exists applicant_phone text,
  add column if not exists applicant_city text,
  add column if not exists applicant_skills text,
  add column if not exists requirements_answer text not null default '';

notify pgrst, 'reload schema';
