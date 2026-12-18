"use client";

import { Hand, Mail, Plus, School, Timer, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LoadError } from "@/components/admin/parts";
import { PageHeader } from "@/components/admin/shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { ChoiceCard } from "@/components/ui/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { adminApi, dateTime, useAdminData, type SchoolSettings } from "@/lib/admin";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_CC = 5;
const MAX_DELAY_SECONDS = 7 * 24 * 3600;

type DelayUnit = "minutes" | "hours";
const UNIT_SECONDS: Record<DelayUnit, number> = { minutes: 60, hours: 3600 };

/** Whole hours when it divides evenly, otherwise minutes (seconds rounded up). */
function toAmount(seconds: number): { amount: string; unit: DelayUnit } {
  if (seconds >= 3600 && seconds % 3600 === 0) return { amount: String(seconds / 3600), unit: "hours" };
  return { amount: String(Math.ceil(seconds / 60)), unit: "minutes" };
}

/** "straight away", "30 minutes", "1 hour 30 minutes", "2 days". */
export function delayText(seconds: number): string {
  if (seconds <= 0) return "straight away";
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.ceil((seconds % 3600) / 60);
  return [d && unit(d, "day"), h && unit(h, "hour"), m && unit(m, "minute")].filter(Boolean).join(" ");
}

/** Where approved registrations go, and whether they go on their own. Every change is audited and the team is told. */
export function SchoolSettingsView() {
  const settings = useAdminData<SchoolSettings>("/school-settings");
  return (
    <>
      <PageHeader title="School emails" description="Where approved registrations are sent, and whether they go automatically or wait for you." />
      <LoadError result={settings.result} onRetry={settings.reload} />
      {settings.loading ? <Skeleton className="h-[520px] max-w-3xl rounded-2xl" />
        : settings.data && <SettingsForm s={settings.data} onSaved={settings.reload} />}
    </>
  );
}

function SettingsForm({ s, onSaved }: { s: SchoolSettings; onSaved: () => void }) {
  const toast = useToast();
  const [to, setTo] = useState("");
  const [cc, setCc] = useState<string[]>([]);
  const [mode, setMode] = useState<SchoolSettings["sendMode"]>("AUTO");
  const [useDefaultDelay, setUseDefaultDelay] = useState(true);
  const [amount, setAmount] = useState("0");
  const [unit, setUnit] = useState<DelayUnit>("minutes");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTo(s.emailTo ?? "");
    setCc(s.emailCc);
    setMode(s.sendMode);
    setUseDefaultDelay(!s.sendDelayCustom);
    const a = toAmount(s.sendDelaySeconds);
    setAmount(a.amount);
    setUnit(a.unit);
  }, [s]);

  /** null = the server's setting. NaN = not a valid number yet. */
  const delaySeconds: number | null = useDefaultDelay
    ? null
    : /^\d+$/.test(amount.trim()) ? Number(amount.trim()) * UNIT_SECONDS[unit] : NaN;
  const delayDirty = useDefaultDelay ? s.sendDelayCustom : !s.sendDelayCustom || delaySeconds !== s.sendDelaySeconds;

  function useServerDelay() {
    setUseDefaultDelay(true);
    const a = toAmount(s.defaultSendDelaySeconds);
    setAmount(a.amount);
    setUnit(a.unit);
    setErrors((x) => ({ ...x, delay: "" }));
  }

  const clean = (v: string) => v.trim().toLowerCase();
  const ccList = cc.map(clean).filter(Boolean);
  const dirty = clean(to) !== (s.emailTo ?? "") || mode !== s.sendMode || ccList.join(",") !== s.emailCc.join(",") || delayDirty;

  function check(): Record<string, string> {
    const out: Record<string, string> = {};
    const t = clean(to);
    if (!EMAIL.test(t)) out.to = "Enter the school's email address";
    const seen = new Set([t]);
    cc.forEach((c, i) => {
      const v = clean(c);
      if (!v) return;
      if (!EMAIL.test(v)) out[`cc${i}`] = "Enter a valid email address";
      else if (seen.has(v)) out[`cc${i}`] = "This address is already listed";
      seen.add(v);
    });
    if (delaySeconds !== null && (Number.isNaN(delaySeconds) || delaySeconds > MAX_DELAY_SECONDS))
      out.delay = Number.isNaN(delaySeconds) ? "Enter a whole number, 0 or more" : "The wait can be at most 7 days";
    return out;
  }

  async function save() {
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) return setError(found.delay && Object.keys(found).length === 1 ? "Please check the wait before sending." : "Please check the highlighted fields.");
    setBusy(true);
    setError(null);
    const r = await adminApi("PUT", "/school-settings", { emailTo: clean(to), emailCc: ccList, sendMode: mode, sendDelaySeconds: delaySeconds });
    setBusy(false);
    if (!r.ok) return setError(Object.values(r.fieldErrors)[0] ?? r.message);
    toast({ kind: "success", title: "School emails saved", body: "The other super admins have been told about the change." });
    onSaved();
  }

  return (
    <Card className="max-w-3xl overflow-hidden">
      <div className="flex items-start gap-4 border-b border-border p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><School className="size-6" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">DP Nautical admissions</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Each approved registration is emailed here with the signed form, the passport and the CoC.</p>
        </div>
        {s.source === "console" ? <Badge tone="brand">Set in the console</Badge> : <Badge tone="neutral">Server default</Badge>}
      </div>

      <div className="space-y-7 p-6">
        {s.source === "server" && (
          <Alert variant="info" title="Using the server's settings">
            Nothing has been saved here yet, so the addresses and send mode come from the server. Saving here takes over from them.
          </Alert>
        )}

        <section className="space-y-4">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Mail className="size-4 text-brand-700" aria-hidden /> Recipients</h3>
          <Field id="school-to" label="Send to" required error={errors.to} hint="The school's admissions address.">
            <Input id="school-to" type="email" autoComplete="off" value={to} aria-invalid={errors.to ? true : undefined}
              onChange={(e) => { setTo(e.target.value); setErrors((x) => ({ ...x, to: "" })); }} placeholder="admissions@school.example" />
          </Field>
          <div className="space-y-2">
            <p className="text-[13.5px] font-semibold text-navy">Copy to <span className="text-xs font-medium text-muted-foreground">Optional, up to {MAX_CC}</span></p>
            {cc.map((c, i) => (
              <div key={i}>
                <div className="flex gap-2">
                  <Input type="email" autoComplete="off" value={c} aria-label={`Copy address ${i + 1}`} aria-invalid={errors[`cc${i}`] ? true : undefined}
                    onChange={(e) => { setCc((l) => l.map((x, j) => (j === i ? e.target.value : x))); setErrors((x) => ({ ...x, [`cc${i}`]: "" })); }} />
                  <Button variant="ghost" size="icon" aria-label={`Remove copy address ${i + 1}`} onClick={() => setCc((l) => l.filter((_, j) => j !== i))}><X /></Button>
                </div>
                {errors[`cc${i}`] && <p className="mt-1 text-[13px] font-medium text-danger">{errors[`cc${i}`]}</p>}
              </div>
            ))}
            {cc.length < MAX_CC && (
              <Button variant="outline" size="sm" onClick={() => setCc((l) => [...l, ""])}><Plus /> Add a copy address</Button>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Timer className="size-4 text-brand-700" aria-hidden /> When it is sent</h3>
          <div role="radiogroup" aria-label="Send mode" className="grid gap-3 sm:grid-cols-2">
            <ChoiceCard name="sendMode" value="AUTO" checked={mode === "AUTO"} onChange={() => setMode("AUTO")} icon={<Timer />}
              title="Automatically" description="Sent on its own after the wait you set below. You can still hold it during that wait." />
            <ChoiceCard name="sendMode" value="MANUAL" checked={mode === "MANUAL"} onChange={() => setMode("MANUAL")} icon={<Hand />}
              title="When I press Send" description="Each approved registration waits on Needs attention until an admin presses Send to school." />
          </div>
          {mode === "AUTO" && (
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label htmlFor="send-delay" className="text-[13.5px] font-semibold text-navy">Wait before sending</label>
                {useDefaultDelay
                  ? <Badge tone="neutral">Server default</Badge>
                  : <button type="button" onClick={useServerDelay} className="text-[13px] font-medium text-brand-700 underline-offset-2 hover:underline">
                      Use the server default ({delayText(s.defaultSendDelaySeconds)})
                    </button>}
              </div>
              <div className="mt-2 flex max-w-sm gap-2">
                <Input id="send-delay" inputMode="numeric" value={amount} aria-invalid={errors.delay ? true : undefined}
                  aria-describedby="send-delay-hint" className="w-28"
                  onChange={(e) => { setAmount(e.target.value); setUseDefaultDelay(false); setErrors((x) => ({ ...x, delay: "" })); }} />
                <Select aria-label="Unit" value={unit} className="w-36"
                  onChange={(e) => { setUnit(e.target.value as DelayUnit); setUseDefaultDelay(false); setErrors((x) => ({ ...x, delay: "" })); }}>
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                </Select>
              </div>
              {errors.delay
                ? <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.delay}</p>
                : <p id="send-delay-hint" className="mt-1.5 text-[13px] text-muted-foreground">
                    {delaySeconds === null || Number.isNaN(delaySeconds) || delaySeconds > MAX_DELAY_SECONDS
                      ? `Sent ${delayText(s.defaultSendDelaySeconds)}${s.defaultSendDelaySeconds > 0 ? " after the student approves" : " once the student approves"}, from the server's settings.`
                      : delaySeconds === 0
                        ? "Sent straight away once the student approves, with no time to hold it."
                        : `Sent ${delayText(delaySeconds)} after the student approves. Up to 7 days.`}
                  </p>}
            </div>
          )}
          {(mode !== s.sendMode || (mode === "AUTO" && delayDirty)) && (
            <p className="text-[13px] text-muted-foreground">Applies to registrations approved from now on. Sends already waiting keep their current mode and time.</p>
          )}
        </section>

        {error && <Alert variant="error">{error}</Alert>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2 px-6 py-4">
        <span className="text-[12.5px] text-muted-foreground">
          {s.updatedAt ? `Last changed ${dateTime(s.updatedAt)}${s.updatedBy ? ` by ${s.updatedBy}` : ""}` : "Never changed in the console"}
        </span>
        <Button onClick={save} loading={busy} disabled={!dirty}>Save</Button>
      </div>
    </Card>
  );
}
