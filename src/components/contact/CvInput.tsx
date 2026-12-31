"use client";

import { inputClass } from "@/components/ui/Field";

const MAX_BYTES = 5 * 1024 * 1024;

// File ko bhejne se pehle check karta hai, taake bari ya ghalat file par foran message aaye.
export default function CvInput({ required }: { required?: boolean }) {
  return (
    <input
      type="file"
      name="cv"
      required={required}
      accept=".pdf,.doc,.docx"
      className={inputClass}
      onChange={(e) => {
        const input = e.currentTarget;
        const file = input.files?.[0];
        let problem = "";
        if (file && !/\.(pdf|docx?)$/i.test(file.name)) problem = "Only PDF, DOC or DOCX files are allowed.";
        else if (file && file.size > MAX_BYTES) problem = "File is too large (max 5 MB).";
        else if (file && file.size === 0) problem = "This file is empty. Please choose another file.";
        input.setCustomValidity(problem);
        if (problem) input.reportValidity();
      }}
    />
  );
}
