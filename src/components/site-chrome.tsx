import Image from "next/image";
import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/config";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5">
        <Link href="/dpvm/register" aria-label="MyNautra DPVM registration" className="flex items-center gap-3">
          <Image src="/images/logo.png" alt="MyNautra" width={764} height={204} className="h-9 w-auto sm:h-10" priority />
          <span className="hidden h-6 w-px bg-border-strong sm:block" aria-hidden />
          <span className="hidden text-sm font-semibold tracking-wide text-ink-soft sm:block">DPVM registration</span>
        </Link>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-[13px] font-semibold text-navy shadow-[var(--shadow-sm)] transition-colors hover:border-brand-600 hover:text-brand-700"
        >
          <LifeBuoy className="size-4" aria-hidden />
          <span>Help</span>
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-surface/60 py-8 text-[13px] text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 sm:flex-row sm:items-center sm:justify-between">
        <p>&copy; {new Date().getFullYear()} MyNautra. Built for the maritime workforce.</p>
        <p>
          Questions about your booking?{" "}
          <a className="font-semibold text-blue underline-offset-4 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </footer>
  );
}
