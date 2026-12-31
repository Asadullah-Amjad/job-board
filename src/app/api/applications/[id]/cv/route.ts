import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { attachApplicationCv } from "@/modules/applications/applications.service";
import { MAX_RESUME_BYTES } from "@/modules/resumes/resumes.service";
import { apiError, AppError } from "@/lib/errors";

// Server action ki jagah route: actions qatar mein chalte hain aur upload ke dauran page navigation rok dete.
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Please login again to upload your CV.");
    if (Number(request.headers.get("content-length") ?? 0) > MAX_RESUME_BYTES + 100_000)
      throw new AppError("VALIDATION_ERROR", "File is too large (max 5 MB).");
    const file = (await request.formData()).get("cv");
    if (!(file instanceof File) || file.size === 0) throw new AppError("VALIDATION_ERROR", "Please choose a file.");
    const result = await attachApplicationCv(id, user.id, file);
    if (result.error) throw new AppError("VALIDATION_ERROR", result.error);
    revalidatePath("/dashboard", "layout");
    return Response.json({ success: true, data: null, error: null, code: null });
  } catch (error) {
    return apiError(error, "Your CV could not be uploaded. Please try again.");
  }
}
