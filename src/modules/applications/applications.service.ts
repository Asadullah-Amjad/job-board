import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AppError } from "@/lib/errors";
import type { Application, ApplicationStatus, Resume, SafeUser } from "@/types/db.types";
import type { Job } from "@/types/job.types";
import { deleteResume, listResumes, MAX_RESUMES, saveResume } from "@/modules/resumes/resumes.service";
import type { PaginatedItems } from "@/lib/utils/pagination";

export interface ApplicationView extends Application {
  job: Job | null;
  candidate: SafeUser | null;
  resume: Resume | null;
}

async function hydrate(row: Record<string, any>): Promise<ApplicationView> {
  return {
    id: row.id,
    jobId: row.job_id,
    userId: row.user_id,
    resumeId: row.resume_id,
    contactMessageId: row.contact_message_id ?? undefined,
    contactCvName: row.contact_cv_name ?? undefined,
    note: row.note,
    requirementsAnswer: row.requirements_answer ?? "",
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    job: row.jobs ? {
      id: row.jobs.id,
      slug: row.jobs.slug,
      title: row.jobs.title,
      company: row.jobs.company,
      location: row.jobs.location,
      type: row.jobs.type,
      salaryMin: row.jobs.salary_min,
      salaryMax: row.jobs.salary_max,
      categorySlug: row.jobs.category_slug,
      description: row.jobs.description,
      requirements: row.jobs.requirements,
      status: row.jobs.status,
      createdAt: row.jobs.created_at,
    } : null,
    candidate: row.profiles ? {
      id: row.profiles.id,
      // Apply form ki details pehle, jo khali ho wo profile se.
      name: row.applicant_name || row.profiles.name,
      email: row.applicant_email || row.profiles.email,
      phone: row.applicant_phone || row.profiles.phone || undefined,
      city: row.applicant_city || row.profiles.city || undefined,
      skills: row.applicant_skills || row.profiles.skills || undefined,
      bio: row.profiles.bio || undefined,
      role: row.profiles.role,
      createdAt: row.profiles.created_at,
    } : row.contact_message_id ? {
      id: row.contact_message_id,
      name: row.applicant_name ?? "",
      email: row.applicant_email ?? "",
      phone: row.applicant_phone ?? undefined,
      role: "user",
      createdAt: row.created_at,
    } : null,
    resume: row.resumes ? {
      id: row.resumes.id,
      userId: row.resumes.user_id,
      originalName: row.resumes.original_name,
      storedName: row.resumes.stored_name,
      size: row.resumes.size_bytes,
      mime: row.resumes.mime_type,
      createdAt: row.resumes.created_at,
    } : null,
  };
}

const viewSelect = "*,jobs(*),profiles(id,name,email,phone,city,skills,bio,role,created_at),resumes(*)";

export interface ApplicationFilters {
  userId?: string;
  status?: string;
  category?: string;
  q?: string;
}

async function matchingApplicationIds(query: string) {
  const supabase = createSupabaseAdminClient();
  const [jobs, profiles] = await Promise.all([
    supabase.from("jobs").select("id").or(`title.ilike.%${query}%,company.ilike.%${query}%`),
    supabase.from("profiles").select("id").or(`name.ilike.%${query}%,email.ilike.%${query}%`),
  ]);
  if (jobs.error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: jobs.error });
  if (profiles.error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: profiles.error });
  return { jobIds: (jobs.data ?? []).map((row) => row.id), userIds: (profiles.data ?? []).map((row) => row.id) };
}

async function matchingApplicationFilters(filter: ApplicationFilters) {
  const supabase = createSupabaseAdminClient();
  const [jobs, profiles] = await Promise.all([
    filter.category
      ? supabase.from("jobs").select("id").eq("category_slug", filter.category)
      : Promise.resolve({ data: [], error: null }),
    filter.q ? matchingApplicationIds(filter.q) : Promise.resolve({ jobIds: [], userIds: [] }),
  ]);
  if (jobs.error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: jobs.error });
  return {
    categoryJobIds: (jobs.data ?? []).map((row: { id: string }) => row.id),
    searchJobIds: profiles.jobIds,
    searchUserIds: profiles.userIds,
  };
}

function applyApplicationFilters(
  query: any,
  filter: ApplicationFilters,
  matches: { categoryJobIds: string[]; searchJobIds: string[]; searchUserIds: string[] },
) {
  if (filter.userId) query = query.eq("user_id", filter.userId);
  if (filter.status) query = query.eq("status", filter.status);
  if (filter.category) {
    if (!matches.categoryJobIds.length) return query.eq("id", "00000000-0000-0000-0000-000000000000");
    query = query.in("job_id", matches.categoryJobIds);
  }
  if (filter.q) {
    // Contact form wale applicants ka profile nahi hota, isliye form ka naam aur phone bhi dekhte hain.
    const filters = [`applicant_name.ilike.%${filter.q}%`, `applicant_phone.ilike.%${filter.q}%`];
    if (matches.searchJobIds.length) filters.push(`job_id.in.(${matches.searchJobIds.join(",")})`);
    if (matches.searchUserIds.length) filters.push(`user_id.in.(${matches.searchUserIds.join(",")})`);
    query = query.or(filters.join(","));
  }
  return query;
}

export async function listApplications(filter: ApplicationFilters = {}): Promise<ApplicationView[]> {
  const supabase = createSupabaseAdminClient();
  let query = supabase.from("applications").select(viewSelect).order("created_at", { ascending: false });
  const matches = await matchingApplicationFilters(filter);
  query = applyApplicationFilters(query, filter, matches);
  const { data, error } = await query;
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: error });
  return Promise.all((data ?? []).map(hydrate));
}

export async function listApplicationsPage(filter: ApplicationFilters & { page?: number; pageSize?: number } = {}): Promise<PaginatedItems<ApplicationView>> {
  const supabase = createSupabaseAdminClient();
  const pageSize = filter.pageSize ?? 10;
  const requestedPage = filter.page ?? 1;
  const start = (Math.max(1, requestedPage) - 1) * pageSize;
  const end = start + pageSize - 1;
  let query = supabase.from("applications").select(viewSelect, { count: "exact" }).order("created_at", { ascending: false });
  const matches = await matchingApplicationFilters(filter);
  query = applyApplicationFilters(query, filter, matches);
  const { data, error, count } = await query.range(start, end);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: error });
  const totalItems = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const rows = await Promise.all((data ?? []).map(hydrate));
  return {
    items: rows,
    currentPage,
    totalItems,
    totalPages,
    start: totalItems ? (currentPage - 1) * pageSize + 1 : 0,
    end: totalItems ? (currentPage - 1) * pageSize + rows.length : 0,
  };
}

export async function getApplication(id: string): Promise<ApplicationView | null> {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("applications").select(viewSelect).eq("id", id).maybeSingle();
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "Applications are temporarily unavailable. Please try again.", 500, { cause: error });
  return data ? hydrate(data) : null;
}

export async function hasApplied(userId: string, jobId: string) {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase.from("applications").select("id").eq("user_id", userId).eq("job_id", jobId).maybeSingle();
  return Boolean(data);
}

export async function createApplication(input: {
  user: SafeUser;
  jobId: string;
  resumeId: string;
  newCv: boolean; // nayi CV is ke baad attachApplicationCv se aayegi
  note: string;
  details: { name: string; email: string; phone: string; city: string; skills: string };
}): Promise<{ error?: string; code?: string; id?: string }> {
  const { user, details } = input;
  const supabase = createSupabaseAdminClient();
  const { data: job } = await supabase.from("jobs").select("id,status").eq("id", input.jobId).maybeSingle();
  if (!job || job.status !== "open") return { error: "This job is no longer open." };
  if (await hasApplied(user.id, input.jobId)) return { error: "You have already applied for this job." };

  const resumes = await listResumes(user.id);
  if (input.newCv && resumes.length >= MAX_RESUMES)
    return { error: `You already have ${MAX_RESUMES} saved CVs. Choose one of them, or delete one from My resumes first.` };
  if (input.resumeId && !resumes.some((r) => r.id === input.resumeId)) return { error: "Please select one of your resumes." };
  // Nayi CV ki upload fail bhi ho jaye to employer ke paas saved CV rahegi.
  const resumeId = input.resumeId || resumes[0]?.id || null;

  const { data, error } = await supabase.from("applications").insert({
    job_id: input.jobId,
    user_id: user.id,
    resume_id: resumeId,
    note: input.note,
    applicant_name: details.name || user.name,
    applicant_email: details.email || user.email,
    applicant_phone: details.phone || user.phone || null,
    applicant_city: details.city || user.city || null,
    applicant_skills: details.skills || user.skills || null,
    status: "pending",
  }).select("id").single();
  if (!error) return { id: data.id };
  if (error.code === "23505") return { error: "You have already applied for this job." };
  console.error("[application-create]", error.code, error.message);
  return { error: "Your application could not be submitted. Please try again.", code: "DATABASE_UNAVAILABLE" };
}

export async function attachApplicationCv(id: string, userId: string, file: File): Promise<{ error?: string }> {
  const supabase = createSupabaseAdminClient();
  const { data: application, error: findError } = await supabase.from("applications").select("status").eq("id", id).eq("user_id", userId).maybeSingle();
  if (findError || !application) return { error: "This application could not be found." };
  const reviewed = "The employer has already reviewed this application, so the CV can no longer be changed.";
  if (application.status !== "pending") return { error: reviewed };
  const saved = await saveResume(userId, file);
  if (saved.error || !saved.id) return { error: saved.error ?? "Your CV could not be uploaded. Please try again." };
  const { data: updated, error } = await supabase.from("applications").update({ resume_id: saved.id })
    .eq("id", id).eq("user_id", userId).eq("status", "pending").select("id");
  if (!error && updated.length) return {};
  await deleteResume(saved.id, userId);
  if (!error) return { error: reviewed };
  console.error("[application-cv]", error.code, error.message);
  return { error: "Your CV could not be added to the application. Please try again." };
}

export async function transferContactMessage(messageId: string, jobId: string): Promise<{ error?: string }> {
  const supabase = createSupabaseAdminClient();
  const [message, job] = await Promise.all([
    supabase.from("contact_messages").select("id,name,email,phone,message,cv_original_name").eq("id", messageId).maybeSingle(),
    supabase.from("jobs").select("id,status").eq("id", jobId).maybeSingle(),
  ]);
  if (message.error || job.error) throw new AppError("DATABASE_UNAVAILABLE", "The query could not be moved. Please try again.", 500, { cause: message.error ?? job.error });
  if (!message.data) return { error: "This query could not be found." };
  if (!job.data || job.data.status !== "open") return { error: "This job is no longer open." };
  const { error } = await supabase.from("applications").insert({
    job_id: jobId,
    contact_message_id: messageId,
    contact_cv_name: message.data.cv_original_name,
    applicant_name: message.data.name,
    applicant_email: message.data.email,
    applicant_phone: message.data.phone || null,
    note: message.data.message,
    status: "pending",
  });
  if (!error) return {};
  if (error.code === "23505") return { error: "This query has already been moved to applicants." };
  console.error("[contact-transfer]", error.code, error.message);
  throw new AppError("DATABASE_UNAVAILABLE", "The query could not be moved. Please try again.", 500, { cause: error });
}

export async function setApplicationStatus(id: string, status: ApplicationStatus) {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("applications").update({ status }).eq("id", id);
  if (error) throw new AppError("DATABASE_UNAVAILABLE", "The application status could not be updated. Please try again.", 500, { cause: error });
}

export async function applicationStats() {
  const supabase = createSupabaseAdminClient();
  const [applications, jobs, profiles] = await Promise.all([
    supabase.from("applications").select("id,status"),
    supabase.from("jobs").select("id,status"),
    supabase.from("profiles").select("id", { count: "exact" }).eq("role", "user"),
  ]);
  const rows = applications.data ?? [];
  const jobsRows = jobs.data ?? [];
  return {
    total: rows.length,
    pending: rows.filter((row) => row.status === "pending").length,
    jobs: jobsRows.length,
    openJobs: jobsRows.filter((row) => row.status === "open").length,
    candidates: profiles.count ?? 0,
  };
}
