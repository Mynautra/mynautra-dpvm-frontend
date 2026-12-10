"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A modal on the native <dialog>: focus trap, Escape and the backdrop come from the browser.
 * `side` turns it into a panel that slides in from the right, for longer forms.
 */
export function Dialog({ open, onClose, title, description, icon, side, footer, children, className }: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  side?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-lift",
        side ? "sheet mr-0 h-dvh max-h-dvh w-full max-w-xl rounded-none rounded-l-2xl" : "max-w-lg",
        className,
      )}
    >
      {open && (
        <div className={cn("flex flex-col", side ? "h-full" : "max-h-[calc(100dvh-2rem)]")}>
          <div className="flex items-start gap-3 border-b border-border px-6 py-5">
            {icon && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 [&_svg]:size-[18px]">{icon}</span>}
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold leading-tight">{title}</h2>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 rounded-lg p-1.5 text-muted-foreground hover:bg-navy/5 hover:text-foreground">
              <X className="size-[18px]" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border bg-surface-2 px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
