import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LeadList, type LeadItem } from "@/components/admin/LeadList";
import { LEAD_KINDS } from "@/lib/admin-leads";
import { formatEur } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  const session = await getSession();
  let items: LeadItem[] = [];
  try {
    const rows = await prisma.propertyRequest.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    items = rows.map((r) => {
      const suffix = r.listingType === "RENT" ? " / month" : "";
      const budget = [r.minBudget, r.maxBudget].filter((v): v is bigint => v !== null).map((v) => formatEur(v)).join(" – ");
      const details: [string, string][] = [];
      if (r.propertyType) details.push(["Property type", r.propertyType]);
      if (r.city) details.push(["Area", r.city]);
      if (r.bedrooms) details.push(["Bedrooms", `${r.bedrooms}+`]);
      if (budget) details.push(["Budget", budget + suffix]);
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        createdAt: r.createdAt.toISOString(),
        status: r.status,
        note: r.note,
        tag: r.listingType === "RENT" ? "Wants to rent" : "Wants to buy",
        message: r.notes,
        details,
      };
    });
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader eyebrow="Leads" title="Property requests." description="Visitors who could not find what they wanted and described it. Match them with listings or off-market stock." />
      <LeadList kind="requests" items={items} statuses={LEAD_KINDS.requests.statuses} canDelete={session?.role === "ADMIN"} emptyText="No requests yet." />
    </div>
  );
}
