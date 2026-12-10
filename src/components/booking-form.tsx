"use client";

import { MailCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CompanySection, DetailSections, MonthFields } from "@/components/details-fields";
import { Loading } from "@/components/link-states";
import { Turnstile } from "@/components/turnstile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";
import { ALL_DETAIL_FIELDS, bookingPayload, COMPANY_FIELDS, type Values } from "@/lib/form-fields";
import type { Intake } from "@/lib/types";

const EMPTY: Values = Object.fromEntries([...ALL_DETAIL_FIELDS, "intakeId", "alternativeIntakeId", "email"].map((k) => [k, ""]));
EMPTY.position = "MARINE_ENGINEER";

type Outcome = { kind: "created" | "exists"; message: string; email: string };

export function BookingForm() {
  const [intakes, setIntakes] = useState<Intake[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [values, setValues] = useState<Values>(EMPTY);
  const [company, setCompany] = useState(false);
  const [declared, setDeclared] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Intake[]>("GET", "/dpvm/intakes").then((r) => {
      if (r.ok && r.data) {
        setIntakes(r.data);
        setValues((v) => ({ ...v, intakeId: r.data![0]?.id ?? "" }));
      } else setLoadFailed(true);
    });
  }, []);

  const change = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const toggleCompany = (on: boolean) => {
    setCompany(on);
    if (!on) setValues((v) => ({ ...v, ...Object.fromEntries(COMPANY_FIELDS.map((f) => [f.name, ""])) }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    if (!captcha) return fail("Please complete the verification below.", {});
    setBusy(true);
    const r = await api("POST", "/dpvm/bookings", {
      body: { ...bookingPayload(values), declared, turnstileToken: captcha },
    });
    setBusy(false);
    if (r.ok) return setOutcome({ kind: r.status === 201 ? "created" : "exists", message: r.message, email: values.email.trim() });
    setResetSignal((n) => n + 1);
    if (r.status === 429) return fail("You have tried too many times. Please wait a few minutes and try again.", {});
    fail(r.status === 400 && Object.keys(r.fieldErrors).length ? "Please check the highlighted fields." : r.message, r.fieldErrors);
  }

  function fail(message: string, fields: Record<string, string>) {
    setFormError(message);
    setErrors(fields);
    setTimeout(() => {
      const first = document.querySelector<HTMLElement>("[aria-invalid=true]");
      (first ?? errorRef.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.focus({ preventScroll: true });
    }, 50);
  }

  if (outcome) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-tint text-brand"><MailCheck className="size-7" aria-hidden /></span>
          <h2 className="text-2xl font-semibold">{outcome.kind === "created" ? "Check your email" : "You are already booked"}</h2>
          <p className="max-w-md text-muted-foreground">
            {outcome.message} We sent the payment link to <strong className="text-foreground">{outcome.email}</strong>.
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            No email after a few minutes? Check your spam folder, then write to{" "}
            <a className="font-medium text-brand hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loadFailed) return <Alert variant="error" title="We could not load the course months">Please refresh the page or try again in a few minutes.</Alert>;
  if (!intakes) return <Loading />;
  if (!intakes.length) {
    return <Alert variant="info" title="Registration is not open right now">There is no month open for booking. Please check back soon.</Alert>;
  }

  const common = { values, errors, onChange: change };
  return (
    <Card>
      <CardContent className="p-5 sm:p-8">
        <form onSubmit={submit} className="space-y-8" noValidate={false}>
          <MonthFields intakes={intakes} {...common} />
          <DetailSections emailField {...common} />
          <CompanySection enabled={company} onToggle={toggleCompany} {...common} />

          <div className="space-y-5 border-t pt-6">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" required className="mt-0.5 size-4 accent-[var(--primary)]" checked={declared} onChange={(e) => setDeclared(e.target.checked)} />
              <span>I confirm that the details above are correct and match my passport and Certificate of Competency.</span>
            </label>
            <Turnstile onToken={setCaptcha} resetSignal={resetSignal} />
            <div ref={errorRef}>{formError && <Alert variant="error">{formError}</Alert>}</div>
            <Button type="submit" size="lg" className="w-full sm:w-auto" loading={busy}>
              {busy ? "Booking..." : "Book my place"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Next you will get an email with a link to pay. Your place is confirmed once the payment goes through.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
