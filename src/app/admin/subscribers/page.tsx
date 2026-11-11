import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { fmtDate } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

export default async function AdminSubscribersPage() {
  let rows: { id: string; email: string; createdAt: Date }[] = [];
  try {
    rows = await prisma.newsletterSignup.findMany({ orderBy: { createdAt: "desc" }, take: 1000 });
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader
        eyebrow="System"
        title="Newsletter."
        description={`${rows.length} subscriber${rows.length === 1 ? "" : "s"}. Export the list to use it in your email tool.`}
        action={
          <a href="/api/admin/export/newsletter" className="inline-flex items-center gap-2 border border-sand-300 px-5 py-3 text-xs uppercase tracking-[0.2em] text-sand-800 hover:border-sand-900 dark:border-sand-700 dark:text-sand-200">
            <Download size={14} /> Export CSV
          </a>
        }
      />
      <div className="overflow-x-auto border border-sand-200 bg-white/60 dark:border-sand-800 dark:bg-white/[0.03]">
        <table className="w-full text-sm">
          <thead className="bg-sand-100 dark:bg-sand-800/60">
            <tr className="text-left"><th className="px-5 py-3 eyebrow">Email</th><th className="px-5 py-3 eyebrow">Subscribed</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-sand-200 dark:border-sand-800">
                <td className="px-5 py-3 text-sand-900 dark:text-sand-100">{r.email}</td>
                <td className="px-5 py-3 text-sand-600 dark:text-sand-400">{fmtDate(r.createdAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={2} className="px-5 py-14 text-center italic text-sand-600 dark:text-sand-400">No subscribers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
