import { SiteFooter, SiteHeader } from "@/components/site-chrome";

/** Student pages: the light chart-grid backdrop, the header and the footer. */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]">
        <div className="chart-grid absolute inset-0" />
        <div className="absolute left-1/2 top-[-220px] h-[460px] w-[900px] -translate-x-1/2 rounded-full bg-brand/15 blur-[110px]" />
      </div>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
