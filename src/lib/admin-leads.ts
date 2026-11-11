import { prisma } from "@/lib/prisma";

/**
 * The four kinds of incoming lead the office handles, with the status values
 * each one allows. One place so the pages, the API and the CSV export agree.
 */
export const LEAD_KINDS = {
  inquiries: { label: "Inquiries", statuses: ["NEW", "CONTACTED", "QUALIFIED", "CLOSED"] },
  consultations: { label: "Consultations", statuses: ["NEW", "CONTACTED", "CLOSED"] },
  requests: { label: "Property requests", statuses: ["NEW", "CONTACTED", "CLOSED"] },
  submissions: { label: "Seller submissions", statuses: ["NEW", "CONTACTED", "DECLINED"] },
} as const;

export type LeadKind = keyof typeof LEAD_KINDS;

export function isLeadKind(k: string): k is LeadKind {
  return k in LEAD_KINDS;
}

/** Prisma delegate per kind (loosely typed: they share id/status/note). */
export function leadModel(kind: LeadKind) {
  switch (kind) {
    case "inquiries": return prisma.inquiry;
    case "consultations": return prisma.consultationRequest;
    case "requests": return prisma.propertyRequest;
    case "submissions": return prisma.listingSubmission;
  }
}

/** Counts of untouched (NEW) leads, for sidebar badges and the dashboard. */
export async function newLeadCounts() {
  try {
    const [inquiries, consultations, requests, submissions] = await Promise.all([
      prisma.inquiry.count({ where: { status: "NEW" } }),
      prisma.consultationRequest.count({ where: { status: "NEW" } }),
      prisma.propertyRequest.count({ where: { status: "NEW" } }),
      prisma.listingSubmission.count({ where: { status: "NEW" } }),
    ]);
    return { inquiries, consultations, requests, submissions };
  } catch {
    return { inquiries: 0, consultations: 0, requests: 0, submissions: 0 };
  }
}

export const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(d);

export function timeAgo(d: Date): string {
  const s = Math.max(1, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} d ago`;
  return fmtDate(d);
}
