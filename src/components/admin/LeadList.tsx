"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Mail, Phone, Search, Trash2 } from "lucide-react";
import { Spinner } from "@/components/shared/Spinner";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { cn } from "@/lib/utils";

export type LeadItem = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  createdAt: string; // ISO
  status: string;
  note: string | null;
  tag?: string; // small label next to the name (e.g. "Rent")
  details: [string, string][];
  message?: string | null;
  images?: string[];
  convertHref?: string;
};

const STATUS_STYLE: Record<string, string> = {
  NEW: "bg-red-600 text-white",
  CONTACTED: "bg-amber-500 text-white",
  QUALIFIED: "bg-sky-600 text-white",
  CONVERTED: "bg-emerald-600 text-white",
  CLOSED: "bg-sand-500 text-white",
  DECLINED: "bg-sand-500 text-white",
};

const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
const digits = (s: string) => s.replace(/\D/g, "").replace(/^00/, "");

function ago(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} d ago` : new Date(iso).toLocaleDateString("en-GB", { dateStyle: "medium" });
}

function LeadCard({ kind, lead, statuses, canDelete }: { kind: string; lead: LeadItem; statuses: readonly string[]; canDelete: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState(lead.status);
  const [note, setNote] = useState(lead.note ?? "");
  const [savedNote, setSavedNote] = useState(lead.note ?? "");
  const [busy, setBusy] = useState<"status" | "note" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: { status?: string; note?: string }, what: "status" | "note") {
    setBusy(what);
    setError(null);
    try {
      const res = await fetch(`/api/admin/leads/${kind}/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error ?? "Could not save.");
      if (what === "note") setSavedNote(note);
      router.refresh(); // keeps sidebar badges and dashboard in step
    } catch (e) {
      setError((e as Error).message);
      if (what === "status") setStatus(lead.status);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!confirm(`Delete this ${lead.name} entry permanently? This cannot be undone.`)) return;
    setBusy("delete");
    const res = await fetch(`/api/admin/leads/${kind}/${lead.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else {
      setBusy(null);
      setError("Could not delete.");
    }
  }

  const wa = lead.phone ? `https://wa.me/${digits(lead.phone)}` : null;
  const isNew = status === "NEW";

  return (
    <article className={cn("border bg-white/60 p-5 transition-shadow hover:shadow-md dark:bg-white/[0.03] sm:p-7", isNew ? "border-sand-900/40 dark:border-sand-100/40" : "border-sand-200 dark:border-sand-800")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-900 font-display text-base text-sand-50 dark:bg-sand-100 dark:text-sand-900">
            {initials(lead.name)}
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-display text-2xl leading-tight text-sand-900 dark:text-sand-100">
              <span className="truncate">{lead.name}</span>
              {lead.tag && <span className="rounded-full border border-sand-300 px-2.5 py-0.5 font-sans text-[0.6rem] uppercase tracking-[0.18em] text-sand-600 dark:border-sand-700 dark:text-sand-300">{lead.tag}</span>}
            </p>
            <p className="text-xs text-sand-500 dark:text-sand-400" title={new Date(lead.createdAt).toLocaleString("en-GB")}>{ago(lead.createdAt)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {busy === "status" && <Spinner size={14} className="text-sand-600" />}
          <span className={cn("rounded-full px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.18em]", STATUS_STYLE[status] ?? "bg-sand-500 text-white")}>{status}</span>
          <select
            aria-label="Change status"
            value={status}
            disabled={busy === "status" || status === "CONVERTED"}
            onChange={(e) => {
              setStatus(e.target.value);
              patch({ status: e.target.value }, "status");
            }}
            className="h-9 border border-sand-300 bg-transparent px-2 text-xs text-sand-800 disabled:opacity-50 dark:border-sand-700 dark:bg-sand-900 dark:text-sand-200"
          >
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            {!statuses.includes(status) && <option value={status}>{status}</option>}
          </select>
        </div>
      </div>

      {/* Contact actions */}
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-2 border border-sand-300 px-3.5 py-2 text-xs text-sand-800 transition-colors hover:border-sand-900 hover:bg-sand-900 hover:text-sand-50 dark:border-sand-700 dark:text-sand-200 dark:hover:border-sand-100 dark:hover:bg-sand-100 dark:hover:text-sand-900">
          <Mail size={14} /> {lead.email}
        </a>
        {lead.phone && (
          <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-2 border border-sand-300 px-3.5 py-2 text-xs text-sand-800 transition-colors hover:border-sand-900 hover:bg-sand-900 hover:text-sand-50 dark:border-sand-700 dark:text-sand-200 dark:hover:border-sand-100 dark:hover:bg-sand-100 dark:hover:text-sand-900">
            <Phone size={14} /> {lead.phone}
          </a>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-emerald-600/40 px-3.5 py-2 text-xs text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white dark:text-emerald-400">
            <WhatsAppIcon size={14} /> WhatsApp
          </a>
        )}
        {lead.convertHref && status !== "CONVERTED" && (
          <Link href={lead.convertHref} className="inline-flex items-center gap-2 bg-sand-900 px-3.5 py-2 text-xs uppercase tracking-[0.16em] text-sand-50 hover:bg-sand-700 dark:bg-sand-100 dark:text-sand-900">
            Convert to listing
          </Link>
        )}
      </div>

      {lead.details.length > 0 && (
        <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {lead.details.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[0.6rem] uppercase tracking-[0.22em] text-sand-500 dark:text-sand-400">{k}</dt>
              <dd className="mt-0.5 text-sm text-sand-900 dark:text-sand-100">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {lead.message && <p className="mt-5 whitespace-pre-line border-l-2 border-sand-300 pl-4 leading-relaxed text-sand-800 dark:border-sand-700 dark:text-sand-200">{lead.message}</p>}

      {lead.images && lead.images.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {lead.images.map((src) => (
            <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="relative block h-20 w-20 overflow-hidden border border-sand-200 dark:border-sand-700">
              <Image src={src} alt="" fill sizes="80px" className="object-cover transition-transform hover:scale-110" />
            </a>
          ))}
        </div>
      )}

      {/* Internal note */}
      <div className="mt-6 border-t border-sand-200 pt-5 dark:border-sand-800">
        <label className="text-[0.6rem] uppercase tracking-[0.22em] text-sand-500 dark:text-sand-400" htmlFor={`note-${lead.id}`}>
          Internal note (never shown to the client)
        </label>
        <textarea
          id={`note-${lead.id}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={4000}
          rows={2}
          placeholder="e.g. Called Tuesday, wants a viewing next week…"
          className="mt-2 w-full resize-y border border-sand-300 bg-transparent px-3 py-2 text-sm text-sand-900 placeholder:text-sand-400 focus:border-sand-600 focus:outline-none dark:border-sand-700 dark:text-sand-100"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={note === savedNote || busy === "note"}
              onClick={() => patch({ note }, "note")}
              className="inline-flex items-center gap-2 bg-sand-900 px-4 py-2 text-[0.65rem] uppercase tracking-[0.18em] text-sand-50 transition-opacity disabled:opacity-40 dark:bg-sand-100 dark:text-sand-900"
            >
              {busy === "note" ? <Spinner size={12} /> : note === savedNote && savedNote ? <Check size={12} /> : null}
              {note === savedNote && savedNote ? "Saved" : "Save note"}
            </button>
            {error && <span role="alert" className="text-xs text-red-700 dark:text-red-400">{error}</span>}
          </div>
          {canDelete && (
            <button type="button" onClick={remove} disabled={busy === "delete"} className="inline-flex items-center gap-1.5 text-xs text-red-700 hover:underline disabled:opacity-50 dark:text-red-400">
              {busy === "delete" ? <Spinner size={12} /> : <Trash2 size={13} />} Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function LeadList({
  kind,
  items,
  statuses,
  canDelete,
  emptyText,
}: {
  kind: string;
  items: LeadItem[];
  statuses: readonly string[];
  canDelete: boolean;
  emptyText: string;
}) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("ALL");

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: items.length };
    for (const i of items) c[i.status] = (c[i.status] ?? 0) + 1;
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (tab === "ALL" || i.status === tab) &&
        (!needle || [i.name, i.email, i.phone, i.message, i.note, ...i.details.map(([, v]) => v)].some((v) => v?.toLowerCase().includes(needle)))
    );
  }, [items, q, tab]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
          {["ALL", ...statuses].map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={tab === s}
              onClick={() => setTab(s)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs transition-colors",
                tab === s
                  ? "border-sand-900 bg-sand-900 text-sand-50 dark:border-sand-100 dark:bg-sand-100 dark:text-sand-900"
                  : "border-sand-300 text-sand-800 hover:border-sand-600 dark:border-sand-700 dark:text-sand-200"
              )}
            >
              {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
              <span className="tabular-nums opacity-70">{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="relative flex-1 lg:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sand-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, phone, message…"
              aria-label="Search"
              className="h-10 w-full border border-sand-300 bg-transparent pl-9 pr-3 text-sm text-sand-900 placeholder:text-sand-400 focus:border-sand-600 focus:outline-none dark:border-sand-700 dark:text-sand-100"
            />
          </div>
          <a href={`/api/admin/export/${kind}`} className="inline-flex h-10 shrink-0 items-center gap-2 border border-sand-300 px-4 text-xs uppercase tracking-[0.16em] text-sand-800 transition-colors hover:border-sand-900 dark:border-sand-700 dark:text-sand-200">
            <Download size={14} /> CSV
          </a>
        </div>
      </div>

      <div className="mt-8 grid gap-5">
        {shown.map((lead) => (
          <LeadCard key={lead.id} kind={kind} lead={lead} statuses={statuses} canDelete={canDelete} />
        ))}
        {shown.length === 0 && (
          <p className="border border-dashed border-sand-300 py-16 text-center italic text-sand-600 dark:border-sand-700 dark:text-sand-400">
            {items.length === 0 ? emptyText : "Nothing matches this filter."}
          </p>
        )}
      </div>
    </div>
  );
}
