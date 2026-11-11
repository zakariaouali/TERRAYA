import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LeadList, type LeadItem } from "@/components/admin/LeadList";
import { LEAD_KINDS } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

const SLOT: Record<string, string> = { morning: "Morning (9am – 12pm)", afternoon: "Afternoon (12pm – 4pm)", evening: "Evening (4pm – 7pm)" };

export default async function AdminConsultationsPage() {
  const session = await getSession();
  let items: LeadItem[] = [];
  try {
    const rows = await prisma.consultationRequest.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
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
        ...(r.date ? ([["Preferred date", new Date(r.date).toLocaleDateString("en-GB", { dateStyle: "full" })]] as [string, string][]) : []),
        ...(r.time ? ([["Preferred time", SLOT[r.time] ?? r.time]] as [string, string][]) : []),
      ],
    }));
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader eyebrow="Leads" title="Consultations." description="Appointment requests. Promise visitors a reply within one business day, so start with the red ones." />
      <LeadList kind="consultations" items={items} statuses={LEAD_KINDS.consultations.statuses} canDelete={session?.role === "ADMIN"} emptyText="No consultation requests yet." />
    </div>
  );
}
