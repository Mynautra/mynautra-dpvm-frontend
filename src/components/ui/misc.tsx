import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Nothing to show: an icon, a line and an optional action. */
export function EmptyState({ icon, title, body, action, className }: {
  icon: ReactNode;
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-6 py-14 text-center", className)}>
      <span className="mb-2 grid size-12 place-items-center rounded-2xl border border-border bg-surface-2 text-muted-foreground [&_svg]:size-5">{icon}</span>
      <p className="font-display text-base font-semibold text-navy">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A selectable tile, used as a radio. */
export function ChoiceCard({ name, value, checked, onChange, title, description, icon, aside, invalid }: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  aside?: ReactNode;
  invalid?: boolean;
}) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer items-center gap-3 rounded-xl border bg-surface px-3.5 py-3 transition-all sm:gap-3.5 sm:px-4 sm:py-3.5 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-brand/25",
        checked ? "border-brand-600 bg-brand-50/60 shadow-[0_0_0_1px_var(--brand-600)]" : "border-border-strong hover:border-navy/25 hover:shadow-soft",
        invalid && !checked && "border-danger/60",
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      {icon && (
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg transition-colors sm:size-10 [&_svg]:size-[18px] sm:[&_svg]:size-5", checked ? "bg-brand text-navy" : "bg-surface-2 text-ink-soft")}>{icon}</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-navy">{title}</span>
        {description && <span className="mt-0.5 block text-[13px] text-muted-foreground">{description}</span>}
      </span>
      {aside}
      <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition-all", checked ? "border-brand-600 bg-brand-600 text-white" : "border-border-strong bg-surface")}>
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
    </label>
  );
}

/** Tabs as a segmented control. */
export function Segmented<T extends string>({ value, onChange, items, className }: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: ReactNode; count?: number }[];
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("inline-flex max-w-full overflow-x-auto rounded-xl border border-border bg-surface-2 p-1", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition-all",
            value === it.value ? "bg-surface text-navy shadow-[var(--shadow-sm)] ring-1 ring-border" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {it.label}
          {it.count !== undefined && (
            <span className={cn("num rounded-full px-1.5 text-[11px]", value === it.value ? "bg-brand-50 text-brand-700" : "bg-navy/5")}>{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Label/value pairs, for detail panels. */
export function DescriptionList({ items, className }: { items: { label: string; value: ReactNode; wide?: boolean }[]; className?: string }) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {items.map((it) => (
        <div key={it.label} className={cn("min-w-0", it.wide && "sm:col-span-2")}>
          <dt className="text-xs font-medium text-muted-foreground">{it.label}</dt>
          <dd className="mt-0.5 break-words text-sm text-foreground">{it.value === null || it.value === undefined || it.value === "" ? <span className="text-muted-foreground/70">—</span> : it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
