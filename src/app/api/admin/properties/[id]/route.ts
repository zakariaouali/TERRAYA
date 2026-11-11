import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { ok, fail } from "@/lib/api";

const bodySchema = z.object({
  status: z.enum(["DRAFT", "AVAILABLE", "RESERVED", "SOLD"]).optional(),
  featured: z.boolean().optional(),
});

// Quick toggles from the properties table (status / homepage feature).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "EDITOR")) return fail("Unauthorized.", 401);
  const ip = clientIp(req);
  if (!rateLimit(`api:${session.sub}:${ip}`, 120, 60_000).ok) return fail("Rate limit exceeded.", 429);

  const { id } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid body."); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) return fail("Nothing to update.");

  try {
    const updated = await prisma.property.update({ where: { id }, data: parsed.data });
    await audit({ userId: session.sub, action: "PROPERTY_UPDATED", entity: "Property", entityId: id, ip, metadata: parsed.data });
    return ok({ id: updated.id, status: updated.status, featured: updated.featured });
  } catch {
    return fail("Not found.", 404);
  }
}
