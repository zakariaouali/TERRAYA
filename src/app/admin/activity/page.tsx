import { prisma } from "@/lib/prisma";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { fmtDate } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = {
  LOGIN: "Signed in",
  LOGIN_FAILED: "Failed sign-in",
  PROPERTY_CREATED: "Created a property",
  PROPERTY_UPDATED: "Updated a property",
  PROPERTY_DELETED: "Deleted a property",
  LEAD_UPDATED: "Updated a lead",
  LEAD_DELETED: "Deleted a lead",
};

export default async function AdminActivityPage() {
  let rows: Awaited<ReturnType<typeof prisma.auditLog.findMany<{ include: { user: { select: { email: true } } } }>>> = [];
  try {
    rows = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { user: { select: { email: true } } } });
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader eyebrow="System" title="Activity log." description="Who did what, and when. Failed sign-ins are highlighted: many in a row can mean someone is guessing passwords." />
      <div className="overflow-x-auto border border-sand-200 bg-white/60 dark:border-sand-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-sand-100 dark:bg-sand-800/60">
            <tr className="text-left">
              <th className="px-5 py-3 eyebrow">When</th>
              <th className="px-5 py-3 eyebrow">Who</th>
              <th className="px-5 py-3 eyebrow">Action</th>
              <th className="px-5 py-3 eyebrow">On</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-sand-200 dark:border-sand-800">
                <td className="whitespace-nowrap px-5 py-3 text-sand-600 dark:text-sand-400">{fmtDate(r.createdAt)}</td>
                <td className="px-5 py-3 text-sand-900 dark:text-sand-100">{r.user?.email ?? "Visitor"}</td>
                <td className={r.action === "LOGIN_FAILED" ? "px-5 py-3 font-medium text-red-700 dark:text-red-400" : "px-5 py-3 text-sand-800 dark:text-sand-200"}>{LABEL[r.action] ?? r.action}</td>
                <td className="px-5 py-3 text-sand-600 dark:text-sand-400">{r.entity}{r.ip ? ` · ${r.ip}` : ""}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="px-5 py-14 text-center italic text-sand-600 dark:text-sand-400">No activity yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
