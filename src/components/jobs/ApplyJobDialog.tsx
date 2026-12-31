"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import ActionForm from "@/components/ui/ActionForm";
import CvInput from "@/components/contact/CvInput";
import { Field, inputClass } from "@/components/ui/Field";
import { buttonClasses } from "@/components/ui/Button";
import { useCvUpload } from "@/components/applications/CvUploadProvider";
import { applyAction } from "@/actions/applications.actions";
import type { ActionState } from "@/types/api.types";

export interface ApplicantDefaults {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  skills?: string;
}

// Fields profile se bhari hui aati hain. Jo khali reh jaye, server usay profile se le leta hai.
export default function ApplyJobDialog({
  jobId,
  jobTitle,
  applicant,
  resumes,
}: {
  jobId: string;
  jobTitle: string;
  applicant: ApplicantDefaults;
  resumes: { id: string; name: string }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const startUpload = useCvUpload();

  // Application pehle save hoti hai (tez), CV us ke baad background mein jati hai.
  async function submit(prev: ActionState, fd: FormData) {
    const cv = fd.get("cv");
    fd.delete("cv");
    const file = cv instanceof File && cv.size > 0 ? cv : null;
    if (file) fd.set("newCv", "1");
    const result = await applyAction(prev, fd);
    if (file && result?.success && result.id) startUpload(result.id, jobTitle, file);
    return result;
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={buttonClasses("primary", "w-full py-3")}>
        Apply
      </button>
      <dialog
        ref={dialog}
        aria-label={`Apply for ${jobTitle}`}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl bg-white text-ink shadow-xl backdrop:bg-black/50"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-white px-6 py-4">
          <h2 className="text-lg font-bold text-navy">Apply for {jobTitle}</h2>
          <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1 text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <ActionForm action={submit} submitLabel="Submit application" onSuccess={close} className="px-6 py-5">
          <input type="hidden" name="jobId" value={jobId} />
          <p className="text-sm text-muted">Anything you leave empty is taken from your profile, if it is saved there.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input name="name" autoComplete="name" maxLength={120} defaultValue={applicant.name} className={inputClass} /></Field>
            <Field label="Email"><input type="email" name="email" autoComplete="email" maxLength={200} defaultValue={applicant.email} className={inputClass} /></Field>
            <Field label="Phone number"><input type="tel" name="phone" autoComplete="tel" maxLength={25} defaultValue={applicant.phone} className={inputClass} /></Field>
            <Field label="City"><input name="city" maxLength={60} defaultValue={applicant.city} className={inputClass} /></Field>
          </div>
          <Field label="Skills" hint="Separate with commas, e.g. plumbing, pipe fitting, welding">
            <input name="skills" maxLength={300} defaultValue={applicant.skills} className={inputClass} />
          </Field>
          {resumes.length > 0 && (
            <Field label="Saved CV">
              <select name="resumeId" className={inputClass} defaultValue={resumes[0].id}>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
          )}
          <Field label={resumes.length > 0 ? "Or upload a new CV" : "Upload CV"} hint="PDF, DOC or DOCX, up to 5 MB."><CvInput /></Field>
          <Field label="Cover note (optional)">
            <textarea name="note" rows={3} maxLength={1000} className={inputClass} placeholder="Tell the employer why you are a good fit." />
          </Field>
        </ActionForm>
      </dialog>
    </>
  );
}
