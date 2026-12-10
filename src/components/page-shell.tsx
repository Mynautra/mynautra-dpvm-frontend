import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The student page frame: an eyebrow, a headline with one accented phrase, a lead, then the content. */
export function PageShell({ eyebrow = "DPVM course", title, accent, lead, width = "max-w-3xl", children }: {
  eyebrow?: string;
  title: string;
  accent?: string;
  lead?: ReactNode;
  width?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full px-5 pt-10 sm:pt-16", width)}>
      <div className="mb-9 animate-rise text-center">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-surface/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-700 shadow-[var(--shadow-sm)]">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden />
          {eyebrow}
        </p>
        <h1 className="text-[2rem] font-bold leading-[1.1] sm:text-[2.75rem]">
          {title} {accent && <span className="bg-gradient-to-r from-brand-600 to-blue bg-clip-text text-transparent">{accent}</span>}
        </h1>
        {lead && <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-relaxed text-muted-foreground">{lead}</p>}
      </div>
      <div className="animate-rise [animation-delay:80ms]">{children}</div>
    </div>
  );
}
