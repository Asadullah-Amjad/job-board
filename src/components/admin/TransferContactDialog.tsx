"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import ActionForm from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/Field";
import { transferContactAction } from "@/actions/applications.actions";

export default function TransferContactDialog({
  messageId,
  name,
  requestedTitle,
  jobs,
}: {
  messageId: string;
  name: string;
  requestedTitle: string;
  jobs: { id: string; title: string; company: string }[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const wanted = requestedTitle.trim().toLowerCase();
  const matches = jobs.filter((job) => job.title.trim().toLowerCase() === wanted);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="whitespace-nowrap font-medium text-primary hover:underline">
        Move to applicants
      </button>
      <dialog ref={dialog} aria-label={`Move ${name} to applicants`} className="m-auto w-[calc(100%-2rem)] max-w-md whitespace-normal rounded-xl bg-white p-6 text-left text-ink shadow-xl backdrop:bg-black/50">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold text-navy">Move {name} to applicants</h2>
          <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1 text-muted hover:text-ink"><X size={20} /></button>
        </div>
        {jobs.length === 0 ? (
          <p className="text-sm text-muted">There are no open jobs. Open a job first.</p>
        ) : (
          <ActionForm action={transferContactAction} submitLabel="Move to applicants" onSuccess={close}>
            <input type="hidden" name="messageId" value={messageId} />
            <p className="text-sm text-muted">They asked about: <span className="font-medium text-ink">{requestedTitle || "-"}</span></p>
            <Field label="Which job is this application for?">
              {/* Sirf ek hi job ka title match kare to pehle se chuni hui aati hai. */}
              <select name="jobId" required defaultValue={matches.length === 1 ? matches[0].id : ""} className={inputClass}>
                <option value="" disabled>Select a job</option>
                {jobs.map((job) => <option key={job.id} value={job.id}>{job.title} - {job.company}</option>)}
              </select>
            </Field>
          </ActionForm>
        )}
      </dialog>
    </>
  );
}
