import type { ReactNode } from "react";

export function AdminHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-sand-900 dark:text-sand-100 sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-sand-700 dark:text-sand-300">{description}</p>}
      </div>
      {action}
    </div>
  );
}
