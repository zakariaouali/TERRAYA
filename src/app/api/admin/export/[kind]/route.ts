import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isLeadKind, leadModel } from "@/lib/admin-leads";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : typeof v === "bigint" ? v.toString() : String(v);
  // Neutralise spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

// CSV download of a lead list (or the newsletter list) for staff.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "EDITOR")) return new Response("Unauthorized", { status: 401 });
  const { kind } = await params;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let rows: any[];
  if (kind === "newsletter") rows = await prisma.newsletterSignup.findMany({ orderBy: { createdAt: "desc" } });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  else if (isLeadKind(kind)) rows = await (leadModel(kind) as any).findMany({ orderBy: { createdAt: "desc" } });
  else return new Response("Not found", { status: 404 });

  const hidden = new Set(["ip", "userAgent", "images"]);
  const cols = rows.length ? Object.keys(rows[0]).filter((c) => !hidden.has(c)) : ["id"];
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\r\n");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="terraya-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
