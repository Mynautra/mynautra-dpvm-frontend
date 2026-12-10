"use client";

import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { COMPANY_FIELDS, SECTIONS, tomorrowUtc, type FieldDef, type Values } from "@/lib/form-fields";
import type { Intake } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";

type Common = { values: Values; errors: Record<string, string>; onChange: (name: string, value: string) => void };

function Control({ f, values, errors, onChange }: Common & { f: FieldDef }) {
  const id = `f-${f.name}`;
  const error = errors[f.name];
  const props = {
    id,
    name: f.name,
    value: values[f.name] ?? "",
    required: f.required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : f.hint ? `${id}-hint` : undefined,
    onChange: (e: { target: { value: string } }) => onChange(f.name, e.target.value),
  };
  return (
    <Field id={id} label={f.label} required={f.required} optional={!f.required} hint={f.hint} error={error} className={f.wide ? "sm:col-span-2" : undefined}>
      {f.type === "select" ? (
        <Select {...props}>
          {!f.required && <option value="">None</option>}
          {f.required && !values[f.name] && <option value="" disabled>Select...</option>}
          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      ) : f.type === "textarea" ? (
        <Textarea {...props} maxLength={f.maxLength} autoComplete={f.autoComplete} rows={2} />
      ) : (
        <Input {...props} type={f.type ?? "text"} maxLength={f.maxLength} pattern={f.pattern} autoComplete={f.autoComplete} min={f.futureOnly ? tomorrowUtc() : undefined} />
      )}
    </Field>
  );
}

export function FormSection({ title, description, children, className }: {
  title: string; description?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <fieldset className="space-y-4 border-t pt-6 first:border-t-0 first:pt-0">
      <legend className="mb-1 text-lg font-semibold text-navy">{title}</legend>
      {description && <p className="-mt-3 text-sm text-muted-foreground">{description}</p>}
      <div className={cn("grid gap-4 sm:grid-cols-2", className)}>{children}</div>
    </fieldset>
  );
}

/** The month pickers. Edit mode can add the student's current month even if it is past its cutoff. */
export function MonthFields({ intakes, values, errors, onChange }: Common & { intakes: Intake[] }) {
  const options = (extra?: Intake | null) => {
    const list = extra && !intakes.some((i) => i.id === extra.id) ? [extra, ...intakes] : intakes;
    return list.map((i) => <option key={i.id} value={i.id}>{i.label} (starts {formatDate(i.startsOn)})</option>);
  };
  return (
    <FormSection title="Which month do you want to start?">
      <Field id="f-intakeId" label="Preferred month" required error={errors.intakeId}>
        <Select id="f-intakeId" required value={values.intakeId ?? ""} onChange={(e) => onChange("intakeId", e.target.value)}
          aria-invalid={errors.intakeId ? true : undefined}>
          {!values.intakeId && <option value="" disabled>{intakes.length ? "Select a month..." : "No month is open for booking"}</option>}
          {options()}
        </Select>
      </Field>
      <Field id="f-alternativeIntakeId" label="Alternative month" optional hint="If your first choice is full" error={errors.alternativeIntakeId}>
        <Select id="f-alternativeIntakeId" value={values.alternativeIntakeId ?? ""} onChange={(e) => onChange("alternativeIntakeId", e.target.value)}>
          <option value="">None</option>
          {options().filter((o) => o.key !== values.intakeId)}
        </Select>
      </Field>
    </FormSection>
  );
}

export function DetailSections({ values, errors, onChange, emailField }: Common & { emailField?: boolean }) {
  const common = { values, errors, onChange };
  return (
    <>
      {SECTIONS.map((s) => (
        <FormSection key={s.id} title={s.title} description={s.description}>
          {s.fields.map((f) => (
            <div key={f.name} className="contents">
              <Control f={f} {...common} />
              {/* Booking only: the email sits with the name fields */}
              {emailField && s.id === "you" && f.name === "surname" && (
                <Control f={{ name: "email", label: "Email address", type: "email", required: true, maxLength: 254, autoComplete: "email", hint: "Your payment link is sent here" }} {...common} />
              )}
              {s.id === "seafaring" && f.name === "position" && values.position === "OTHER" && (
                <Control f={{ name: "positionOther", label: "Tell us your position", required: true, maxLength: 100 }} {...common} />
              )}
            </div>
          ))}
        </FormSection>
      ))}
    </>
  );
}

export function CompanySection({ values, errors, onChange, enabled, onToggle }: Common & { enabled: boolean; onToggle: (on: boolean) => void }) {
  return (
    <fieldset className="space-y-4 border-t pt-6">
      <legend className="mb-1 text-lg font-semibold text-navy">Is a company paying?</legend>
      <label className="flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={enabled} onChange={(e) => onToggle(e.target.checked)} />
        Yes, a company is sponsoring my course
      </label>
      {enabled && (
        <div className="grid gap-4 sm:grid-cols-2">
          {COMPANY_FIELDS.map((f) => <Control key={f.name} f={f} values={values} errors={errors} onChange={onChange} />)}
        </div>
      )}
    </fieldset>
  );
}
