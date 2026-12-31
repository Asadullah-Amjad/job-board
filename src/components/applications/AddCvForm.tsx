"use client";

import CvInput from "@/components/contact/CvInput";
import { Field } from "@/components/ui/Field";
import { buttonClasses } from "@/components/ui/Button";
import { useCvUpload } from "./CvUploadProvider";

export default function AddCvForm({ applicationId, jobTitle, hasCv }: { applicationId: string; jobTitle: string; hasCv: boolean }) {
  const startUpload = useCvUpload();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const file = new FormData(e.currentTarget).get("cv");
        if (file instanceof File && file.size > 0) {
          startUpload(applicationId, jobTitle, file);
          e.currentTarget.reset();
        }
      }}
    >
      <Field label={hasCv ? "Replace CV" : "Add your CV"} hint="PDF, DOC or DOCX, up to 5 MB."><CvInput required /></Field>
      <button type="submit" className={buttonClasses("outline")}>Upload CV</button>
    </form>
  );
}
