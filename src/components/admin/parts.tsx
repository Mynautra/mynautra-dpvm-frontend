"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BOOKING_STATUS, initials, statusOf, type BookingStatus } from "@/lib/admin";
import type { ApiResult } from "@/lib/api";
import { cn } from "@/lib/utils";

export function BookingBadge({ status }: { status: BookingStatus }) {
  const s = BOOKING_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function StatusBadge({ map, status }: { map: Record<string, { label: string; tone: Tone }>; status: string }) {
  const s = statusOf(map, status);
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** A person: initials avatar, name, email. */
export function Person({ name, email, className }: { name: string; email?: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">{initials(name)}</span>
      <span className="min-w-0">
        <span className="block truncate font-semibold text-navy">{name}</span>
        {email && <span className="block truncate text-[12.5px] text-muted-foreground">{email}</span>}
      </span>
    </div>
  );
}

/** A KPI tile. */
export function StatCard({ label, value, icon, foot, tone = "brand", loading }: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  foot?: ReactNode;
  tone?: "brand" | "blue" | "success" | "violet" | "warning";
  loading?: boolean;
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-700",
    blue: "bg-blue-50 text-blue",
    success: "bg-success-50 text-success",
    violet: "bg-violet-50 text-violet",
    warning: "bg-warning-50 text-warning",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid size-9 place-items-center rounded-lg [&_svg]:size-[18px]", tones[tone])}>{icon}</span>
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-24" /> : <p className="num mt-2 font-display text-[1.85rem] font-bold leading-none text-navy">{value}</p>}
      {foot && <div className="mt-3 text-[12.5px] text-muted-foreground">{foot}</div>}
    </Card>
  );
}

/** When a list or page failed to load. */
export function LoadError({ result, onRetry }: { result: ApiResult<unknown> | null; onRetry: () => void }) {
  if (!result || result.ok) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm">
      <span className="flex items-center gap-2 text-danger"><AlertCircle className="size-4" aria-hidden /> {result.message || "This could not be loaded."}</span>
      <Button variant="outline" size="sm" onClick={onRetry}><RefreshCw /> Retry</Button>
    </div>
  );
}

/**
 * An action that needs a written reason (3 to 500 characters, kept in the audit log).
 * `extra` adds fields above the reason; `run` returns the API result.
 */
export function ReasonDialog({ open, onClose, title, description, icon, confirmLabel, danger, extra, run, onDone, placeholder }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  extra?: ReactNode;
  placeholder?: string;
  run: (reason: string) => Promise<ApiResult<unknown> | null>;
  onDone: (r: ApiResult<unknown>) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setReason(""); setError(null); } }, [open]);

  async function confirm() {
    const t = reason.trim();
    if (t.length < 3) return setError("Write a reason of at least 3 characters.");
    setBusy(true);
    setError(null);
    const r = await run(t);
    setBusy(false);
    if (!r) return;
    if (!r.ok) return setError(Object.values(r.fieldErrors)[0] ?? r.message);
    onDone(r);
    onClose();
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} icon={icon}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>Keep as is</Button>
        <Button variant={danger ? "danger" : "primary"} onClick={confirm} loading={busy}>{confirmLabel}</Button>
      </>}>
      <div className="space-y-4">
        {extra}
        <Field id="reason" label="Reason" required hint="Saved in the booking's history. 3 to 500 characters.">
          <Textarea id="reason" value={reason} maxLength={500} rows={3} placeholder={placeholder} onChange={(e) => setReason(e.target.value)} />
        </Field>
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}

/** A simple yes/no confirmation for actions without a reason. */
export function ConfirmDialog({ open, onClose, title, description, icon, confirmLabel, run, onDone }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  confirmLabel: string;
  run: () => Promise<ApiResult<unknown>>;
  onDone: (r: ApiResult<unknown>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) setError(null); }, [open]);
  return (
    <Dialog open={open} onClose={onClose} title={title} icon={icon}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          const r = await run();
          setBusy(false);
          if (!r.ok) return setError(r.message);
          onDone(r);
          onClose();
        }}>{confirmLabel}</Button>
      </>}>
      <div className="space-y-4 text-sm text-ink-soft">
        {description}
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}
