import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatEur } from "@/lib/utils";
import { cleanFeatures } from "@/lib/features";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PropertiesManager, type PropertyRow } from "@/components/admin/PropertiesManager";

export const dynamic = "force-dynamic";

function parseArr(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default async function AdminPropertiesPage() {
  const session = await getSession();
  let rows: PropertyRow[] = [];
  try {
    const props = await prisma.property.findMany({ orderBy: { updatedAt: "desc" } });
    rows = props.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      city: p.city,
      type: p.type,
      listingType: p.listingType,
      status: p.status,
      featured: p.featured,
      price: formatEur(p.priceEur) + (p.listingType === "RENT" ? " / month" : ""),
      image: p.heroImage,
      features: cleanFeatures(parseArr(p.features)).length,
      updatedAt: p.updatedAt.toISOString(),
    }));
  } catch {
    /* database unavailable */
  }

  return (
    <div>
      <AdminHeader
        eyebrow="Portfolio"
        title="Properties."
        description="Change status or homepage placement in one click. Drafts stay hidden from the public site."
        action={
          <Link href="/admin/properties/new" className="inline-flex items-center gap-2 bg-sand-900 px-6 py-3 text-xs uppercase tracking-[0.22em] text-sand-50 hover:bg-sand-800 dark:bg-sand-100 dark:text-sand-900">
            <Plus size={15} /> New property
          </Link>
        }
      />
      <PropertiesManager rows={rows} canDelete={session?.role === "ADMIN"} />
    </div>
  );
}
