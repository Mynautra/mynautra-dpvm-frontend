import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "brand" | "blue" | "success" | "warning" | "danger" | "violet";

const tones: Record<Tone, { box: string; dot: string }> = {
  neutral: { box: "bg-navy/[0.06] text-ink-soft", dot: "bg-muted-foreground" },
  brand: { box: "bg-brand-50 text-brand-700", dot: "bg-brand-600" },
  blue: { box: "bg-blue-50 text-blue", dot: "bg-blue" },
  success: { box: "bg-success-50 text-success", dot: "bg-success" },
  warning: { box: "bg-warning-50 text-warning", dot: "bg-warning" },
  danger: { box: "bg-danger-50 text-danger", dot: "bg-danger" },
  violet: { box: "bg-violet-50 text-violet", dot: "bg-violet" },
};

export function Badge({ tone = "neutral", dot = true, children, className }: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const t = tones[tone];
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold", t.box, className)}>
      {dot && <span className={cn("size-1.5 rounded-full", t.dot)} aria-hidden />}
      {children}
    </span>
  );
}
