export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "select" | "textarea";
  required?: boolean;
  hint?: string;
  options?: { value: string; label: string }[];
  autoComplete?: string;
  maxLength?: number;
  pattern?: string;
  wide?: boolean;
  /** A date that must be after today (a document's expiry): the picker starts from tomorrow. */
  futureOnly?: boolean;
  /** Checked as a phone number, the same rule as the API. */
  phone?: boolean;
  placeholder?: string;
};

/** Tomorrow as YYYY-MM-DD in UTC, the first expiry date the API accepts. */
export function tomorrowUtc(now: Date = new Date()): string {
  return new Date(now.getTime() + 24 * 3600_000).toISOString().slice(0, 10);
}

export type Section = { id: string; title: string; description?: string; fields: FieldDef[] };

export const POSITIONS = [
  { value: "MARINE_ENGINEER", label: "Marine engineer" },
  { value: "ETO", label: "Electro-technical officer (ETO)" },
  { value: "OTHER", label: "Other" },
];

export const GENDERS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Other", label: "Other" },
];

/** Company block: only sent when a company is sponsoring the course. */
export const COMPANY_FIELDS: FieldDef[] = [
  { name: "companyName", label: "Company name", required: true, maxLength: 200, wide: true },
  { name: "companyAddress", label: "Company address", type: "textarea", maxLength: 500, wide: true },
  { name: "companyPhone", label: "Company phone", type: "tel", maxLength: 30 },
  { name: "companyContactPerson", label: "Contact person", maxLength: 200 },
  { name: "companyContactPhone", label: "Contact person's phone", type: "tel", maxLength: 30 },
  { name: "companyContactEmail", label: "Contact person's email", type: "email", maxLength: 254 },
  { name: "invoiceAddress", label: "Invoice address", type: "textarea", maxLength: 500, wide: true },
];

export const SECTIONS: Section[] = [
  {
    id: "you",
    title: "About you",
    description: "Use your name exactly as it appears on your passport.",
    fields: [
      { name: "firstName", label: "First name", required: true, maxLength: 100, autoComplete: "given-name" },
      { name: "middleName", label: "Middle name", maxLength: 100, autoComplete: "additional-name" },
      { name: "surname", label: "Surname", required: true, maxLength: 100, autoComplete: "family-name" },
      { name: "gender", label: "Gender", type: "select", required: true, options: GENDERS },
      { name: "nationality", label: "Nationality", required: true, maxLength: 100, autoComplete: "country-name" },
      {
        name: "whatsapp", label: "WhatsApp number", type: "tel", required: true, autoComplete: "tel", phone: true,
        placeholder: "+234 801 234 5678", hint: "Include your country code",
      },
    ],
  },
  {
    id: "seafaring",
    title: "Your certificate",
    fields: [
      { name: "position", label: "Position", type: "select", required: true, options: POSITIONS },
      { name: "cocGrade", label: "Certificate of Competency grade", required: true, maxLength: 100, hint: "For example Class 2 Engineer" },
      { name: "cocExpiry", label: "CoC expiry date", type: "date", required: true, futureOnly: true },
      { name: "certificateName", label: "Name on certificate", maxLength: 200, hint: "Only if it differs from your passport name" },
    ],
  },
  {
    id: "id",
    title: "Passport and identity",
    description: "We use these to fill in your registration form. They are deleted after the retention period.",
    fields: [
      {
        name: "passportNumber", label: "Passport number", required: true, maxLength: 20,
        pattern: "[A-Za-z0-9]{5,20}", hint: "Letters and numbers only, no spaces",
      },
      { name: "passportExpiry", label: "Passport expiry date", type: "date", required: true, futureOnly: true },
      { name: "idNumber", label: "National ID number", maxLength: 50 },
      { name: "niCustomerNo", label: "NI customer number", maxLength: 50, hint: "Nautical Institute, if you have one" },
      { name: "niLogbookNo", label: "NI logbook number", maxLength: 50 },
    ],
  },
  {
    id: "address",
    title: "Where should we send your certificate?",
    fields: [
      { name: "deliveryAddress", label: "Delivery address", type: "textarea", required: true, maxLength: 500, wide: true, autoComplete: "street-address" },
      { name: "city", label: "City", required: true, maxLength: 100, autoComplete: "address-level2" },
      { name: "stateRegion", label: "State or region", required: true, maxLength: 100, autoComplete: "address-level1" },
      { name: "country", label: "Country", required: true, maxLength: 100, autoComplete: "country-name" },
    ],
  },
  {
    id: "kin",
    title: "Next of kin",
    description: "Someone we can contact in an emergency.",
    fields: [
      { name: "nokName", label: "Full name", required: true, maxLength: 200 },
      { name: "nokRelationship", label: "Relationship to you", required: true, maxLength: 100 },
      { name: "nokPhone", label: "Phone number", type: "tel", required: true, phone: true, placeholder: "+234 801 234 5678" },
      { name: "nokAddress", label: "Address", type: "textarea", required: true, maxLength: 500, wide: true },
    ],
  },
];

/** The booking email: only asked for at booking, it cannot change later. */
export const EMAIL_FIELD: FieldDef = {
  name: "email", label: "Email address", type: "email", required: true, maxLength: 254, autoComplete: "email",
  hint: "Your payment link is sent here", wide: true, placeholder: "you@example.com",
};

export const POSITION_OTHER_FIELD: FieldDef = { name: "positionOther", label: "Tell us your position", required: true, maxLength: 100, wide: true };

export const ALL_DETAIL_FIELDS = [
  ...SECTIONS.flatMap((s) => s.fields.map((f) => f.name)),
  "positionOther",
  ...COMPANY_FIELDS.map((f) => f.name),
];

export type Values = Record<string, string>;

/** Booking: send what was filled in, leave blanks out. */
export function bookingPayload(v: Values): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v)) {
    const t = val.trim();
    if (t) body[k] = t;
  }
  if (body.position !== "OTHER") delete body.positionOther;
  return body;
}

/** Edit: send only what changed. A cleared optional field is sent as null. */
export function editPayload(now: Values, was: Values): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(now)) {
    const t = val.trim();
    if (t !== (was[k] ?? "").trim()) body[k] = t === "" ? null : t;
  }
  if (now.position !== "OTHER" && body.positionOther === undefined) delete body.positionOther;
  return body;
}

const PHONE = /^\+?[0-9 ()-]{7,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One field's problem, in the same words the API would use, or "" when it is fine. */
export function checkField(f: FieldDef, raw: string | undefined): string {
  const v = (raw ?? "").trim();
  if (!v) return f.required ? (f.type === "select" ? "Choose an option" : `Enter your ${f.label.toLowerCase()}`) : "";
  if (f.maxLength && v.length > f.maxLength) return `Use ${f.maxLength} characters or fewer`;
  if (f.pattern && !new RegExp(`^(?:${f.pattern})$`).test(v)) return f.name === "passportNumber" ? "Enter the passport number without spaces" : "Check this value";
  if (f.phone && !PHONE.test(v)) return "Enter a valid phone number";
  if (f.type === "email" && !EMAIL.test(v)) return "Enter a valid email address";
  if (f.futureOnly && v < tomorrowUtc()) return "This date must be in the future";
  return "";
}

/** Check a group of fields: field name -> message, only for fields with a problem. */
export function checkFields(fields: FieldDef[], values: Values): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    const m = checkField(f, values[f.name]);
    if (m) out[f.name] = m;
  }
  return out;
}

export function sectionById(id: string): Section {
  return SECTIONS.find((s) => s.id === id)!;
}

export const POSITION_LABEL = Object.fromEntries(POSITIONS.map((p) => [p.value, p.label]));
