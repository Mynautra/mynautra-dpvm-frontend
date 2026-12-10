import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function Table({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="[&_th]:sticky [&_th]:top-0">{children}</thead>;
}

export function Th({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn("whitespace-nowrap border-b border-border bg-surface-2 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground first:pl-6 last:pr-6", className)}
      {...props}
    />
  );
}

export function Tr({ className, onClick, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      onClick={onClick}
      className={cn("group transition-colors [&:last-child>td]:border-b-0", onClick && "cursor-pointer hover:bg-brand-50/40", className)}
      {...props}
    />
  );
}

export function Td({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-b border-border px-4 py-3 align-middle first:pl-6 last:pr-6", className)} {...props} />;
}

export function TableSkeleton({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }, (_, c) => (
            <Td key={c}><Skeleton className={cn("h-4", c === 0 ? "w-40" : "w-20")} /></Td>
          ))}
        </tr>
      ))}
    </>
  );
}

export type PageInfo = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export function Pagination({ info, onPage }: { info: PageInfo | null; onPage: (p: number) => void }) {
  if (!info || info.totalItems === 0) return null;
  const from = (info.page - 1) * info.limit + 1;
  const to = Math.min(info.page * info.limit, info.totalItems);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-3 text-sm text-muted-foreground">
      <p className="num">
        <span className="font-semibold text-foreground">{from}–{to}</span> of {info.totalItems.toLocaleString("en-GB")}
      </p>
      <div className="flex items-center gap-1.5">
        <span className="num mr-2 hidden sm:inline">Page {info.page} of {Math.max(info.totalPages, 1)}</span>
        <Button variant="outline" size="icon" className="size-8" disabled={!info.hasPrev} onClick={() => onPage(info.page - 1)} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="icon" className="size-8" disabled={!info.hasNext} onClick={() => onPage(info.page + 1)} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
