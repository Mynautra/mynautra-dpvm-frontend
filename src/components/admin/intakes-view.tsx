"use client";

import { CalendarPlus, CalendarRange, Lock, LockOpen, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { ConfirmDialog, LoadError } from "@/components/admin/parts";
import { PageHeader } from "@/components/admin/shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { Table, TableSkeleton, Td, Th, THead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { adminApi, shortDate, useAdminData, type AdminIntake, type BookingStatus } from "@/lib/admin";
import { cn } from "@/lib/utils";

const ACTIVE: BookingStatus[] = ["PENDING_PAYMENT", "PAID", "CHANGES_REQUESTED", "SUBMITTED", "SENT"];

export function IntakesView() {
  const toast = useToast();
  const list = useAdminData<AdminIntake[]>("/intakes");
  const [editing, setEditing] = useState<AdminIntake | "new" | null>(null);
  const [toggling, setToggling] = useState<AdminIntake | null>(null);

  return (
    <>
      <PageHeader title="Course months" description="The months students can book. A month stops taking bookings at its cutoff, or when you close it."
        actions={<Button onClick={() => setEditing("new")}><CalendarPlus /> New month</Button>} />

      <LoadError result={list.result} onRetry={list.reload} />

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <tr><Th>Month</Th><Th>Course dates</Th><Th>Booking closes</Th><Th>Status</Th><Th className="text-right">Bookings</Th><Th className="text-right">Actions</Th></tr>
          </THead>
          <tbody>
            {list.loading ? <TableSkeleton cols={6} rows={4} /> : !list.data?.length ? (
              <tr><td colSpan={6}>
                <EmptyState icon={<CalendarRange />} title="No course months yet" body="Add the first month so students can book."
                  action={<Button onClick={() => setEditing("new")}><CalendarPlus /> New month</Button>} />
              </td></tr>
            ) : list.data.map((i) => {
              const active = ACTIVE.reduce((n, s) => n + (i.bookings[s] ?? 0), 0);
              const paid = (i.bookings.PAID ?? 0) + (i.bookings.SUBMITTED ?? 0) + (i.bookings.SENT ?? 0);
              const state = i.bookableNow ? { label: "Taking bookings", tone: "success" as const }
                : i.isOpen ? { label: "Past cutoff", tone: "warning" as const } : { label: "Closed", tone: "neutral" as const };
              return (
                <Tr key={i.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <span className={cn("grid size-9 place-items-center rounded-lg", i.bookableNow ? "bg-brand-50 text-brand-700" : "bg-surface-2 text-muted-foreground")}>
                        <CalendarRange className="size-4" aria-hidden />
                      </span>
                      <span className="font-semibold text-navy">{i.label}</span>
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{shortDate(i.startsOn)} – {shortDate(i.endsOn)}</Td>
                  <Td className="whitespace-nowrap text-muted-foreground">
                    {shortDate(i.bookingClosesAt)}
                    <span className="block text-[12px]">{i.effectiveCutoffDays} days before{i.cutoffDays === null && " (default)"}</span>
                  </Td>
                  <Td><Badge tone={state.tone}>{state.label}</Badge></Td>
                  <Td className="num text-right">
                    <span className="font-semibold text-navy">{active}</span>
                    <span className="block text-[12px] text-muted-foreground">{paid} paid</span>
                  </Td>
                  <Td className="text-right">
                    <span className="inline-flex gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(i)} aria-label={`Edit ${i.label}`}><Pencil /> Edit</Button>
                      <Button size="sm" variant={i.isOpen ? "outline" : "subtle"} onClick={() => setToggling(i)}>
                        {i.isOpen ? <><Lock /> Close</> : <><LockOpen /> Open</>}
                      </Button>
                    </span>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <IntakeDialog intake={editing} onClose={() => setEditing(null)}
        onSaved={(msg) => { toast({ kind: "success", title: "Course month saved", body: msg }); list.reload(); }} />

      <ConfirmDialog open={toggling !== null} onClose={() => setToggling(null)}
        icon={toggling?.isOpen ? <Lock /> : <LockOpen />}
        title={toggling?.isOpen ? `Close ${toggling?.label}?` : `Open ${toggling?.label}?`}
        confirmLabel={toggling?.isOpen ? "Close month" : "Open month"}
        description={toggling?.isOpen
          ? <p>Students can no longer book this month. Anyone who booked but has not paid can no longer pay; paid bookings carry on as normal.</p>
          : <p>Students can book this month again, until its cutoff date.</p>}
        run={() => adminApi("PATCH", `/intakes/${toggling!.id}`, { isOpen: !toggling!.isOpen })}
        onDone={(r) => { toast({ kind: "success", title: toggling?.isOpen ? "Month closed" : "Month opened", body: r.message }); list.reload(); }} />
    </>
  );
}

const day = (iso: string | undefined) => (iso ? iso.slice(0, 10) : "");

function IntakeDialog({ intake, onClose, onSaved }: { intake: AdminIntake | "new" | null; onClose: () => void; onSaved: (message: string) => void }) {
  const isNew = intake === "new";
  const [f, setF] = useState({ label: "", month: "", startsOn: "", endsOn: "", cutoffDays: "", isOpen: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setErrors({});
    setError(null);
    if (intake && intake !== "new") {
      setF({ label: intake.label, month: day(intake.month).slice(0, 7), startsOn: day(intake.startsOn), endsOn: day(intake.endsOn), cutoffDays: intake.cutoffDays === null ? "" : String(intake.cutoffDays), isOpen: intake.isOpen });
    } else if (intake === "new") {
      setF({ label: "", month: "", startsOn: "", endsOn: "", cutoffDays: "", isOpen: true });
    }
  }, [intake]);

  // Picking the month fills an empty label, for example "May 2027"
  const pickMonth = (m: string) => {
    setF((x) => ({
      ...x,
      month: m,
      label: x.label || (m ? new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`)) : ""),
    }));
  };

  async function save() {
    const e: Record<string, string> = {};
    if (!f.label.trim()) e.label = "Enter a label";
    if (!f.month) e.month = "Choose the month";
    if (!f.startsOn) e.startsOn = "Choose the start date";
    if (!f.endsOn) e.endsOn = "Choose the end date";
    if (f.startsOn && f.endsOn && f.endsOn < f.startsOn) e.endsOn = "The course must end after it starts";
    if (f.cutoffDays && !/^\d{1,3}$/.test(f.cutoffDays)) e.cutoffDays = "A whole number of days, 0 to 365";
    setErrors(e);
    if (Object.keys(e).length) return;
    const body = {
      label: f.label.trim(),
      month: `${f.month}-01`,
      startsOn: f.startsOn,
      endsOn: f.endsOn,
      cutoffDays: f.cutoffDays === "" ? null : Number(f.cutoffDays),
      isOpen: f.isOpen,
    };
    setBusy(true);
    setError(null);
    const r = isNew ? await adminApi("POST", "/intakes", body) : await adminApi("PATCH", `/intakes/${(intake as AdminIntake).id}`, body);
    setBusy(false);
    if (r.ok) {
      onSaved(r.message);
      return onClose();
    }
    setErrors(r.fieldErrors);
    setError(Object.keys(r.fieldErrors).length ? "Please check the highlighted fields." : r.message);
  }

  const input = (k: keyof typeof f) => ({
    id: `intake-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
  });

  return (
    <Dialog open={intake !== null} onClose={onClose} icon={<CalendarRange />}
      title={isNew ? "New course month" : `Edit ${(intake as AdminIntake | null)?.label ?? ""}`}
      description="Students see the label and the start date when they book."
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button onClick={save} loading={busy}>{isNew ? "Create month" : "Save changes"}</Button>
      </>}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="intake-month" label="Month" required error={errors.month}>
          <Input {...input("month")} type="month" value={f.month} onChange={(e) => pickMonth(e.target.value)} />
        </Field>
        <Field id="intake-label" label="Label" required error={errors.label} hint="Shown to students">
          <Input {...input("label")} value={f.label} maxLength={60} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="May 2027" />
        </Field>
        <Field id="intake-startsOn" label="Course starts" required error={errors.startsOn}>
          <Input {...input("startsOn")} type="date" value={f.startsOn} onChange={(e) => setF({ ...f, startsOn: e.target.value })} />
        </Field>
        <Field id="intake-endsOn" label="Course ends" required error={errors.endsOn}>
          <Input {...input("endsOn")} type="date" value={f.endsOn} min={f.startsOn || undefined} onChange={(e) => setF({ ...f, endsOn: e.target.value })} />
        </Field>
        <Field id="intake-cutoffDays" label="Close bookings this many days before" optional error={errors.cutoffDays} hint="Leave empty for the default" className="sm:col-span-2">
          <Input {...input("cutoffDays")} inputMode="numeric" value={f.cutoffDays} onChange={(e) => setF({ ...f, cutoffDays: e.target.value })} placeholder="Default" />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-2 p-3.5 text-sm sm:col-span-2">
          <input type="checkbox" className="mt-0.5 size-4 accent-[var(--brand-600)]" checked={f.isOpen} onChange={(e) => setF({ ...f, isOpen: e.target.checked })} />
          <span><span className="font-semibold text-navy">Open for booking</span><span className="block text-muted-foreground">Students can book it until the cutoff.</span></span>
        </label>
      </div>
      {error && <Alert variant="error" className="mt-5">{error}</Alert>}
    </Dialog>
  );
}
