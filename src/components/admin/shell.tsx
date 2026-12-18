"use client";

import {
  BellRing, CalendarRange, ChevronDown, CreditCard, LayoutDashboard, Loader2, LogOut, Menu, School, ShieldAlert, SlidersHorizontal, Users, X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { StatusPanel } from "@/components/link-states";
import { Button } from "@/components/ui/button";
import { adminApi, initials, type Profile, type Stuck } from "@/lib/admin";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", label: "Bookings", Icon: Users },
  { href: "/admin/payments", label: "Payments", Icon: CreditCard },
  { href: "/admin/intakes", label: "Course months", Icon: CalendarRange },
  { href: "/admin/gateways", label: "Fees & gateways", Icon: SlidersHorizontal },
  { href: "/admin/settings", label: "School emails", Icon: School },
  { href: "/admin/attention", label: "Needs attention", Icon: BellRing, attention: true },
];

const AttentionCtx = createContext<{ count: number; refresh: () => void }>({ count: 0, refresh: () => {} });
export const useAttention = () => useContext(AttentionCtx);

export function stuckCount(s: Stuck | null) {
  if (!s) return 0;
  return s.paymentEmailsNotSent.length + s.confirmationEmailsNotSent.length + s.deliveries.length + s.filesWaitingForScan.length + s.cleanButNeverScheduled.length + (s.changesRequested?.length ?? 0);
}

/** The console frame. Only a signed-in super admin gets past the gate. */
export function AdminShell({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [denied, setDenied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [attention, setAttention] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    adminApi<Profile>("GET", "/admin/profile").then((r) => {
      if (r.ok && r.data) {
        if (r.data.role !== "SUPER_ADMIN") setDenied(true);
        else setProfile(r.data);
      } else if (r.status === 403) setDenied(true);
      else if (r.status !== 401) setFailed(true);
    });
  }, []);

  const refreshAttention = () => adminApi<Stuck>("GET", "/stuck").then((r) => setAttention(stuckCount(r.data)));
  useEffect(() => {
    if (!profile) return;
    refreshAttention();
    const t = setInterval(refreshAttention, 60_000);
    return () => clearInterval(t);
  }, [profile]);

  useEffect(() => setNavOpen(false), [pathname]);

  if (denied) {
    return (
      <Centered>
        <div className="w-full"><StatusPanel icon={<ShieldAlert aria-hidden />} tone="bg-danger-50 text-danger" title="Super admins only"
          action={<SignOutButton variant="outline" />}>
          This account cannot manage DPVM bookings. Sign in with a super admin account.
        </StatusPanel></div>
      </Centered>
    );
  }
  if (failed) {
    return (
      <Centered>
        <div className="w-full"><StatusPanel icon={<ShieldAlert aria-hidden />} tone="bg-danger-50 text-danger" title="We could not load the console"
          action={<Button variant="outline" onClick={() => location.reload()}>Try again</Button>}>
          The server did not answer. Try again in a moment.
        </StatusPanel></div>
      </Centered>
    );
  }
  if (!profile) {
    return <Centered><Loader2 className="size-6 animate-spin text-brand-600" aria-label="Loading" /></Centered>;
  }

  const name = `${profile.firstName} ${profile.lastName}`.trim();

  return (
    <AttentionCtx.Provider value={{ count: attention, refresh: refreshAttention }}>
      <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-border bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          navOpen ? "translate-x-0 shadow-lift" : "-translate-x-full",
        )}>
          <div className="flex h-[72px] items-center justify-between border-b border-border px-5">
            <Link href="/admin" className="flex items-center gap-2.5">
              <Image src="/images/logo.png" alt="MyNautra" width={764} height={204} className="h-8 w-auto" priority />
              <span className="rounded-md bg-navy px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-white">DPVM</span>
            </Link>
            <button type="button" className="rounded-lg p-1.5 text-muted-foreground hover:bg-navy/5 lg:hidden" onClick={() => setNavOpen(false)} aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Console">
            <p className="px-3 pb-2 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">Console</p>
            {NAV.map((n) => {
              const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={cn("relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                    active ? "bg-brand-50 text-navy" : "text-ink-soft hover:bg-navy/[0.04] hover:text-navy")}>
                  {active && <span className="absolute -left-3 top-2 h-6 w-1 rounded-r-full bg-brand-600" aria-hidden />}
                  <n.Icon className={cn("size-[18px]", active ? "text-brand-700" : "text-muted-foreground")} aria-hidden />
                  <span className="flex-1">{n.label}</span>
                  {n.attention && attention > 0 && (
                    <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{attention}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-4 text-xs text-muted-foreground">
            DPVM course administration
          </div>
        </aside>
        {navOpen && <div className="fixed inset-0 z-30 bg-navy/30 backdrop-blur-[1px] lg:hidden" onClick={() => setNavOpen(false)} aria-hidden />}

        {/* Main */}
        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-8">
            <button type="button" className="rounded-lg p-2 text-ink-soft hover:bg-navy/5 lg:hidden" onClick={() => setNavOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </button>
            <div className="hidden text-sm text-muted-foreground lg:block">Signed in as super admin</div>
            <UserMenu name={name} email={profile.email} />
          </header>
          <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-8 sm:py-9">{children}</main>
        </div>
      </div>
    </AttentionCtx.Provider>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="grid min-h-dvh place-items-center bg-background p-5"><div className="flex w-full max-w-md justify-center">{children}</div></div>;
}

function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-navy/[0.04]">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-600 to-blue text-xs font-bold text-white">{initials(name || email)}</span>
        <span className="hidden text-left sm:block">
          <span className="block text-[13px] font-semibold leading-tight text-navy">{name || "Admin"}</span>
          <span className="block text-[11.5px] leading-tight text-muted-foreground">{email}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 animate-fade rounded-xl border border-border bg-surface p-1.5 shadow-lift">
          <div className="px-3 py-2 sm:hidden">
            <p className="text-sm font-semibold text-navy">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <SignOutButton variant="ghost" className="w-full justify-start" />
        </div>
      )}
    </div>
  );
}

function SignOutButton({ variant, className }: { variant: "ghost" | "outline"; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button variant={variant} className={className} loading={busy} onClick={async () => {
      setBusy(true);
      await api("POST", "/auth/logout", { body: {} });
      router.replace("/admin/login");
    }}>
      {!busy && <LogOut />} Sign out
    </Button>
  );
}

/** A page's title row: title, a line under it, and actions on the right. */
export function PageHeader({ title, description, actions, back }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-7 animate-fade">
      {back && <div className="mb-3">{back}</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[1.65rem] font-bold leading-tight sm:text-[1.85rem]">{title}</h1>
          {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
