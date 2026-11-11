import Link from "next/link";
import { ArrowUpRight, Building2, CalendarCheck, Inbox, Mail, Plus, Search, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { timeAgo } from "@/lib/admin-leads";
import { cleanFeatures } from "@/lib/features";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

type Feed = { id: string; kind: string; label: string; name: string; summary: string; status: string; at: Date; href: string };

async function load() {
  const since = new Date(Date.now() - 14 * DAY);
  const [props, inq, con, req, sub, news, newsAll] = await Promise.all([
    prisma.property.findMany({ select: { status: true, featured: true, listingType: true, features: true } }),
    prisma.inquiry.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, message: true, status: true, createdAt: true } }),
    prisma.consultationRequest.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, date: true, status: true, createdAt: true } }),
    prisma.propertyRequest.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, listingType: true, city: true, status: true, createdAt: true } }),
    prisma.listingSubmission.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, listingType: true, city: true, status: true, createdAt: true } }),
    prisma.newsletterSignup.count({ where: { createdAt: { gte: since } } }),
    prisma.newsletterSignup.count(),
  ]);
  const [newInq, newCon, newReq, newSub] = await Promise.all([
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.consultationRequest.count({ where: { status: "NEW" } }),
    prisma.propertyRequest.count({ where: { status: "NEW" } }),
    prisma.listingSubmission.count({ where: { status: "NEW" } }),
  ]);

  const feed: Feed[] = [
    ...inq.map((r) => ({ id: r.id, kind: "inquiries", label: "Inquiry", name: r.name, summary: r.message.slice(0, 90), status: r.status, at: r.createdAt, href: "/admin/inquiries" })),
    ...con.map((r) => ({ id: r.id, kind: "consultations", label: "Consultation", name: r.name, summary: r.date ? `Wants ${r.date}` : "Appointment request", status: r.status, at: r.createdAt, href: "/admin/consultations" })),
    ...req.map((r) => ({ id: r.id, kind: "requests", label: "Request", name: r.name, summary: `${r.listingType === "RENT" ? "Rent" : "Buy"}${r.city ? ` · ${r.city}` : ""}`, status: r.status, at: r.createdAt, href: "/admin/requests" })),
    ...sub.map((r) => ({ id: r.id, kind: "submissions", label: "Seller", name: r.name, summary: `${r.listingType === "RENT" ? "To rent" : "To sell"} · ${r.city}`, status: r.status, at: r.createdAt, href: "/admin/listings" })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  // leads per day, last 14 days (oldest first)
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * DAY));
  const perDay = new Map(days.map((d) => [dayKey(d), 0]));
  for (const f of feed) {
    const k = dayKey(f.at);
    if (perDay.has(k)) perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  const series = days.map((d) => ({ day: d, n: perDay.get(dayKey(d)) ?? 0 }));
  const last7 = feed.filter((f) => f.at.getTime() > Date.now() - 7 * DAY).length;
  const prev7 = feed.length - last7;

  const count = (fn: (p: (typeof props)[number]) => boolean) => props.filter(fn).length;
  return {
    feed,
    series,
    last7,
    prev7,
    news,
    newsAll,
    attention: { newInq, newCon, newReq, newSub },
    props: {
      total: props.length,
      available: count((p) => p.status === "AVAILABLE"),
      draft: count((p) => p.status === "DRAFT"),
      reserved: count((p) => p.status === "RESERVED"),
      sold: count((p) => p.status === "SOLD"),
      featured: count((p) => p.featured),
      sale: count((p) => p.listingType === "SALE"),
      rent: count((p) => p.listingType === "RENT"),
      noFeatures: count((p) => {
        try { return cleanFeatures(JSON.parse(p.features)).length === 0; } catch { return true; }
      }),
    },
  };
}

export default async function AdminDashboardPage() {
  const session = await getSession();
  let data: Awaited<ReturnType<typeof load>> | null = null;
  try {
    data = await load();
  } catch {
    /* database unavailable */
  }

  if (!data) {
    return (
      <div>
        <AdminHeader eyebrow="Overview" title="Dashboard." />
        <div role="alert" className="border border-red-300 bg-red-50 p-6 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          The database is not reachable, so figures can&apos;t be shown. Start MySQL (XAMPP) and reload this page.
        </div>
      </div>
    );
  }

  const { attention: a, props: p } = data;
  const todo = [
    { n: a.newCon, label: "new consultation requests", href: "/admin/consultations", icon: CalendarCheck },
    { n: a.newInq, label: "new inquiries", href: "/admin/inquiries", icon: Inbox },
    { n: a.newReq, label: "new property requests", href: "/admin/requests", icon: Search },
    { n: a.newSub, label: "new seller submissions", href: "/admin/listings", icon: Users },
  ];
  const totalTodo = todo.reduce((s, t) => s + t.n, 0);
  const max = Math.max(1, ...data.series.map((s) => s.n));
  const delta = data.last7 - data.prev7;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const kpis = [
    { label: "Available", value: p.available, sub: `${p.total} in total`, href: "/admin/properties" },
    { label: "Drafts", value: p.draft, sub: "hidden from the site", href: "/admin/properties" },
    { label: "Featured on home", value: p.featured, sub: "ideal: 3", href: "/admin/properties" },
    { label: "Leads this week", value: data.last7, sub: delta === 0 ? "same as last week" : `${delta > 0 ? "+" : ""}${delta} vs last week`, href: "#feed" },
    { label: "Newsletter", value: data.newsAll, sub: `+${data.news} in 14 days`, href: "/admin/subscribers" },
  ];

  return (
    <div>
      <AdminHeader
        eyebrow="Overview"
        title={`${greet}.`}
        description={totalTodo > 0 ? `You have ${totalTodo} new ${totalTodo === 1 ? "item" : "items"} waiting for a reply.` : "Everything is answered. Nothing is waiting for you."}
        action={
          <div className="flex gap-3">
            <Link href="/admin/properties/new" className="inline-flex items-center gap-2 bg-sand-900 px-5 py-3 text-xs uppercase tracking-[0.2em] text-sand-50 hover:bg-sand-800 dark:bg-sand-100 dark:text-sand-900">
              <Plus size={15} /> New property
            </Link>
            <Link href="/" target="_blank" className="inline-flex items-center gap-2 border border-sand-300 px-5 py-3 text-xs uppercase tracking-[0.2em] text-sand-800 hover:border-sand-900 dark:border-sand-700 dark:text-sand-200">
              Website <ArrowUpRight size={14} />
            </Link>
          </div>
        }
      />

      {/* Needs attention */}
      <section aria-label="Needs attention" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {todo.map(({ n, label, href, icon: Icon }) => (
          <Link key={label} href={href} className={`group flex items-center gap-4 border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md ${n > 0 ? "border-red-300 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30" : "border-sand-200 bg-white/50 dark:border-sand-800 dark:bg-white/[0.03]"}`}>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${n > 0 ? "bg-red-600 text-white" : "bg-sand-200 text-sand-600 dark:bg-sand-800 dark:text-sand-300"}`}><Icon size={20} /></span>
            <span>
              <span className="block font-display text-3xl leading-none text-sand-900 dark:text-sand-100">{n}</span>
              <span className="mt-1 block text-xs text-sand-600 dark:text-sand-400">{label}</span>
            </span>
          </Link>
        ))}
      </section>

      {/* KPIs */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="border border-sand-200 bg-white/50 p-5 transition-colors hover:border-sand-500 dark:border-sand-800 dark:bg-white/[0.03]">
            <p className="eyebrow">{k.label}</p>
            <p className="mt-2 font-display text-4xl text-sand-900 dark:text-sand-100">{k.value}</p>
            <p className="mt-1 text-xs text-sand-500 dark:text-sand-400">{k.sub}</p>
          </Link>
        ))}
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* Leads chart */}
        <section className="border border-sand-200 bg-white/50 p-6 dark:border-sand-800 dark:bg-white/[0.03]">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl text-sand-900 dark:text-sand-100">Leads, last 14 days</h2>
            <p className="text-xs text-sand-500 dark:text-sand-400">{data.feed.length} total</p>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5" role="img" aria-label={`Leads per day over the last 14 days: ${data.series.map((s) => s.n).join(", ")}`}>
            {data.series.map((s) => (
              <div key={s.day.toISOString()} className="group relative flex h-full flex-1 flex-col justify-end" title={`${s.day.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${s.n}`}>
                <span className="mb-1 text-center text-[0.6rem] tabular-nums text-sand-500 opacity-0 transition-opacity group-hover:opacity-100">{s.n}</span>
                <div className={`w-full rounded-t-sm transition-all ${s.n ? "bg-sand-900 group-hover:bg-sand-600 dark:bg-sand-100 dark:group-hover:bg-sand-300" : "bg-sand-200 dark:bg-sand-800"}`} style={{ height: `${s.n ? Math.max(8, (s.n / max) * 100) : 3}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[0.65rem] text-sand-500 dark:text-sand-400">
            <span>{data.series[0].day.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
            <span>Today</span>
          </div>
        </section>

        {/* Portfolio health */}
        <section className="border border-sand-200 bg-white/50 p-6 dark:border-sand-800 dark:bg-white/[0.03]">
          <h2 className="font-display text-2xl text-sand-900 dark:text-sand-100">Portfolio</h2>
          <div className="mt-5">
            <div className="flex h-3 overflow-hidden rounded-full bg-sand-200 dark:bg-sand-800" role="img" aria-label={`${p.sale} for sale, ${p.rent} for rent`}>
              <div className="bg-sand-900 dark:bg-sand-100" style={{ width: `${p.total ? (p.sale / p.total) * 100 : 0}%` }} />
              <div className="bg-sand-500" style={{ width: `${p.total ? (p.rent / p.total) * 100 : 0}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-sand-600 dark:text-sand-400">
              <span>● {p.sale} for sale</span>
              <span>● {p.rent} for rent</span>
            </div>
          </div>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              ["Reserved", p.reserved],
              ["Sold", p.sold],
            ].map(([l, v]) => (
              <li key={l as string} className="flex justify-between border-b border-sand-200 pb-2 dark:border-sand-800"><span className="text-sand-700 dark:text-sand-300">{l}</span><span className="text-sand-900 dark:text-sand-100">{v}</span></li>
            ))}
          </ul>
          {p.noFeatures > 0 && (
            <Link href="/admin/properties" className="mt-5 block border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <Building2 size={15} className="mb-1 inline" /> {p.noFeatures} {p.noFeatures === 1 ? "property has" : "properties have"} no search features, so visitors can&apos;t find {p.noFeatures === 1 ? "it" : "them"} with the pool / pets / furnished filters.
            </Link>
          )}
          {p.featured !== 3 && (
            <p className="mt-4 text-xs text-sand-500 dark:text-sand-400">The homepage shows up to 3 featured properties; you have {p.featured}.</p>
          )}
        </section>
      </div>

      {/* Recent leads */}
      <section id="feed" className="mt-8 border border-sand-200 bg-white/50 dark:border-sand-800 dark:bg-white/[0.03]">
        <div className="flex items-center justify-between border-b border-sand-200 px-6 py-4 dark:border-sand-800">
          <h2 className="font-display text-2xl text-sand-900 dark:text-sand-100">Latest leads</h2>
          <Link href="/admin/subscribers" className="inline-flex items-center gap-2 text-xs text-sand-600 hover:text-sand-900 dark:text-sand-400"><Mail size={13} /> {data.newsAll} subscribers</Link>
        </div>
        <ul>
          {data.feed.slice(0, 8).map((f) => (
            <li key={f.kind + f.id} className="border-b border-sand-200 last:border-0 dark:border-sand-800">
              <Link href={f.href} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-sand-100/70 dark:hover:bg-sand-800/40">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${f.status === "NEW" ? "bg-red-600" : "bg-sand-300 dark:bg-sand-700"}`} aria-label={f.status} />
                <span className="w-24 shrink-0 text-[0.65rem] uppercase tracking-[0.16em] text-sand-500 dark:text-sand-400">{f.label}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sand-900 dark:text-sand-100">{f.name}</span>
                  <span className="block truncate text-xs text-sand-500 dark:text-sand-400">{f.summary}</span>
                </span>
                <span className="shrink-0 text-xs text-sand-500 dark:text-sand-400">{timeAgo(f.at)}</span>
              </Link>
            </li>
          ))}
          {data.feed.length === 0 && <li className="px-6 py-12 text-center italic text-sand-600 dark:text-sand-400">No leads in the last 14 days.</li>}
        </ul>
      </section>
      {session && <p className="mt-6 text-xs text-sand-500 dark:text-sand-400">Signed in as {session.email} ({session.role.toLowerCase()})</p>}
    </div>
  );
}
