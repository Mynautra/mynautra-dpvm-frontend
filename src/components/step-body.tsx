"use client";

import { Pencil } from "lucide-react";
import { CompanyPicker, FieldGrid, MonthPicker, PositionPicker, type Common } from "@/components/details-fields";
import { COMPANY_FIELDS, POSITION_LABEL, sectionById, type Values } from "@/lib/form-fields";
import { formatDate } from "@/lib/format";
import { STEPS, youFields, type DetailStepId, type StepId } from "@/lib/steps";
import type { Intake } from "@/lib/types";

/** The fields of one step. Shared by the booking wizard and the edit page. */
export function StepBody({ id, intakes, withEmail, company, onToggleCompany, ...common }: Common & {
  id: DetailStepId;
  intakes: Intake[];
  withEmail: boolean;
  company: boolean;
  onToggleCompany: (on: boolean) => void;
}) {
  switch (id) {
    case "month":
      return <MonthPicker intakes={intakes} {...common} />;
    case "you":
      return <FieldGrid fields={youFields(withEmail)} {...common} />;
    case "seafaring":
      return (
        <div className="space-y-6">
          <PositionPicker {...common} />
          <FieldGrid fields={sectionById("seafaring").fields.filter((f) => f.name !== "position")} {...common} />
        </div>
      );
    case "company":
      return <CompanyPicker enabled={company} onToggle={onToggleCompany} {...common} />;
    default:
      return <FieldGrid fields={sectionById(id).fields} {...common} />;
  }
}

/** The review step: every answer, grouped as in the wizard, each group with an Edit button. */
export function ReviewSummary({ values, intakes, company, onEdit }: {
  values: Values;
  intakes: Intake[];
  company: boolean;
  onEdit: (id: StepId) => void;
}) {
  const intake = (id: string) => {
    const i = intakes.find((x) => x.id === id);
    return i ? `${i.label} · starts ${formatDate(i.startsOn)}` : "";
  };
  const show = (name: string) => {
    const v = values[name]?.trim() ?? "";
    if (!v) return "";
    if (name === "position") return values.position === "OTHER" ? values.positionOther : POSITION_LABEL[v];
    if (name.endsWith("Expiry")) return formatDate(v);
    return v;
  };
  const rows = (names: { name: string; label: string }[]) => names.map((f) => ({ label: f.label, value: show(f.name) }));

  const groups: { id: StepId; items: { label: string; value: string }[] }[] = [
    {
      id: "month",
      items: [
        { label: "Preferred month", value: intake(values.intakeId) },
        { label: "Alternative month", value: intake(values.alternativeIntakeId) },
      ],
    },
    { id: "you", items: rows(youFields(true)) },
    { id: "seafaring", items: rows(sectionById("seafaring").fields) },
    { id: "id", items: rows(sectionById("id").fields) },
    { id: "address", items: rows(sectionById("address").fields) },
    { id: "kin", items: rows(sectionById("kin").fields) },
    {
      id: "company",
      items: company ? rows(COMPANY_FIELDS) : [{ label: "Paid by", value: "Myself" }],
    },
  ];

  return (
    <div className="space-y-3">
      {groups.map((g) => {
        const step = STEPS.find((s) => s.id === g.id)!;
        return (
          <section key={g.id} className="rounded-xl border border-border bg-surface-2/60">
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <step.Icon className="size-4 text-brand-700" aria-hidden /> {step.short}
              </h3>
              <button type="button" onClick={() => onEdit(g.id)}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold text-blue hover:bg-blue-50">
                <Pencil className="size-3.5" aria-hidden /> Edit
              </button>
            </header>
            <dl className="grid gap-x-6 gap-y-3 px-4 py-3.5 sm:grid-cols-2">
              {g.items.filter((it) => it.value || !it.label.startsWith("Alternative")).map((it) => (
                <div key={it.label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{it.label}</dt>
                  <dd className="mt-0.5 break-words text-sm font-medium text-foreground">{it.value || <span className="font-normal text-muted-foreground/70">Not given</span>}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
