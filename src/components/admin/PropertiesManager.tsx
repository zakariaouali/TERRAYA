"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Search, Star, Trash2 } from "lucide-react";
import { Spinner } from "@/components/shared/Spinner";
import { cn } from "@/lib/utils";

export type PropertyRow = {
  id: string;
  slug: string;
  title: string;
  city: string;
  type: string;
  listingType: string;
  status: string;
  featured: boolean;
  price: string; // preformatted
  image: string;
  features: number;
  updatedAt: string;
};

const STATUSES = ["DRAFT", "AVAILABLE", "RESERVED", "SOLD"];
const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-sand-200 text-sand-800 dark:bg-sand-800 dark:text-sand-200",
  AVAILABLE: "bg-emerald-600 text-white",
  RESERVED: "bg-amber-500 text-white",
  SOLD: "bg-sand-900 text-sand-50 dark:bg-sand-100 dark:text-sand-900",
};

function Row({ p, canDelete }: { p: PropertyRow; canDelete: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState(p.status);
  const [featured, setFeatured] = useState(p.featured);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: { status?: string; featured?: boolean }, key: string, revert: () => void) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(`/api/admin/properties/${p.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error ?? "Could not save.");
      router.refresh();
    } catch (e) {
      revert();
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!confirm(`Delete “${p.title}”? This cannot be undone.`)) return;
    setBusy("delete");
    const res = await fetch(`/api/properties/${p.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else {
      setBusy(null);
      setError("Could not delete.");
    }
  }

  return (
    <tr className="border-t border-sand-200 align-middle dark:border-sand-800">
      <td className="px-4 py-3">
        <div className="flex items-center gap-4">
          <div className="relative h-14 w-20 shrink-0 overflow-hidden bg-sand-200 dark:bg-sand-800">
            {p.image && <Image src={p.image} alt="" fill sizes="80px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            <Link href={`/admin/properties/${p.id}/edit`} className="block truncate font-medium text-sand-900 hover:underline dark:text-sand-100">{p.title}</Link>
            <p className="truncate text-xs text-sand-500 dark:text-sand-400">{p.city} · {p.type.toLowerCase()} · {p.listingType === "RENT" ? "rent" : "sale"}</p>
            {error && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{error}</p>}
          </div>
        </div>
      </td>
      <td className="hidden px-4 py-3 text-sm text-sand-900 dark:text-sand-100 md:table-cell">{p.price}</td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <span className={cn("text-xs", p.features === 0 ? "text-amber-700 dark:text-amber-400" : "text-sand-600 dark:text-sand-300")}>
          {p.features === 0 ? "No search features" : `${p.features} features`}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className={cn("hidden rounded-full px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.16em] sm:inline-block", STATUS_STYLE[status])}>{status}</span>
          <select
            aria-label={`Status of ${p.title}`}
            value={status}
            disabled={busy === "status"}
            onChange={(e) => {
              const prev = status;
              setStatus(e.target.value);
              patch({ status: e.target.value }, "status", () => setStatus(prev));
            }}
            className="h-9 border border-sand-300 bg-transparent px-2 text-xs text-sand-800 dark:border-sand-700 dark:bg-sand-900 dark:text-sand-200"
          >
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {busy === "status" && <Spinner size={13} />}
        </div>
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          aria-pressed={featured}
          aria-label={featured ? "Remove from homepage" : "Feature on homepage"}
          title={featured ? "Featured on the homepage" : "Feature on the homepage"}
          disabled={busy === "featured"}
          onClick={() => {
            const prev = featured;
            setFeatured(!prev);
            patch({ featured: !prev }, "featured", () => setFeatured(prev));
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-sand-200 dark:hover:bg-sand-800"
        >
          {busy === "featured" ? <Spinner size={14} /> : <Star size={17} className={featured ? "fill-amber-400 text-amber-500" : "text-sand-400"} />}
        </button>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          <Link href={`/properties/${p.slug}`} target="_blank" aria-label="View on website" title="View on website" className="flex h-9 w-9 items-center justify-center text-sand-600 hover:text-sand-900 dark:text-sand-300 dark:hover:text-sand-100"><ExternalLink size={16} /></Link>
          <Link href={`/admin/properties/${p.id}/edit`} aria-label="Edit" title="Edit" className="flex h-9 w-9 items-center justify-center text-sand-600 hover:text-sand-900 dark:text-sand-300 dark:hover:text-sand-100"><Pencil size={16} /></Link>
          {canDelete && (
            <button type="button" onClick={remove} disabled={busy === "delete"} aria-label="Delete" title="Delete" className="flex h-9 w-9 items-center justify-center text-red-700 hover:text-red-900 disabled:opacity-50 dark:text-red-400">
              {busy === "delete" ? <Spinner size={14} /> : <Trash2 size={16} />}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function PropertiesManager({ rows, canDelete }: { rows: PropertyRow[]; canDelete: boolean }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [kind, setKind] = useState("ALL");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (status === "ALL" || r.status === status) &&
        (kind === "ALL" || r.listingType === kind) &&
        (!needle || [r.title, r.city, r.type, r.slug].some((v) => v.toLowerCase().includes(needle)))
    );
  }, [rows, q, status, kind]);

  const select = "h-10 border border-sand-300 bg-transparent px-3 text-sm text-sand-800 dark:border-sand-700 dark:bg-sand-900 dark:text-sand-200";

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sand-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, city, type…" aria-label="Search properties" className="h-10 w-full border border-sand-300 bg-transparent pl-9 pr-3 text-sm text-sand-900 placeholder:text-sand-400 focus:border-sand-600 focus:outline-none dark:border-sand-700 dark:text-sand-100" />
        </div>
        <div className="flex gap-3">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={select} aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className={select} aria-label="Filter by sale or rent">
            <option value="ALL">Sale &amp; rent</option>
            <option value="SALE">For sale</option>
            <option value="RENT">For rent</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-xs uppercase tracking-[0.2em] text-sand-500 dark:text-sand-400">{shown.length} of {rows.length} properties</p>

      <div className="mt-3 overflow-x-auto border border-sand-200 bg-white/60 dark:border-sand-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-sand-100 dark:bg-sand-800/60">
            <tr className="text-left">
              <th className="px-4 py-3 eyebrow">Property</th>
              <th className="hidden px-4 py-3 eyebrow md:table-cell">Price</th>
              <th className="hidden px-4 py-3 eyebrow lg:table-cell">Search</th>
              <th className="px-4 py-3 eyebrow">Status</th>
              <th className="px-4 py-3 eyebrow" title="Featured on homepage">Home</th>
              <th className="px-4 py-3 eyebrow text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => <Row key={p.id} p={p} canDelete={canDelete} />)}
            {shown.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-14 text-center italic text-sand-600 dark:text-sand-400">{rows.length === 0 ? "No properties yet." : "Nothing matches these filters."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
