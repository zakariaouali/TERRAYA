import { NextRequest } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { ok, fail } from "@/lib/api";
import { LEAD_KINDS, isLeadKind, leadModel } from "@/lib/admin-leads";

const bodySchema = z.object({
  status: z.string().max(20).optional(),
  note: z.string().max(4000).nullable().optional(),
});

// Update a lead's status and/or internal note (staff only).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "EDITOR")) return fail("Unauthorized.", 401);
  const ip = clientIp(req);
  if (!rateLimit(`api:${session.sub}:${ip}`, 120, 60_000).ok) return fail("Rate limit exceeded.", 429);

  const { kind, id } = await params;
  if (!isLeadKind(kind)) return fail("Unknown lead type.", 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid body."); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return fail("Invalid update.");
  const { status, note } = parsed.data;
  if (status === undefined && note === undefined) return fail("Nothing to update.");
  if (status !== undefined && !(LEAD_KINDS[kind].statuses as readonly string[]).includes(status)) return fail("Invalid status.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const model = leadModel(kind) as any;
  const existing = await model.findUnique({ where: { id } });
  if (!existing) return fail("Not found.", 404);

  const updated = await model.update({
    where: { id },
    data: { ...(status !== undefined && { status }), ...(note !== undefined && { note: note?.trim() || null }) },
  });
  await audit({ userId: session.sub, action: "LEAD_UPDATED", entity: kind, entityId: id, ip, metadata: { status, noteChanged: note !== undefined } });
  return ok({ id: updated.id, status: updated.status, note: updated.note ?? null });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return fail("Unauthorized.", 401);
  const { kind, id } = await params;
  if (!isLeadKind(kind)) return fail("Unknown lead type.", 404);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const model = leadModel(kind) as any;
  try { await model.delete({ where: { id } }); } catch { return fail("Not found.", 404); }
  await audit({ userId: session.sub, action: "LEAD_DELETED", entity: kind, entityId: id, ip: clientIp(req) });
  return ok({ id });
}
