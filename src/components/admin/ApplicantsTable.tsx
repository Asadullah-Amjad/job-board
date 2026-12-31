import Link from "next/link";
import type { ApplicationView } from "@/modules/applications/applications.service";
import { formatDate } from "@/lib/utils/formatDate";
import ApplicationStatusBadge from "@/components/applications/ApplicationStatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Eye } from "lucide-react";

export default function ApplicantsTable({ applications }: { applications: ApplicationView[] }) {
  if (applications.length === 0)
    return <div className="rounded-lg border border-dashed border-line bg-white p-10 text-center text-muted">No applications found.</div>;

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Candidate</th>
            <th className="px-4 py-3 font-medium">Job</th>
            <th className="px-4 py-3 font-medium">Applied on</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {applications.map((a) => (
            <tr key={a.id} className="border-t border-line">
              <td className="px-4 py-3">
                <p className="font-medium">{a.candidate?.name ?? "Deleted user"}</p>
                <p className="text-xs text-muted">{a.candidate?.email || a.candidate?.phone}</p>
                {a.contactMessageId && <Badge tone="violet" className="mt-1">Contact form</Badge>}
              </td>
              <td className="px-4 py-3 text-muted">{a.job?.title ?? "Job removed"}</td>
              <td className="px-4 py-3 text-muted">{formatDate(a.createdAt)}</td>
              <td className="px-4 py-3"><ApplicationStatusBadge status={a.status} /></td>
              <td className="px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-3">
                  {a.resume && <a href={`/api/resumes/${a.resume.id}`} target="_blank" rel="noreferrer" aria-label={`View resume ${a.resume.originalName}`} title="View resume" className="rounded-md p-1.5 text-primary hover:bg-blue-50"><Eye size={18} /></a>}
                  {a.contactMessageId && a.contactCvName && <a href={`/api/admin/contact-cv/${a.contactMessageId}`} target="_blank" rel="noreferrer" aria-label={`View CV ${a.contactCvName}`} title="View CV" className="rounded-md p-1.5 text-primary hover:bg-blue-50"><Eye size={18} /></a>}
                  <Link href={`/admin/applications/${a.id}`} className="font-medium text-primary hover:underline">Review</Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
