"use client";

import { CreditCard, FlaskConical, Landmark, Radio, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { LoadError } from "@/components/admin/parts";
import { PageHeader } from "@/components/admin/shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { adminApi, dateTime, money, useAdminData, type GatewaySetting } from "@/lib/admin";
import { cn } from "@/lib/utils";

const META = {
  STRIPE: { name: "Stripe", blurb: "Cards worldwide", Icon: CreditCard, tint: "bg-violet-50 text-violet" },
  PAYSTACK: { name: "Paystack", blurb: "Card, bank transfer and USSD in naira", Icon: Landmark, tint: "bg-blue-50 text-blue" },
};

export function GatewaysView() {
  const list = useAdminData<GatewaySetting[]>("/gateways");
  return (
    <>
      <PageHeader title="Fees & gateways" description="The course fee for each payment provider, and whether students are offered it." />
      <LoadError result={list.result} onRetry={list.reload} />
      <div className="grid gap-6 lg:grid-cols-2">
        {list.loading ? [0, 1].map((i) => <Skeleton key={i} className="h-[420px] rounded-2xl" />)
          : list.data?.map((g) => <GatewayCard key={g.gateway} g={g} onSaved={list.reload} />)}
      </div>
    </>
  );
}

function GatewayCard({ g, onSaved }: { g: GatewaySetting; onSaved: () => void }) {
  const toast = useToast();
  const m = META[g.gateway];
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAmount(g.amountMinor ? (g.amountMinor / 100).toFixed(2) : "");
    setCurrency(g.currency ?? g.platform.currencies[0] ?? "");
    setActive(g.isActive);
  }, [g]);

  const minor = Math.round(Number(amount.replace(/[^0-9.]/g, "")) * 100);
  const dirty = minor !== (g.amountMinor ?? 0) || currency !== (g.currency ?? "") || active !== g.isActive;

  async function save() {
    if (!minor || minor < 1) return setError("Enter the course fee.");
    setBusy(true);
    setError(null);
    const r = await adminApi("PUT", `/gateways/${g.gateway}`, { amountMinor: minor, currency, isActive: active });
    setBusy(false);
    if (!r.ok) return setError(Object.values(r.fieldErrors)[0] ?? r.message);
    toast({ kind: "success", title: `${m.name} saved`, body: r.message });
    onSaved();
  }

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-start gap-4 border-b border-border p-6">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl", m.tint)}><m.Icon className="size-6" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{m.name}</h2>
            {g.platform.mode === "test"
              ? <Badge tone="warning" dot={false}><FlaskConical className="size-3" aria-hidden /> Test mode</Badge>
              : <Badge tone="success" dot={false}><Radio className="size-3" aria-hidden /> Live</Badge>}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{m.blurb}</p>
        </div>
        {g.offeredToStudents ? <Badge tone="success">Offered</Badge> : <Badge tone="neutral">Not offered</Badge>}
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border-b border-border text-center">
        <Fact label="Current fee" value={g.amountMinor ? money(g.amountMinor, g.currency) : "Not set"} />
        <Fact label="Currencies" value={g.platform.currencies.join(", ") || "—"} />
        <Fact label="Refunds" value={g.platform.refunds ? "Supported" : "Manual"} icon={<Undo2 className="size-3.5" aria-hidden />} />
      </div>

      <div className="flex-1 space-y-5 p-6">
        {!g.platform.enabled && (
          <Alert variant="warning" title="Turned off for the platform">This provider is switched off in the server settings, so students cannot use it.</Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field id={`${g.gateway}-amount`} label="Course fee" required>
            <Input id={`${g.gateway}-amount`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="250.00" />
          </Field>
          <Field id={`${g.gateway}-currency`} label="Currency" required>
            <Select id={`${g.gateway}-currency`} value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {g.platform.currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-surface-2 p-4">
          <span>
            <span className="block text-sm font-semibold text-navy">Offer to students</span>
            <span className="block text-[13px] text-muted-foreground">Students see this option on the payment page.</span>
          </span>
          <Toggle checked={active} onChange={setActive} label={`Offer ${m.name} to students`} />
        </label>
        {error && <Alert variant="error">{error}</Alert>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-2 px-6 py-4">
        <span className="text-[12.5px] text-muted-foreground">{g.updatedAt ? `Last changed ${dateTime(g.updatedAt)}` : "Never set up"}</span>
        <Button onClick={save} loading={busy} disabled={!dirty}>Save</Button>
      </div>
    </Card>
  );
}

function Fact({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="px-3 py-4">
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="num mt-1 flex items-center justify-center gap-1.5 text-sm font-semibold text-navy">{icon}{value}</p>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/30",
        checked ? "bg-brand-600" : "bg-border-strong")}>
      <span aria-hidden className={cn("pointer-events-none absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-5" : "translate-x-0")} />
    </button>
  );
}
