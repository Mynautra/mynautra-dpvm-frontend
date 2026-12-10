import {
  CalendarDays, ClipboardCheck, Contact, FileBadge2, HeartHandshake, MapPin, ShieldCheck, Building2, type LucideIcon,
} from "lucide-react";
import {
  checkFields, COMPANY_FIELDS, EMAIL_FIELD, POSITION_OTHER_FIELD, sectionById, type FieldDef, type Values,
} from "@/lib/form-fields";

export type StepId = "month" | "you" | "seafaring" | "id" | "address" | "kin" | "company" | "review";

export type Step = { id: StepId; title: string; short: string; lead: string; Icon: LucideIcon };

/** The booking, one small topic at a time. Edit uses the same groups without the review step. */
export const STEPS: Step[] = [
  { id: "month", title: "Choose your course month", short: "Course month", lead: "Pick the month you want to start. You can add a second choice in case the first is full.", Icon: CalendarDays },
  { id: "you", title: "About you", short: "About you", lead: "Use your name exactly as it appears on your passport.", Icon: Contact },
  { id: "seafaring", title: "Your certificate", short: "Certificate", lead: "Your position and Certificate of Competency.", Icon: FileBadge2 },
  { id: "id", title: "Passport and identity", short: "Passport & ID", lead: "We use these to fill in your registration form. They are deleted after the retention period.", Icon: ShieldCheck },
  { id: "address", title: "Where should we send your certificate?", short: "Delivery address", lead: "The address your certificate is posted to after the course.", Icon: MapPin },
  { id: "kin", title: "Next of kin", short: "Next of kin", lead: "Someone we can contact in an emergency.", Icon: HeartHandshake },
  { id: "company", title: "Who is paying for the course?", short: "Sponsorship", lead: "If a company is sponsoring you, we add its details to your form.", Icon: Building2 },
  { id: "review", title: "Review and confirm", short: "Review", lead: "Check everything once. You can still correct your details after booking, until you pay.", Icon: ClipboardCheck },
];

/** The "About you" fields at booking: the email sits after the name. */
export function youFields(withEmail: boolean): FieldDef[] {
  const base = sectionById("you").fields;
  if (!withEmail) return base;
  const i = base.findIndex((f) => f.name === "surname") + 1;
  return [...base.slice(0, i), { ...EMAIL_FIELD, wide: false }, ...base.slice(i)];
}

/** Every field a step checks, given what the student has chosen so far. */
export function stepFields(id: StepId, values: Values, opts: { withEmail: boolean; company: boolean }): FieldDef[] {
  switch (id) {
    case "month":
      return [{ name: "intakeId", label: "Preferred month", type: "select", required: true }];
    case "you":
      return youFields(opts.withEmail);
    case "seafaring": {
      const f = sectionById("seafaring").fields;
      return values.position === "OTHER" ? [...f, POSITION_OTHER_FIELD] : f;
    }
    case "id":
    case "address":
    case "kin":
      return sectionById(id).fields;
    case "company":
      return opts.company ? COMPANY_FIELDS : [];
    default:
      return [];
  }
}

export function checkStep(id: StepId, values: Values, opts: { withEmail: boolean; company: boolean }): Record<string, string> {
  const errors = checkFields(stepFields(id, values, opts), values);
  if (id === "month" && errors.intakeId) errors.intakeId = "Choose the month you want to start";
  return errors;
}

/** Which step holds a field, so an error from the API can take the student straight to it. */
export function stepOf(field: string): StepId {
  if (field === "intakeId" || field === "alternativeIntakeId") return "month";
  if (field === "email") return "you";
  if (field === "positionOther") return "seafaring";
  if (COMPANY_FIELDS.some((f) => f.name === field)) return "company";
  for (const id of ["you", "seafaring", "id", "address", "kin"] as const) {
    if (sectionById(id).fields.some((f) => f.name === field)) return id;
  }
  return "review";
}

/** Edit screens: only the fields that changed are checked, so an old booking with a blank optional-then field still saves. */
export function checkChanged(values: Values, original: Values, opts: { company: boolean }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of STEPS) {
    for (const [k, m] of Object.entries(checkStep(s.id, values, { withEmail: false, company: opts.company }))) {
      if ((values[k] ?? "").trim() !== (original[k] ?? "").trim()) out[k] = m;
    }
  }
  return out;
}
