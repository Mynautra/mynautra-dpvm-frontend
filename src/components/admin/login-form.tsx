"use client";

import { ArrowRight, BadgeCheck, CalendarRange, CreditCard, Lock } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, PasswordInput } from "@/components/ui/input";
import { api } from "@/lib/api";

/** Super-admin sign-in. The API sets HttpOnly session cookies; nothing is stored by this page. */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError("Enter your email address and password.");
    setBusy(true);
    const r = await api<{ user: { role: string } }>("POST", "/auth/login", { body: { emailAddress: email.trim(), password } });
    if (!r.ok) {
      setBusy(false);
      return setError(r.status === 429 ? "Too many attempts. Please wait a few minutes." : r.message || "We could not sign you in.");
    }
    if (r.data?.user?.role !== "SUPER_ADMIN") {
      await api("POST", "/auth/logout", { body: {} });
      setBusy(false);
      return setError("This account cannot manage DPVM bookings. Use a super admin account.");
    }
    const next = params.get("next");
    router.replace(next && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin");
  }

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1fr_minmax(0,560px)]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-navy lg:block">
        <div aria-hidden className="absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] [background-size:44px_44px]" />
        <div aria-hidden className="absolute -left-40 top-1/3 size-[520px] rounded-full bg-brand/25 blur-[120px]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Image src="/images/logo_white.png" alt="MyNautra" width={649} height={149} className="h-11 w-auto self-start" priority />
          <div className="max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">DPVM console</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-[1.1] text-white">Every booking, payment and school send in one place.</h1>
            <ul className="mt-8 space-y-3 text-sm text-white/75">
              <li className="flex items-center gap-3"><CalendarRange className="size-4 text-brand" aria-hidden /> Open and close course months</li>
              <li className="flex items-center gap-3"><CreditCard className="size-4 text-brand" aria-hidden /> Track payments and issue refunds</li>
              <li className="flex items-center gap-3"><BadgeCheck className="size-4 text-brand" aria-hidden /> Check documents before they reach the school</li>
            </ul>
          </div>
          <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} MyNautra</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={submit} noValidate className="w-full max-w-sm animate-rise">
          <Image src="/images/logo.png" alt="MyNautra" width={764} height={204} className="mb-10 h-10 w-auto lg:hidden" priority />
          <span className="mb-5 grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Lock className="size-5" aria-hidden /></span>
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Super admins only. Use your MyNautra admin account.</p>
          <div className="mt-8 space-y-5">
            <Field id="email" label="Email address">
              <Input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </Field>
            <Field id="password" label="Password">
              <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {error && <Alert variant="error">{error}</Alert>}
            <Button type="submit" size="lg" className="w-full" loading={busy}>{busy ? "Signing in..." : <>Sign in <ArrowRight /></>}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
