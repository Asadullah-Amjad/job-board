import { getCurrentUser } from "@/lib/auth/session";
import { getContactCv } from "@/modules/auth/auth.service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { apiError, AppError } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in to continue.");
    if (user.role !== "admin") throw new AppError("FORBIDDEN", "You do not have permission to access this CV.");

    const cv = await getContactCv(id);
    if (!cv) throw new AppError("NOT_FOUND", "CV not found.");
    const { data, error } = await createSupabaseAdminClient().storage.from("resumes").download(cv.storagePath);
    if (error || !data) throw new AppError("NOT_FOUND", "CV file not found.");

    const disposition = cv.mime === "application/pdf" ? "inline" : "attachment";
    return new Response(data.stream(), {
      headers: {
        "Content-Type": cv.mime,
        "Content-Length": String(data.size),
        "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(cv.originalName)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return apiError(error, "The CV could not be opened. Please try again.");
  }
}
