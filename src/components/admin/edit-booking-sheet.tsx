"use client";

import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { StepBody } from "@/components/step-body";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { adminApi, useAdminData, type AdminIntake, type BookingDetail } from "@/lib/admin";
import { ALL_DETAIL_FIELDS, COMPANY_FIELDS, editPayload, type Values } from "@/lib/form-fields";
import { checkChanged, STEPS, type StepId } from "@/lib/steps";
import type { Intake } from "@/lib/types";

const GROUPS = STEPS.filter((s) => s.id !== "review");

function toValues(b: BookingDetail): Values {
  const v: Values = { intakeId: b.intake.id, alternativeIntakeId: b.alternativeIntake?.id ?? "" };
  for (const k of ALL_DETAIL_FIELDS) {
    const x = b[k];
    v[k] = x === null || x === undefined ? "" : k.endsWith("Expiry") ? String(x).slice(0, 10) : String(x);
  }
  return v;
}

/** The admin's edit: every group on one scrolling panel, sending only what changed (the same body as the student's edit). */
export function EditBookingSheet({ open, booking, onClose, onSaved }: {
  open: boolean;
  booking: BookingDetail;
  onClose: () => void;
  onSaved: () => void;
}) {
  const months = useAdminData<AdminIntake[]>(open ? "/intakes" : null);
  const [original, setOriginal] = useState<Values>({});
  const [values, setValues] = useState<Values>({});
  const [company, setCompany] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const v = toValues(booking);
    setOriginal(v);
    setValues(v);
    setCompany(Boolean(v.companyName));
    setErrors({});
    setError(null);
  }, [open, booking]);

  // Open months, plus the booking's own months even if they have closed
  const intakes: Intake[] = (months.data ?? [])
    .filter((i) => i.bookableNow || i.id === booking.intake.id || i.id === booking.alternativeIntake?.id)
    .map((i) => ({ id: i.id, label: i.label, startsOn: i.startsOn }));

  const change = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };
  const toggleCompany = (on: boolean) => {
    setCompany(on);
    if (!on) setValues((v) => ({ ...v, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.name, ""])) }));
  };

  const changed = Object.keys(editPayload(values, original)).length;

  async function save() {
    const found = checkChanged(values, original, { company });
    if (Object.keys(found).length) {
      setErrors(found);
      setError("Please check the highlighted fields.");
      document.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    const body = editPayload(values, original);
    if (!Object.keys(body).length) return onClose();
    setBusy(true);
    setError(null);
    const r = await adminApi("PATCH", `/bookings/${booking.id}`, body);
    setBusy(false);
    if (r.ok) {
      onSaved();
      return onClose();
    }
    setErrors(r.fieldErrors);
    setError(Object.keys(r.fieldErrors).length ? "Please check the highlighted fields." : r.message);
  }

  return (
    <Dialog open={open} onClose={onClose} side icon={<Pencil />} title="Edit booking details"
      description={`${booking.email} · the email address cannot be changed`}
      footer={<>
        {changed > 0 && <span className="mr-auto self-center text-[13px] font-medium text-warning">{changed} unsaved {changed === 1 ? "change" : "changes"}</span>}
        <Button variant="outline" onClick={onClose} disabled={busy}>Close</Button>
        <Button variant="brand" onClick={save} loading={busy} disabled={!changed}>Save changes</Button>
      </>}>
      <div className="space-y-9">
        {GROUPS.map((g) => (
          <section key={g.id}>
            <h3 className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
              <g.Icon className="size-4 text-brand-700" aria-hidden /> {g.short}
            </h3>
            {g.id === "month" && !months.data ? <p className="text-sm text-muted-foreground">Loading months...</p> : (
              <StepBody id={g.id as Exclude<StepId, "review">} intakes={intakes} withEmail={false} company={company} onToggleCompany={toggleCompany}
                values={values} errors={errors} onChange={change} />
            )}
          </section>
        ))}
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}
