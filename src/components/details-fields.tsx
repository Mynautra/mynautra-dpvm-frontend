"use client";

import { Anchor, Building2, CalendarDays, Cpu, UserRound, Wrench } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { ChoiceCard } from "@/components/ui/misc";
import {
  COMPANY_FIELDS, POSITION_OTHER_FIELD, POSITIONS, tomorrowUtc, type FieldDef, type Values,
} from "@/lib/form-fields";
import { formatDate } from "@/lib/format";
import type { Intake } from "@/lib/types";
import { cn } from "@/lib/utils";

export type Common = { values: Values; errors: Record<string, string>; onChange: (name: string, value: string) => void };

/** One field. A short required choice list shows as pill buttons instead of a dropdown. */
export function Control({ f, values, errors, onChange }: Common & { f: FieldDef }) {
  const id = `f-${f.name}`;
  const error = errors[f.name];
  const value = values[f.name] ?? "";
  const described = error ? `${id}-error` : f.hint ? `${id}-hint` : undefined;

  if (f.type === "select" && f.required && (f.options?.length ?? 0) <= 4) {
    return (
      <div className={cn("flex flex-col gap-1.5", f.wide && "sm:col-span-2")}>
        <span id={`${id}-label`} className="text-[13.5px] font-semibold text-navy">
          {f.label} <span className="text-danger" aria-hidden>*</span>
        </span>
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={described} className="flex flex-wrap gap-2">
          {f.options!.map((o) => {
            const on = value === o.value;
            return (
              <label key={o.value}
                className={cn(
                  "inline-flex h-11 cursor-pointer items-center rounded-[10px] border px-4 text-[14.5px] font-medium transition-all has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-brand/25",
                  on ? "border-brand-600 bg-brand-50 text-brand-700 shadow-[0_0_0_1px_var(--brand-600)]" : "border-border-strong bg-surface text-ink-soft hover:border-navy/25",
                  error && !on && "border-danger/60",
                )}>
                <input type="radio" id={o === f.options![0] ? id : undefined} name={f.name} value={o.value} checked={on}
                  onChange={() => onChange(f.name, o.value)} className="sr-only" />
                {o.label}
              </label>
            );
          })}
        </div>
        <FieldNote id={id} error={error} hint={f.hint} />
      </div>
    );
  }

  const props = {
    id,
    name: f.name,
    value,
    required: f.required,
    placeholder: f.placeholder,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described,
    onChange: (e: { target: { value: string } }) => onChange(f.name, e.target.value),
  };
  return (
    <Field id={id} label={f.label} required={f.required} optional={!f.required} hint={f.hint} error={error} className={f.wide ? "sm:col-span-2" : undefined}>
      {f.type === "select" ? (
        <Select {...props}>
          {!f.required && <option value="">None</option>}
          {f.required && !value && <option value="" disabled>Select...</option>}
          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      ) : f.type === "textarea" ? (
        <Textarea {...props} maxLength={f.maxLength} autoComplete={f.autoComplete} rows={3} />
      ) : (
        <Input {...props} type={f.type ?? "text"} maxLength={f.maxLength} autoComplete={f.autoComplete}
          inputMode={f.phone ? "tel" : undefined} min={f.futureOnly ? tomorrowUtc() : undefined} />
      )}
    </Field>
  );
}

function FieldNote({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) return <p id={`${id}-error`} className="text-[13px] font-medium text-danger">{error}</p>;
  if (hint) return <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">{hint}</p>;
  return null;
}

export function FieldGrid({ fields, ...common }: Common & { fields: FieldDef[] }) {
  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {fields.map((f) => <Control key={f.name} f={f} {...common} />)}
    </div>
  );
}

/** Course months as tiles. Edit mode passes the student's current months even if past their cutoff. */
export function MonthPicker({ intakes, values, errors, onChange }: Common & { intakes: Intake[] }) {
  const alternatives = intakes.filter((i) => i.id !== values.intakeId);
  return (
    <div className="space-y-7">
      <fieldset className="space-y-3">
        <legend className="mb-3 text-[13.5px] font-semibold text-navy">Preferred month <span className="text-danger" aria-hidden>*</span></legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {intakes.map((i) => (
            <ChoiceCard key={i.id} name="intakeId" value={i.id} checked={values.intakeId === i.id} invalid={!!errors.intakeId}
              onChange={(v) => { onChange("intakeId", v); if (values.alternativeIntakeId === v) onChange("alternativeIntakeId", ""); }}
              icon={<CalendarDays />} title={i.label} description={`Course starts ${formatDate(i.startsOn)}`} />
          ))}
        </div>
        {errors.intakeId && <p className="text-[13px] font-medium text-danger">{errors.intakeId}</p>}
      </fieldset>

      {alternatives.length > 0 && (
        <Field id="f-alternativeIntakeId" label="Alternative month" optional hint="We use it only if your first choice is full" error={errors.alternativeIntakeId}>
          <Select id="f-alternativeIntakeId" value={values.alternativeIntakeId ?? ""} onChange={(e) => onChange("alternativeIntakeId", e.target.value)}
            aria-invalid={errors.alternativeIntakeId ? true : undefined}>
            <option value="">No alternative</option>
            {alternatives.map((i) => <option key={i.id} value={i.id}>{i.label} (starts {formatDate(i.startsOn)})</option>)}
          </Select>
        </Field>
      )}
    </div>
  );
}

const POSITION_ICON: Record<string, React.ReactNode> = { MARINE_ENGINEER: <Wrench />, ETO: <Cpu />, OTHER: <Anchor /> };
const POSITION_NOTE: Record<string, string | undefined> = { ETO: "ETO", OTHER: "Type your own position" };

/** Position tiles, then "tell us your position" when Other is picked. */
export function PositionPicker({ values, errors, onChange }: Common) {
  return (
    <fieldset className="space-y-3 sm:col-span-2">
      <legend className="mb-3 text-[13.5px] font-semibold text-navy">Position <span className="text-danger" aria-hidden>*</span></legend>
      <div className="grid gap-2.5">
        {POSITIONS.map((p) => (
          <ChoiceCard key={p.value} name="position" value={p.value} checked={values.position === p.value} invalid={!!errors.position}
            onChange={(v) => onChange("position", v)} icon={POSITION_ICON[p.value]} title={p.label.replace(" (ETO)", "")}
            description={POSITION_NOTE[p.value]} />
        ))}
      </div>
      {errors.position && <p className="text-[13px] font-medium text-danger">{errors.position}</p>}
      {values.position === "OTHER" && (
        <div className="grid pt-2 sm:grid-cols-2"><Control f={POSITION_OTHER_FIELD} values={values} errors={errors} onChange={onChange} /></div>
      )}
    </fieldset>
  );
}

/** Who pays: the student, or a sponsoring company (whose details are then asked for). */
export function CompanyPicker({ enabled, onToggle, ...common }: Common & { enabled: boolean; onToggle: (on: boolean) => void }) {
  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="Who is paying for the course?" className="grid gap-2.5">
        <ChoiceCard name="sponsor" value="self" checked={!enabled} onChange={() => onToggle(false)} icon={<UserRound />}
          title="I'm paying myself" description="No company details needed" />
        <ChoiceCard name="sponsor" value="company" checked={enabled} onChange={() => onToggle(true)} icon={<Building2 />}
          title="My company is paying" description="We'll ask for its details" />
      </div>
      {enabled && <div className="animate-fade"><FieldGrid fields={COMPANY_FIELDS} {...common} /></div>}
    </div>
  );
}
