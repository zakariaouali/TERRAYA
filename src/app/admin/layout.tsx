import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { newLeadCounts } from "@/lib/admin-leads";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  const counts = await newLeadCounts();
  return <AdminShell email={session.email} counts={counts}>{children}</AdminShell>;
}
