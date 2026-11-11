import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LeadList, type LeadItem } from "@/components/admin/LeadList";
import { LEAD_KINDS } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

function parseArr(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default async function AdminListingsPage() {
  const session = await getSession();
  let items: LeadItem[] = [];
  try {
    const rows = await prisma.listingSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    items = rows.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      createdAt: s.createdAt.toISOString(),
      status: s.status,
      note: s.note,
      tag: s.listingType === "RENT" ? "To rent" : "To sell",
      details: [
        ["Property type", s.propertyType],
        ["City / district", s.city],
      ],
      images: parseArr(s.images),
      convertHref: `/admin/properties/new?fromSubmission=${s.id}`,
    }));
  } catch {
    /* database unavailable */
  }
  return (
    <div>
      <AdminHeader eyebrow="Sellers" title="Seller submissions." description="Owners who want to sell or rent through TERRAYA. Call them, then convert a good one into a draft listing in one click." />
      <LeadList kind="submissions" items={items} statuses={LEAD_KINDS.submissions.statuses} canDelete={session?.role === "ADMIN"} emptyText="No submissions yet." />
    </div>
  );
}
