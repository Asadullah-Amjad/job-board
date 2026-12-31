"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, X } from "lucide-react";

type Upload = { id: number; applicationId: string; jobTitle: string; file: File; status: "uploading" | "done" | "failed"; error?: string };
type StartUpload = (applicationId: string, jobTitle: string, file: File) => void;

const CvUploadContext = createContext<StartUpload | null>(null);

export function useCvUpload() {
  const start = useContext(CvUploadContext);
  if (!start) throw new Error("useCvUpload must be used within CvUploadProvider.");
  return start;
}

async function send(applicationId: string, file: File): Promise<string | undefined> {
  const body = new FormData();
  body.set("cv", file);
  try {
    const response = await fetch(`/api/applications/${applicationId}/cv`, { method: "POST", body, signal: AbortSignal.timeout(180_000) });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.success) return undefined;
    return result?.error ?? "The server could not save your CV. Please try again.";
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") return "The upload took too long. Check your internet and try again.";
    return "The connection was lost during the upload. Check your internet and try again.";
  }
}

// Root layout mein hai, isliye user doosre page par chala jaye tab bhi upload chalti rehti hai.
export default function CvUploadProvider({ children }: { children: React.ReactNode }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const nextId = useRef(0);
  const router = useRouter();

  const remove = useCallback((id: number) => setUploads((all) => all.filter((u) => u.id !== id)), []);

  const run = useCallback(async (id: number, applicationId: string, file: File) => {
    const error = await send(applicationId, file);
    setUploads((all) => all.map((u) => (u.id === id ? { ...u, status: error ? "failed" : "done", error } : u)));
    if (!error) {
      router.refresh();
      setTimeout(() => remove(id), 6000);
    }
  }, [remove, router]);

  const start = useCallback<StartUpload>((applicationId, jobTitle, file) => {
    const id = ++nextId.current;
    setUploads((all) => [...all.filter((u) => u.applicationId !== applicationId), { id, applicationId, jobTitle, file, status: "uploading" }]);
    void run(id, applicationId, file);
  }, [run]);

  const busy = uploads.some((u) => u.status === "uploading");
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  return (
    <CvUploadContext.Provider value={start}>
      {children}
      <div className="fixed bottom-4 left-4 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
        {uploads.map((u) => (
          <div key={u.id} role={u.status === "failed" ? "alert" : "status"} data-cv-upload={u.status} className={`rounded-lg border bg-white p-4 text-sm shadow-lg ${u.status === "failed" ? "border-red-300" : "border-line"}`}>
            {u.status === "uploading" && <p className="flex items-center gap-2"><Loader2 size={16} className="shrink-0 animate-spin text-primary" /> Uploading your CV. You can keep browsing, but do not close this tab.</p>}
            {u.status === "done" && <p className="flex items-center gap-2 text-emerald-700"><CheckCircle2 size={16} className="shrink-0" /> CV uploaded for {u.jobTitle}.</p>}
            {u.status === "failed" && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-red-700">Your application was submitted, but the CV was not uploaded.</p>
                  <button type="button" onClick={() => remove(u.id)} aria-label="Dismiss" className="shrink-0 text-muted hover:text-ink"><X size={16} /></button>
                </div>
                <p className="mt-1 text-red-700">{u.error}</p>
                <div className="mt-3 flex gap-4 font-semibold text-primary">
                  <button type="button" onClick={() => start(u.applicationId, u.jobTitle, u.file)} className="hover:underline">Retry</button>
                  <a href={`/dashboard/applications/${u.applicationId}`} className="hover:underline">Choose another file</a>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </CvUploadContext.Provider>
  );
}
