"use client";

import { ArrowLeft, ArrowRight, Check, FileCheck2, Lock, MailCheck, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { checkDocFile, DOC_LABEL, DropZone, MAX_TOTAL_BYTES, SignatureInput, type SignatureValue } from "@/components/documents";
import { Loading, StatusPanel } from "@/components/link-states";
import { ReviewSummary, StepBody } from "@/components/step-body";
import { Turnstile } from "@/components/turnstile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { SUPPORT_EMAIL } from "@/lib/config";
import { ALL_DETAIL_FIELDS, bookingPayload, COMPANY_FIELDS, type Values } from "@/lib/form-fields";
import { checkStep, STEPS, stepOf, type StepId } from "@/lib/steps";
import type { Intake } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY: Values = Object.fromEntries([...ALL_DETAIL_FIELDS, "intakeId", "alternativeIntakeId", "email"].map((k) => [k, ""]));

type Outcome = { kind: "created" | "exists"; message: string; email: string };

type Docs = { passport?: File; coc?: File; signature?: SignatureValue };

/** What is missing or wrong on the documents and signature steps. */
function checkDocs(id: StepId, docs: Docs): Record<string, string> {
  const out: Record<string, string> = {};
  if (id === "documents") {
    for (const f of ["passport", "coc"] as const) {
      const file = docs[f];
      const problem = file ? checkDocFile(file) : f === "passport" ? "Add your passport data page" : "Add your Certificate of Competency";
      if (problem) out[f] = problem;
    }
    const total = (docs.passport?.size ?? 0) + (docs.coc?.size ?? 0) + (docs.signature?.file.size ?? 0);
    if (!Object.keys(out).length && total > MAX_TOTAL_BYTES)
      out.coc = `Your files add up to ${formatBytes(total)}. Together they must be under ${formatBytes(MAX_TOTAL_BYTES)}.`;
  }
  if (id === "signature" && !docs.signature) out.signature = "Add your signature: draw it or upload a photo";
  return out;
}

/**
 * The booking, as an eight-step wizard. Nothing is stored in the browser: the details live in memory
 * until "Book my place" sends them, and leaving the page asks first.
 */
type DeclarationId = "certify" | "terms" | "consent";

/** The registration form's three declarations, word for word. Ticked here, they are ticked "Yes" on the form. */
const DECLARATIONS: { id: DeclarationId; text: string }[] = [
  { id: "certify", text: "I certify that all information given in this application is complete and true." },
  { id: "terms", text: "I have read and understood the terms and conditions." },
  { id: "consent", text: "I give my consent to DP Nautical Ltd to retain my personal data in their records. These records will not be used for any purpose other than official." },
];

export function BookingForm() {
  const [intakes, setIntakes] = useState<Intake[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [values, setValues] = useState<Values>(EMPTY);
  const [company, setCompany] = useState(false);
  const [docs, setDocs] = useState<Docs>({});
  const [declared, setDeclared] = useState<Record<DeclarationId, boolean>>({ certify: false, terms: false, consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [index, setIndex] = useState(0);
  const [reached, setReached] = useState(0);
  const [dirty, setDirty] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opts = { withEmail: true, company };

  useEffect(() => {
    api<Intake[]>("GET", "/dpvm/intakes").then((r) => {
      if (r.ok && r.data) {
        setIntakes(r.data);
        if (r.data.length === 1) setValues((v) => ({ ...v, intakeId: r.data![0].id }));
      } else setLoadFailed(true);
    });
  }, []);

  // Typed details are only in memory: warn before they are lost
  useEffect(() => {
    if (!dirty || outcome) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, outcome]);

  const step = STEPS[index];

  const change = (name: string, value: string) => {
    setDirty(true);
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const pickDoc = <K extends keyof Docs>(name: K, value: Docs[K]) => {
    setDirty(true);
    setDocs((d) => ({ ...d, [name]: value }));
    setErrors((e) => {
      const problem = name !== "signature" && value ? checkDocFile(value as File) : null;
      return { ...e, [name]: problem ?? "" };
    });
  };

  /** Every check of a step: typed details, or the files. */
  const checkAt = (id: StepId) => ({ ...checkStep(id, values, opts), ...checkDocs(id, docs) });

  const toggleCompany = (on: boolean) => {
    setCompany(on);
    if (!on) {
      setValues((v) => ({ ...v, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.name, ""])) }));
      setErrors({});
    }
  };

  function go(i: number, focusField?: string) {
    setIndex(i);
    setReached((r) => Math.max(r, i));
    setFormError(null);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      const field = focusField && document.querySelector<HTMLElement>(`[name="${focusField}"]`);
      (field || heading.current)?.focus({ preventScroll: true });
    });
  }

  function next() {
    const found = checkAt(step.id);
    if (Object.keys(found).length) {
      setErrors(found);
      const first = Object.keys(found)[0];
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[name="${first}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      });
      return;
    }
    setErrors({});
    go(index + 1);
  }

  /** Jump to a step from the rail or the review: allowed backwards, or forwards when everything before is valid. */
  function jump(id: StepId) {
    const target = STEPS.findIndex((s) => s.id === id);
    if (target <= index) return go(target);
    for (let i = index; i < target; i++) {
      const found = checkAt(STEPS[i].id);
      if (Object.keys(found).length) {
        setErrors(found);
        return go(i, Object.keys(found)[0]);
      }
    }
    go(target);
  }

  const allDeclared = DECLARATIONS.every((d) => declared[d.id]);

  async function submit() {
    setFormError(null);
    // Re-check every step: the student may have come back and cleared something
    for (let i = 0; i < STEPS.length - 1; i++) {
      const found = checkAt(STEPS[i].id);
      if (Object.keys(found).length) {
        setErrors(found);
        return go(i, Object.keys(found)[0]);
      }
    }
    if (!allDeclared) return setFormError("Please tick all three declarations.");
    if (!captcha) return setFormError("Please complete the verification above.");
    // One upload: the details as JSON, then the three files
    const form = new FormData();
    form.append("data", JSON.stringify({ ...bookingPayload(values), declared: allDeclared, turnstileToken: captcha }));
    form.append("signatureMethod", docs.signature!.method);
    form.append("passport", docs.passport!);
    form.append("coc", docs.coc!);
    form.append("signature", docs.signature!.file);
    setBusy(true);
    const r = await api("POST", "/dpvm/bookings", { form });
    setBusy(false);
    if (r.ok) return setOutcome({ kind: r.status === 201 ? "created" : "exists", message: r.message, email: values.email.trim() });
    setResetSignal((n) => n + 1);
    if (r.status === 429) return setFormError("You have tried too many times. Please wait a few minutes and try again.");
    if (r.status === 413) return setFormError("Your files are too large to send. Please choose smaller ones.");
    const fields = Object.keys(r.fieldErrors);
    if (r.status === 400 && fields.length) {
      setErrors(r.fieldErrors);
      const target = STEPS.findIndex((s) => s.id === stepOf(fields[0]));
      if (target >= 0 && target < STEPS.length - 1) return go(target, fields[0]);
    }
    setFormError(fields.length ? "Please check your details." : r.message);
  }

  if (outcome) {
    return (
      <div className="mx-auto max-w-2xl">
        <StatusPanel icon={<MailCheck aria-hidden />} tone="bg-brand-50 text-brand-700"
          title={outcome.kind === "created" ? "Check your email" : "You are already booked"}>
          <p>{outcome.message} We sent your payment link to <strong className="text-foreground">{outcome.email}</strong>.</p>
          <ol className="mx-auto mt-6 grid max-w-md gap-2 text-left text-sm">
            {["Open the email and pay to confirm your place", "We fill in your registration form and sign it with your signature", "Check the finished form and approve it: we send it to the school"].map((t, i) => (
              <li key={t} className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-ink-soft">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm">
            No email after a few minutes? Check your spam folder, then write to{" "}
            <a className="font-semibold text-blue hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </StatusPanel>
      </div>
    );
  }

  if (loadFailed) return <div className="mx-auto max-w-2xl"><Alert variant="error" title="We could not load the course months">Please refresh the page or try again in a few minutes.</Alert></div>;
  if (!intakes) return <div className="mx-auto max-w-2xl"><Loading /></div>;
  if (!intakes.length) {
    return <div className="mx-auto max-w-2xl"><Alert variant="info" title="Registration is not open right now">There is no month open for booking. Please check back soon.</Alert></div>;
  }

  const last = index === STEPS.length - 1;
  const pct = Math.round(((index + 1) / STEPS.length) * 100);
  const common = { values, errors, onChange: change };

  return (
    <div ref={top} className="grid scroll-mt-24 gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
      {/* Progress: a rail on large screens */}
      <nav aria-label="Booking steps" className="hidden lg:block">
        <ol className="sticky top-24 space-y-1">
          {STEPS.map((s, i) => {
            const done = i < index;
            const current = i === index;
            const open = i <= reached;
            return (
              <li key={s.id}>
                <button type="button" disabled={!open} onClick={() => jump(s.id)} aria-current={current ? "step" : undefined}
                  className={cn("group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                    current ? "bg-surface font-semibold text-navy shadow-soft ring-1 ring-border" : open ? "text-ink-soft hover:bg-surface/70" : "cursor-default text-muted-foreground/70")}>
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold transition-colors",
                    current ? "border-navy bg-navy text-white" : done ? "border-brand-600 bg-brand-600 text-white" : "border-border-strong bg-surface")}>
                    {done && !current ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
                  </span>
                  {s.short}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="min-w-0">
        {/* Progress: a bar on small screens */}
        <div className="mb-4 lg:hidden">
          <div className="mb-2 flex items-center justify-between text-[13px] font-semibold">
            <span className="text-brand-700">Step {index + 1} of {STEPS.length}</span>
            <span className="text-muted-foreground">{step.short}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-navy/[0.07]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Booking progress">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <Card className="overflow-hidden">
          <div key={step.id} className="animate-slide-in">
            <header className="flex items-start gap-4 border-b border-border px-5 py-5 sm:px-8 sm:py-6">
              <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 sm:grid"><step.Icon className="size-5" aria-hidden /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">Step {index + 1} of {STEPS.length}</p>
                <h2 ref={heading} tabIndex={-1} className="mt-1 text-xl font-semibold outline-none sm:text-[1.4rem]">{step.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{step.lead}</p>
              </div>
            </header>

            <form noValidate onSubmit={(e) => { e.preventDefault(); if (last) submit(); else next(); }}>
              <div className="px-5 py-6 sm:px-8 sm:py-7">
                {step.id === "review" ? (
                  <div className="space-y-6">
                    <ReviewSummary values={values} intakes={intakes} company={company} onEdit={jump} />
                    <DocsSummary docs={docs} onEdit={jump} />
                    <fieldset>
                      <legend className="text-[13.5px] font-semibold text-navy">Declaration <span className="text-danger" aria-hidden>*</span></legend>
                      <p className="mt-1 text-[13px] text-muted-foreground">We mark "Yes" for each of these on your registration form, so you will not have to answer them again.</p>
                      <div className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border-strong">
                        {DECLARATIONS.map((d) => (
                          <label key={d.id} className={cn("flex cursor-pointer items-start gap-3 px-4 py-3.5 text-sm transition-colors",
                            declared[d.id] ? "bg-brand-50/60" : "bg-surface hover:bg-surface-2")}>
                            <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[var(--brand-600)]" checked={declared[d.id]}
                              onChange={(e) => setDeclared((v) => ({ ...v, [d.id]: e.target.checked }))} />
                            <span className="text-ink-soft">
                              {d.text}
                              {d.id === "terms" && (
                                <> <a href="/dpvm-terms.pdf" target="_blank" rel="noopener" className="font-semibold text-brand-700 underline underline-offset-2">Read the terms</a></>
                              )}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <Turnstile onToken={setCaptcha} resetSignal={resetSignal} />
                  </div>
                ) : step.id === "documents" ? (
                  <div className="space-y-4">
                    <DropZone field="passport" label={DOC_LABEL.passport} hint="The page with your photo. PDF, JPG or PNG, up to 5 MB"
                      file={docs.passport} error={errors.passport} onPick={(f) => pickDoc("passport", f)} />
                    <DropZone field="coc" label={DOC_LABEL.coc} hint="The certificate itself. PDF, JPG or PNG, up to 5 MB"
                      file={docs.coc} error={errors.coc} onPick={(f) => pickDoc("coc", f)} />
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                      Make sure every corner is in the picture and the text is sharp. iPhone HEIC photos are not accepted: switch the camera to
                      &ldquo;Most Compatible&rdquo; or share as JPG. We check every file for viruses before anyone opens it.
                    </p>
                  </div>
                ) : step.id === "signature" ? (
                  <SignatureInput value={docs.signature} error={errors.signature || undefined} onChange={(v) => pickDoc("signature", v)} />
                ) : (
                  <StepBody id={step.id} intakes={intakes} withEmail company={company} onToggleCompany={toggleCompany} {...common} />
                )}
                {formError && <Alert variant="error" className="mt-6">{formError}</Alert>}
              </div>

              <footer className="flex items-center justify-between gap-3 border-t border-border bg-surface-2 px-5 py-4 sm:px-8">
                {index > 0 ? (
                  <Button variant="ghost" onClick={() => go(index - 1)}><ArrowLeft /> Back</Button>
                ) : <span />}
                {last ? (
                  <Button type="submit" variant="brand" size="lg" loading={busy}>{busy ? "Booking..." : <>Book my place <ArrowRight /></>}</Button>
                ) : (
                  <Button type="submit" size="lg">Continue <ArrowRight /></Button>
                )}
              </footer>
            </form>
          </div>
        </Card>

        <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
          <Lock className="size-3.5" aria-hidden /> Your details are sent securely and only used for your registration.
        </p>
      </div>
    </div>
  );
}

/** The review step's documents panel: file names and the signature as it will appear. */
function DocsSummary({ docs, onEdit }: { docs: Docs; onEdit: (id: StepId) => void }) {
  const edit = (id: StepId) => (
    <button type="button" onClick={() => onEdit(id)}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold text-blue hover:bg-blue-50">
      <Pencil className="size-3.5" aria-hidden /> Edit
    </button>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <section className="rounded-xl border border-border bg-surface-2/60">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <h3 className="text-sm font-semibold">Documents</h3>{edit("documents")}
        </header>
        <ul className="space-y-2 px-4 py-3.5">
          {(["passport", "coc"] as const).map((f) => (
            <li key={f} className="flex min-w-0 items-center gap-2.5 text-sm">
              <FileCheck2 className="size-4 shrink-0 text-success" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">{DOC_LABEL[f]}</span>
                <span className="block truncate font-medium">{docs[f]?.name}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-xl border border-border bg-surface-2/60">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <h3 className="text-sm font-semibold">Signature</h3>{edit("signature")}
        </header>
        <div className="px-4 py-3.5">
          {docs.signature && (
            <span className="grid h-20 place-items-center overflow-hidden rounded-lg border border-border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={docs.signature.preview} alt="Your signature" className="max-h-full max-w-full object-contain p-1" />
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
