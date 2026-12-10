import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/config";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <Link href="/dpvm/register" aria-label="MyNautra DPVM registration">
          <Image src="/images/logo.png" alt="MyNautra" width={764} height={204} className="h-8 w-auto dark:hidden" priority />
          <Image src="/images/logo_white.png" alt="" width={649} height={149} className="hidden h-8 w-auto dark:block" priority />
        </Link>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-navy transition-colors hover:text-brand"
        >
          <Mail className="size-4" aria-hidden />
          <span className="hidden sm:inline">Need help?</span>
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t py-8 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 sm:flex-row sm:items-center sm:justify-between">
        <p>&copy; {new Date().getFullYear()} MyNautra. Built for the maritime workforce.</p>
        <p>
          Questions about your booking?{" "}
          <a className="font-medium text-brand underline-offset-4 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </footer>
  );
}
