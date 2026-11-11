"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, Building2, CalendarCheck, ExternalLink, Inbox, LayoutDashboard, LogOut, Mail, Menu, Search, Users, X,
} from "lucide-react";
import { Wordmark } from "@/components/shared/Wordmark";
import { cn } from "@/lib/utils";

type Counts = { inquiries: number; consultations: number; requests: number; submissions: number };

const GROUPS = [
  {
    title: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }],
  },
  {
    title: "Portfolio",
    items: [{ href: "/admin/properties", label: "Properties", icon: Building2 }],
  },
  {
    title: "Leads",
    items: [
      { href: "/admin/consultations", label: "Consultations", icon: CalendarCheck, badge: "consultations" as const },
      { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, badge: "inquiries" as const },
      { href: "/admin/requests", label: "Requests", icon: Search, badge: "requests" as const },
      { href: "/admin/listings", label: "Seller submissions", icon: Users, badge: "submissions" as const },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/admin/subscribers", label: "Newsletter", icon: Mail },
      { href: "/admin/activity", label: "Activity log", icon: Activity },
    ],
  },
];

function NavLink({
  href, label, icon: Icon, exact, count, onNavigate,
}: {
  href: string; label: string; icon: React.ComponentType<{ size?: number }>; exact?: boolean; count?: number; onNavigate: () => void;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors",
        active
          ? "bg-sand-900 text-sand-50 dark:bg-sand-100 dark:text-sand-900"
          : "text-sand-800 hover:bg-sand-200/70 dark:text-sand-200 dark:hover:bg-sand-800"
      )}
    >
      <Icon size={16} />
      <span className="flex-1 text-[0.72rem] uppercase tracking-[0.16em]">{label}</span>
      {!!count && (
        <span className={cn("min-w-5 rounded-full px-1.5 py-0.5 text-center text-[0.65rem] tabular-nums", active ? "bg-sand-50 text-sand-900 dark:bg-sand-900 dark:text-sand-50" : "bg-red-600 text-white")}>
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export function AdminShell({ email, counts, children }: { email: string; counts: Counts; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const totalNew = counts.inquiries + counts.consultations + counts.requests + counts.submissions;

  const sidebar = (
    <div className="flex h-full flex-col">
      <Wordmark subtitle />
      <nav className="mt-8 flex flex-1 flex-col gap-6 overflow-y-auto pr-1" aria-label="Admin">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="mb-2 px-3 text-[0.6rem] uppercase tracking-[0.28em] text-sand-500 dark:text-sand-400">{g.title}</p>
            <div className="flex flex-col gap-0.5">
              {g.items.map((it) => (
                <NavLink
                  key={it.href}
                  href={it.href}
                  label={it.label}
                  icon={it.icon}
                  exact={"exact" in it ? it.exact : undefined}
                  count={"badge" in it && it.badge ? counts[it.badge] : undefined}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-6 border-t border-sand-200 pt-5 dark:border-sand-800">
        <Link href="/" target="_blank" className="mb-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-sand-700 hover:text-sand-900 dark:text-sand-300 dark:hover:text-sand-100">
          <ExternalLink size={13} /> View website
        </Link>
        <p className="eyebrow">Signed in</p>
        <p className="mt-1.5 break-all text-sm text-sand-800 dark:text-sand-200">{email}</p>
        <form action="/api/auth/logout" method="POST" className="mt-3">
          <button type="submit" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-sand-700 hover:text-sand-900 dark:text-sand-300 dark:hover:text-sand-100">
            <LogOut size={14} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-sand-50 dark:bg-sand-900 lg:grid lg:grid-cols-[280px_1fr]">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-sand-200 bg-sand-50/95 px-5 py-3 backdrop-blur dark:border-sand-800 dark:bg-sand-900/95 lg:hidden">
        <Wordmark subtitle={false} />
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="relative flex h-10 w-10 items-center justify-center text-sand-900 dark:text-sand-100">
          <Menu size={22} />
          {totalNew > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600" />}
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden border-r border-sand-200 p-7 dark:border-sand-800 lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[19rem] max-w-[85vw] overflow-y-auto bg-sand-50 p-6 shadow-2xl dark:bg-sand-900">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-4 top-4 text-sand-700 dark:text-sand-300">
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="min-w-0 p-5 sm:p-8 lg:p-12">{children}</main>
    </div>
  );
}
