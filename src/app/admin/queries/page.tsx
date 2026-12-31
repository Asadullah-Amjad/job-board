import Link from "next/link";
import PageTitle from "@/components/ui/PageTitle";
import Pagination from "@/components/ui/Pagination";
import ApplicantsTable from "@/components/admin/ApplicantsTable";
import { requireAdmin } from "@/lib/auth/session";
import { listContactMessagesPage } from "@/modules/auth/auth.service";
import { listApplicationsPage } from "@/modules/applications/applications.service";
import { listJobs } from "@/modules/jobs/jobs.service";
import TransferContactDialog from "@/components/admin/TransferContactDialog";
import { parsePage } from "@/lib/utils/pagination";
import { inputClass } from "@/components/ui/Field";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/formatDate";
import type { ContactMessage } from "@/types/db.types";

export default async function AdminQueriesPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const tab = params.tab === "applications" ? "applications" : "contacts";
  const query = params.q;
  const pageNumber = parsePage(params.page);
  const [contacts, applications, openJobs] = await Promise.all([
    tab === "contacts" ? listContactMessagesPage({ q: query, page: pageNumber, pageSize: 10 }) : Promise.resolve(null),
    tab === "applications" ? listApplicationsPage({ q: query, page: pageNumber, pageSize: 10 }) : Promise.resolve(null),
    tab === "contacts" ? listJobs() : Promise.resolve([]),
  ]);
  const jobs = openJobs.map(({ id, title, company }) => ({ id, title, company }));
  const page = contacts ?? applications;
  return (
    <>
      <PageTitle title="Query Tab" subtitle="Review contact submissions and application-related queries." />
      <div className="mb-5 flex flex-wrap gap-2">
        <Link href={`/admin/queries?tab=contacts${query ? `&q=${encodeURIComponent(query)}` : ""}`} className={cn("rounded-full border px-4 py-2 text-sm", tab === "contacts" ? "border-primary bg-primary text-white" : "border-line bg-white")}>Contact queries</Link>
        <Link href={`/admin/queries?tab=applications${query ? `&q=${encodeURIComponent(query)}` : ""}`} className={cn("rounded-full border px-4 py-2 text-sm", tab === "applications" ? "border-primary bg-primary text-white" : "border-line bg-white")}>Application queries</Link>
      </div>
      <form method="GET" className="mb-5 flex gap-3 rounded-lg border border-line bg-white p-4">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={query} placeholder={tab === "contacts" ? "Search name, phone, job title..." : "Search candidate or job..."} className={`${inputClass} flex-1`} />
        <button className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>
      {tab === "applications" && applications ? <><ApplicantsTable applications={applications.items} /><Pagination page={applications} pathname="/admin/queries" searchParams={{ tab, q: query }} /></> : contacts ? <><ContactTable items={contacts.items} jobs={jobs} /><Pagination page={contacts} pathname="/admin/queries" searchParams={{ tab, q: query }} /></> : null}
    </>
  );
}

function ContactTable({ items, jobs }: { items: ContactMessage[]; jobs: { id: string; title: string; company: string }[] }) {
  if (!items.length) return <div className="rounded-lg border border-dashed border-line bg-white p-10 text-center text-muted">No contact queries found.</div>;
  return <div className="overflow-x-auto rounded-lg border border-line bg-white"><table className="w-full text-left text-sm"><thead className="bg-surface text-muted"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Job title</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">CV</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Action</th></tr></thead><tbody>{items.map((item) => <tr key={item.id} className="border-t border-line"><td className="px-4 py-3"><p className="font-medium">{item.name}</p>{item.email && <p className="text-xs text-muted">{item.email}</p>}</td><td className="whitespace-nowrap px-4 py-3">{item.phone ? <a href={`tel:${item.phone.replace(/[^\d+]/g, "")}`} className="text-primary hover:underline">{item.phone}</a> : "-"}</td><td className="px-4 py-3">{item.jobTitle}</td><td className="max-w-md px-4 py-3 text-muted">{item.message}</td><td className="px-4 py-3">{item.cvName ? <a href={`/api/admin/contact-cv/${item.id}`} target="_blank" rel="noopener noreferrer" title={item.cvName} className="font-medium text-primary hover:underline">View CV</a> : "-"}</td><td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(item.createdAt)}</td><td className="px-4 py-3">{item.applicationId ? <Link href={`/admin/applications/${item.applicationId}`} className="font-medium text-emerald-700 hover:underline">Transferred</Link> : <TransferContactDialog messageId={item.id} name={item.name} requestedTitle={item.jobTitle} jobs={jobs} />}</td></tr>)}</tbody></table></div>;
}
