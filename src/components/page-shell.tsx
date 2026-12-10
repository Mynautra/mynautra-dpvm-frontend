import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The page frame: the site's soft cyan wash, a headline with one accented phrase, then the content. */
export function PageShell({ title, accent, lead, width = "max-w-3xl", children }: {
  title: string;
  accent?: string;
  lead?: ReactNode;
  width?: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-gradient-to-br from-tint via-background to-background">
      <div className={cn("mx-auto w-full px-5 pb-16 pt-10 sm:pt-14", width)}>
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            {title} {accent && <span className="text-primary">{accent}</span>}
          </h1>
          {lead && <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">{lead}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
