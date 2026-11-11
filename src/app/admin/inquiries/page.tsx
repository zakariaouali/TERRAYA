import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LeadList, type LeadItem } from "@/components/admin/LeadList";
import { LEAD_KINDS } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const session = await getSession();
  let items: LeadItem[] = [];
  try {
    const rows = await prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 500, include: { property: { select: { title: true } } } });
    items = rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      createdAt: r.createdAt.toISOString(),
      status: r.status,
      note: r.note,
      message: r.message,
      details: [
        ...(r.property ? ([["Property", r.property.title]] as [string, string][]) : []),
        ...(r.budget ? ([["Budget", r.budget]] as [string, string][]) : []),
      ],
    }));
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader eyebrow="Leads" title="Inquiries." description="Messages from the contact form and property pages. Reply, track progress and keep private notes." />
      <LeadList kind="inquiries" items={items} statuses={LEAD_KINDS.inquiries.statuses} canDelete={session?.role === "ADMIN"} emptyText="No inquiries yet." />
    </div>
  );
}
