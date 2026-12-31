"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/types/api.types";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/db.types";
import { str } from "@/lib/utils/form";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { createApplication, setApplicationStatus, transferContactMessage } from "@/modules/applications/applications.service";
import { publicMessage } from "@/lib/errors";

export async function applyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== "user") return { error: "Only users can apply for jobs." };
  const email = str(fd, "email").slice(0, 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." };
  const phone = str(fd, "phone").slice(0, 30);
  const digits = phone.replace(/\D/g, "").length;
  if (phone && (!/^\+?[\d\s()-]+$/.test(phone) || digits < 7 || digits > 15)) return { error: "Please enter a valid phone number." };
  let res;
  try {
    res = await createApplication({
      user,
      jobId: str(fd, "jobId"),
      resumeId: str(fd, "resumeId"),
      newCv: str(fd, "newCv") === "1",
      note: str(fd, "note").slice(0, 1000),
      details: {
        name: str(fd, "name").slice(0, 120),
        email,
        phone,
        city: str(fd, "city").slice(0, 60),
        skills: str(fd, "skills").slice(0, 300),
      },
    });
  } catch (error) {
    return { error: publicMessage(error, "Your application could not be submitted. Please try again."), code: "INTERNAL_ERROR" };
  }
  if (res.error) return { error: res.error };
  revalidatePath("/", "layout");
  return { success: "Application submitted. Good luck!", id: res.id };
}

const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function transferContactAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const messageId = str(fd, "messageId");
  const jobId = str(fd, "jobId");
  if (!UUID_RE.test(messageId) || !UUID_RE.test(jobId)) return { error: "Please select a job." };
  try {
    const res = await transferContactMessage(messageId, jobId);
    if (res.error) return { error: res.error };
  } catch (error) {
    return { error: publicMessage(error, "The query could not be moved. Please try again."), code: "INTERNAL_ERROR" };
  }
  revalidatePath("/admin", "layout");
  return { success: "Moved to applicants." };
}

export async function updateApplicationStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const status = str(fd, "status") as ApplicationStatus;
  if (!APPLICATION_STATUSES.includes(status)) return { error: "Invalid status." };
  try {
    await setApplicationStatus(str(fd, "id"), status);
  } catch (error) {
    return { error: publicMessage(error, "The application status could not be updated. Please try again."), code: "INTERNAL_ERROR" };
  }
  revalidatePath("/", "layout");
  return { success: "Status updated." };
}
