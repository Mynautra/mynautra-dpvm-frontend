"use client";

import {
  ArrowLeft, Ban, Check, CircleDollarSign, Download, FileText, History, Mail, MailCheck, MailPlus, Pause, Pencil, RotateCcw,
  Send, ShieldOff, Undo2, UploadCloud, BellRing,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { EditBookingSheet } from "@/components/admin/edit-booking-sheet";
import { BookingBadge, ConfirmDialog, LoadError, ReasonDialog, StatusBadge } from "@/components/admin/parts";
import { PageHeader, useAttention } from "@/components/admin/shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DescriptionList, EmptyState, Segmented } from "@/components/ui/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, Td, Th, THead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
  adminApi, ATTEMPT_STATUS, BOOKING_STATUS, DELIVERY_STATUS, FILE_KIND, FILE_STATUS, dateTime, fullName, initials, money, shortDate,
  useAdminData, type BookingDetail, type PaymentAttempt,
} from "@/lib/admin";
import type { ApiResult } from "@/lib/api";
import { COMPANY_FIELDS, POSITION_LABEL, sectionById } from "@/lib/form-fields";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

type Tab = "details" | "payments" | "documents" | "school" | "history";
type Action = "resendPayment" | "resendSubmission" | "resendSchool" | "cancel" | "reopen" | "reviewAgain" | "edit" | null;

export function BookingDetailView({ id }: { id: string }) {
  const toast = useToast();
  const attention = useAttention();
  const { data: b, result, reload } = useAdminData<BookingDetail>(`/bookings/${id}`);
  const [tab, setTab] = useState<Tab>("details");
  const [action, setAction] = useState<Action>(null);
  const [refund, setRefund] = useState<PaymentAttempt | null>(null);
  const [hold, setHold] = useState<string | null>(null);

  const done = (title: string) => (r: ApiResult<unknown>) => {
    toast({ kind: "success", title, body: r.message });
    reload();
    attention.refresh();
  };

  if (result && !result.ok) {
    return (
      <>
        <PageHeader title="Booking" back={<BackLink />} />
        <LoadError result={result} onRetry={reload} />
      </>
    );
  }

  if (!b) {
    return (
      <>
        <PageHeader title={<Skeleton className="h-8 w-64" />} back={<BackLink />} />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="mt-6 h-96 w-full rounded-2xl" />
      </>
    );
  }

  const name = fullName(b);
  const s = b.status;
  const live = s !== "CANCELLED" && s !== "REFUNDED" && s !== "EXPIRED";
  const latestSubmission = b.submissions.find((x) => !x.supersededAt) ?? b.submissions[0];
  const fileCount = latestSubmission?.files.filter((f) => !f.deletedAt).length ?? 0;

  return (
    <>
      <PageHeader
        back={<BackLink />}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-blue text-sm font-bold text-white">{initials(name)}</span>
            {name}
            <BookingBadge status={s} />
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1.5 hover:text-blue"><Mail className="size-3.5" aria-hidden />{b.email}</a>
            <span>{b.intake.label}{b.intake.startsOn && ` · starts ${shortDate(b.intake.startsOn)}`}</span>
            <span className="font-mono text-xs text-muted-foreground/80">{b.id}</span>
          </span>
        }
        actions={
          <>
            {s === "PENDING_PAYMENT" && <Button variant="outline" onClick={() => setAction("resendPayment")}><MailPlus /> Resend payment email</Button>}
            {s === "PAID" && <Button variant="outline" onClick={() => setAction("resendSubmission")}><MailPlus /> Resend review link</Button>}
            {s === "CHANGES_REQUESTED" && <Button variant="primary" onClick={() => setAction("reviewAgain")}><MailCheck /> Ask to review again</Button>}
            {(s === "SUBMITTED" || s === "SENT") && <Button variant="outline" onClick={() => setAction("resendSchool")}><Send /> Resend to school</Button>}
            {(s === "SUBMITTED" || s === "SENT" || s === "CHANGES_REQUESTED") && <Button variant="outline" onClick={() => setAction("reopen")}><RotateCcw /> Ask for new documents</Button>}
            {live && !b.sensitiveClearedAt && <Button variant="outline" onClick={() => setAction("edit")}><Pencil /> Edit</Button>}
            {live && <Button variant="danger-outline" onClick={() => setAction("cancel")}><Ban /> Cancel booking</Button>}
          </>
        }
      />

      <Progress b={b} />

      {s === "CHANGES_REQUESTED" && latestSubmission?.rejectedAt && (
        <Alert variant="error" title={`${b.firstName} reported a problem with the form`} className="mt-6">
          <p className="whitespace-pre-line">&ldquo;{latestSubmission.rejectionReason}&rdquo;</p>
          <p className="mt-2 text-[13px]">
            Reported {dateTime(latestSubmission.rejectedAt)}. Contact the student{b.whatsapp ? ` (WhatsApp ${String(b.whatsapp)})` : ""}, fix what is needed
            (Edit corrects details), then press <strong>Ask to review again</strong>. To have them give their documents again, use <strong>Ask for new documents</strong>.
          </p>
        </Alert>
      )}

      {b.sensitiveClearedAt && (
        <Alert variant="info" title="Sensitive details cleared" className="mt-6">
          Passport, ID and next-of-kin details were removed on {dateTime(b.sensitiveClearedAt)} under the retention policy.
        </Alert>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <Segmented<Tab> value={tab} onChange={setTab} items={[
            { value: "details", label: "Details" },
            { value: "payments", label: "Payments", count: b.paymentAttempts.length },
            { value: "documents", label: "Documents", count: fileCount },
            { value: "school", label: "School sends", count: b.deliveries.length },
            { value: "history", label: "History", count: b.statusEvents.length },
          ]} />

          <div key={tab} className="animate-fade">
            {tab === "details" && <Details b={b} />}
            {tab === "payments" && <Payments b={b} onRefund={setRefund} />}
            {tab === "documents" && <Documents b={b} />}
            {tab === "school" && <SchoolSends b={b} onHold={setHold} onReleased={done("Sending to the school")} />}
            {tab === "history" && <Timeline b={b} />}
          </div>
        </div>

        <aside className="space-y-6">
          <EmailsCard b={b} />
          <RemindersCard b={b} />
        </aside>
      </div>

      {/* Dialogs */}
      <ConfirmDialog open={action === "resendPayment"} onClose={() => setAction(null)} icon={<MailPlus />}
        title="Resend the payment email?" confirmLabel="Resend email"
        description={<p>{b.firstName} gets a new email with a fresh payment link. Links sent earlier keep working.</p>}
        run={() => adminApi("POST", `/bookings/${b.id}/resend-payment-email`)} onDone={done("Payment email sent")} />
      <ConfirmDialog open={action === "resendSubmission"} onClose={() => setAction(null)} icon={<MailPlus />}
        title="Resend the review link?" confirmLabel="Resend email"
        description={<p>{b.firstName} gets the &ldquo;payment received&rdquo; email again, with the link to review and approve the registration form.</p>}
        run={() => adminApi("POST", `/bookings/${b.id}/resend-submission-email`)} onDone={done("Review link sent")} />
      <ConfirmDialog open={action === "resendSchool"} onClose={() => setAction(null)} icon={<Send />}
        title="Send the documents to the school again?" confirmLabel="Schedule send"
        description={<p>The latest documents are sent to the school again, marked as &ldquo;Resent&rdquo;. It goes out after the usual short delay, so you can still hold it.</p>}
        run={() => adminApi("POST", `/bookings/${b.id}/resend-to-school`)} onDone={done("Send scheduled")} />
      <ReasonDialog open={action === "reopen"} onClose={() => setAction(null)} icon={<UploadCloud />}
        title="Ask for new documents?" confirmLabel="Ask for new documents" placeholder="For example: the passport scan is unreadable"
        description={`${b.firstName} gets a new review link and adds the passport, CoC and signature again, then approves the new form. Sends still waiting are skipped. The current documents stay on record.`}
        run={(reason) => adminApi("POST", `/bookings/${b.id}/reopen-submission`, { reason })} onDone={done("New documents requested")} />
      <ReasonDialog open={action === "reviewAgain"} onClose={() => setAction(null)} icon={<MailCheck />}
        title="Ask the student to review again?" confirmLabel="Send review link" placeholder="For example: corrected the date of birth after a call"
        description={`${b.firstName} gets a new link to check the form and approve it. The documents stay as they are. Your note goes in the history.`}
        run={(reason) => adminApi("POST", `/bookings/${b.id}/review-again`, { reason })} onDone={done("Review link sent")} />
      <ReasonDialog open={action === "cancel"} onClose={() => setAction(null)} icon={<Ban />} danger
        title="Cancel this booking?" confirmLabel="Cancel booking" placeholder="For example: the student asked to withdraw"
        description="The student's links stop working and they get an email. A paid booking still needs a refund afterwards."
        run={(reason) => adminApi<{ refundNeeded: boolean; emailSent: boolean }>("POST", `/bookings/${b.id}/cancel`, { reason })}
        onDone={(r) => {
          const d = r.data as { refundNeeded?: boolean; emailSent?: boolean } | null;
          toast({ kind: "success", title: "Booking cancelled", body: d?.emailSent === false ? "The email to the student failed. Contact them directly." : "The student has been emailed." });
          if (d?.refundNeeded) toast({ kind: "info", title: "Refund needed", body: "Open the Payments tab to refund what was paid." });
          reload();
        }} />
      <RefundDialog attempt={refund} onClose={() => setRefund(null)} onDone={done("Refund started")} />
      <ReasonDialog open={hold !== null} onClose={() => setHold(null)} icon={<Pause />}
        title="Hold this school send?" confirmLabel="Hold send" placeholder="For example: checking the CoC scan before it goes out"
        description="The documents will not go to the school until you press Send to school."
        run={(reason) => adminApi("POST", `/deliveries/${hold}/hold`, { reason })} onDone={done("Send held")} />
      <EditBookingSheet open={action === "edit"} booking={b} onClose={() => setAction(null)} onSaved={() => { toast({ kind: "success", title: "Details saved" }); reload(); }} />
    </>
  );
}

function BackLink() {
  return (
    <Link href="/admin/bookings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-navy">
      <ArrowLeft className="size-4" aria-hidden /> Bookings
    </Link>
  );
}

/** Booked → Paid → Documents → Sent, with dates; a cancelled or refunded booking shows where it stopped. */
function Progress({ b }: { b: BookingDetail }) {
  const steps = [
    { label: "Booked", at: b.createdAt, Icon: FileText },
    { label: "Paid", at: b.paidAt, Icon: CircleDollarSign },
    { label: "Form approved", at: b.submittedAt, Icon: UploadCloud },
    { label: "Sent to school", at: b.sentAt, Icon: Send },
  ];
  const stopped = b.status === "CANCELLED" || b.status === "REFUNDED" || b.status === "EXPIRED";
  return (
    <Card className="p-5 sm:px-6">
      <ol className="grid gap-4 sm:grid-cols-4 sm:gap-0">
        {steps.map((st, i) => {
          const reached = Boolean(st.at);
          return (
            <li key={st.label} className="relative flex items-center gap-3 sm:flex-col sm:items-start sm:pr-3">
              {i < steps.length - 1 && (
                <span aria-hidden className={cn("absolute left-[19px] top-10 hidden h-px sm:left-12 sm:right-2 sm:top-5 sm:block", reached && steps[i + 1].at ? "bg-brand-600" : "bg-border-strong")} />
              )}
              <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2",
                reached ? "border-brand-600 bg-brand-600 text-white" : "border-border-strong bg-surface text-muted-foreground")}>
                {reached ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <st.Icon className="size-4" aria-hidden />}
              </span>
              <span>
                <span className={cn("block whitespace-nowrap text-sm font-semibold", reached ? "text-navy" : "text-muted-foreground")}>{st.label}</span>
                <span className="block whitespace-nowrap text-[12.5px] text-muted-foreground" title={reached ? dateTime(st.at) : undefined}>{reached ? shortDate(st.at) : "Not yet"}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {stopped && (
        <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-sm">
          <ShieldOff className="size-4 text-danger" aria-hidden />
          <span className="text-ink-soft">{BOOKING_STATUS[b.status].label}{b.cancelledAt && ` on ${dateTime(b.cancelledAt)}`}</span>
        </div>
      )}
    </Card>
  );
}

function Details({ b }: { b: BookingDetail }) {
  const v = (k: string) => {
    const x = b[k];
    if (x === null || x === undefined || x === "") return "";
    if (k === "position") return b.position === "OTHER" ? String(b.positionOther ?? "Other") : POSITION_LABEL[String(x)] ?? String(x);
    if (k.endsWith("Expiry")) return shortDate(String(x));
    return String(x);
  };
  const group = (id: "you" | "seafaring" | "id" | "address" | "kin") =>
    sectionById(id).fields.map((f) => ({ label: f.label, value: v(f.name), wide: f.wide }));
  const hasCompany = COMPANY_FIELDS.some((f) => b[f.name]);
  const sections: { title: string; items: { label: string; value: ReactNode; wide?: boolean }[] }[] = [
    {
      title: "Course",
      items: [
        { label: "Preferred month", value: b.intake.label },
        { label: "Alternative month", value: b.alternativeIntake?.label ?? "" },
      ],
    },
    { title: "About the student", items: [...group("you").slice(0, 3), { label: "Email", value: b.email }, ...group("you").slice(3)] },
    { title: "Certificate", items: group("seafaring") },
    { title: "Passport and identity", items: group("id") },
    { title: "Delivery address", items: group("address") },
    { title: "Next of kin", items: group("kin") },
    {
      title: "Sponsor",
      items: hasCompany ? COMPANY_FIELDS.map((f) => ({ label: f.label, value: v(f.name), wide: f.wide })) : [{ label: "Paid by", value: "The student" }],
    },
  ];
  return (
    <Card>
      {sections.map((sec, i) => (
        <section key={sec.title} className={cn("px-6 py-5", i > 0 && "border-t border-border")}>
          <h3 className="mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{sec.title}</h3>
          <DescriptionList items={sec.items} className="lg:grid-cols-3" />
        </section>
      ))}
    </Card>
  );
}

function Payments({ b, onRefund }: { b: BookingDetail; onRefund: (p: PaymentAttempt) => void }) {
  if (!b.paymentAttempts.length) {
    return <Card><EmptyState icon={<CircleDollarSign />} title="No payment attempts" body="Attempts appear when the student opens checkout." /></Card>;
  }
  return (
    <Card className="overflow-hidden">
      <Table>
        <THead><tr><Th>Attempt</Th><Th>Status</Th><Th className="text-right">Amount</Th><Th>Started</Th><Th className="text-right"><span className="sr-only">Action</span></Th></tr></THead>
        <tbody>
          {[...b.paymentAttempts].reverse().map((p) => {
            const refundable = p.amountMinor - p.refundedMinor;
            const canRefund = (p.status === "SUCCEEDED" || p.status === "PARTIALLY_REFUNDED") && refundable > 0;
            return (
              <Tr key={p.id}>
                <Td>
                  <span className="flex items-center gap-2 font-semibold text-navy">
                    {p.gateway === "STRIPE" ? "Stripe" : "Paystack"}
                    {p.isDuplicate && <Badge tone="danger" dot={false}>Duplicate</Badge>}
                  </span>
                  <span className="block font-mono text-[11.5px] text-muted-foreground">{p.gatewayPaymentRef ?? p.gatewaySessionRef?.slice(0, 24) ?? p.id}</span>
                  {p.failureReason && <span className="block text-[12.5px] text-danger">{p.failureReason}</span>}
                </Td>
                <Td><StatusBadge map={ATTEMPT_STATUS} status={p.status} /></Td>
                <Td className="num text-right">
                  <span className="block font-semibold text-navy">{money(p.amountMinor, p.currency)}</span>
                  {p.refundedMinor > 0 && <span className="block text-[12px] text-danger">{money(p.refundedMinor, p.currency)} refunded</span>}
                </Td>
                <Td className="text-[13px] text-muted-foreground">{dateTime(p.createdAt)}</Td>
                <Td className="text-right">
                  {canRefund ? <Button size="sm" variant="outline" onClick={() => onRefund(p)}><Undo2 /> Refund</Button> : <span className="text-muted-foreground/60">—</span>}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}

export function RefundDialog({ attempt, onClose, onDone }: { attempt: Pick<PaymentAttempt, "id" | "amountMinor" | "refundedMinor" | "currency"> | null; onClose: () => void; onDone: (r: ApiResult<unknown>) => void }) {
  const [amount, setAmount] = useState("");
  const refundable = attempt ? attempt.amountMinor - attempt.refundedMinor : 0;
  return (
    <ReasonDialog open={attempt !== null} onClose={() => { setAmount(""); onClose(); }} icon={<Undo2 />} danger
      title="Refund this payment?" confirmLabel="Refund" placeholder="For example: booking cancelled at the student's request"
      description={attempt ? <>Up to <strong className="text-navy">{money(refundable, attempt.currency)}</strong> can be refunded. The student is emailed once the provider confirms.</> : undefined}
      extra={attempt && (
        <Field id="refund-amount" label={`Amount (${attempt.currency})`} optional hint={`Leave empty to refund the full ${money(refundable, attempt.currency)}`}>
          <Input id="refund-amount" inputMode="decimal" placeholder={(refundable / 100).toFixed(2)} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      )}
      run={async (reason) => {
        if (!attempt) return null;
        const body: Record<string, unknown> = { reason, idempotencyKey: `ui-${attempt.id.slice(-12)}-${Date.now().toString(36)}` };
        if (amount.trim()) {
          const minor = Math.round(Number(amount.replace(/[^0-9.]/g, "")) * 100);
          if (!minor || minor < 1 || minor > refundable) {
            return { ok: false, status: 400, message: `Enter an amount between 0.01 and ${(refundable / 100).toFixed(2)}.`, data: null, fieldErrors: {}, fileProblems: [], pagination: null };
          }
          body.amountMinor = minor;
        }
        return adminApi("POST", `/payments/${attempt.id}/refund`, body);
      }}
      onDone={(r) => { setAmount(""); onDone(r); }} />
  );
}

function Documents({ b }: { b: BookingDetail }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  async function open(fileId: string) {
    setBusy(fileId);
    const r = await adminApi<{ url: string }>("GET", `/files/${fileId}/download`);
    setBusy(null);
    if (r.ok && r.data) window.open(r.data.url, "_blank", "noopener");
    else toast({ kind: "error", title: "Could not open the file", body: r.message });
  }
  if (!b.submissions.length) {
    return <Card><EmptyState icon={<UploadCloud />} title="No documents" body="Bookings made before documents were taken at booking have none until the student adds them." /></Card>;
  }
  return (
    <div className="space-y-4">
      {[...b.submissions].sort((x, y) => y.attemptNo - x.attemptNo).map((sub) => (
        <Card key={sub.id} className={cn("overflow-hidden", sub.supersededAt && "opacity-75")}>
          <CardHeader title={`Documents ${sub.attemptNo}`}
            description={[
              `Given ${dateTime(sub.submittedAt)}`,
              sub.signatureMethod && `signature ${sub.signatureMethod === "DRAWN" ? "drawn on the pad" : "uploaded as a photo"}`,
            ].filter(Boolean).join(" · ")}
            actions={<span className="flex flex-wrap gap-2">
              {sub.approvedAt && <Badge tone="success">Form approved {shortDate(sub.approvedAt)}</Badge>}
              {sub.rejectedAt && !sub.approvedAt && <Badge tone="danger">Problem reported</Badge>}
              {sub.supersededAt ? <Badge tone="neutral">Replaced</Badge> : <Badge tone="brand">Current</Badge>}
            </span>} />
          <ul className="divide-y divide-border">
            {sub.files.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-6 py-3.5">
                <span className="grid size-9 place-items-center rounded-lg bg-surface-2 text-ink-soft"><FileText className="size-4" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-navy">{FILE_KIND[f.kind] ?? f.kind}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{f.mimeType.split("/")[1]?.toUpperCase()} · {formatBytes(f.sizeBytes)}{f.scanDetail && ` · ${f.scanDetail}`}</span>
                </span>
                <StatusBadge map={FILE_STATUS} status={f.deletedAt ? "DELETED" : f.status} />
                <Button size="sm" variant="outline" disabled={Boolean(f.deletedAt) || f.status !== "CLEAN"} loading={busy === f.id} onClick={() => open(f.id)}>
                  {busy !== f.id && <Download />} Open
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

function SchoolSends({ b, onHold, onReleased }: { b: BookingDetail; onHold: (id: string) => void; onReleased: (r: ApiResult<unknown>) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  if (!b.deliveries.length) {
    return <Card><EmptyState icon={<Send />} title="Nothing sent to the school yet" body="A send is scheduled once the documents pass the scan." /></Card>;
  }
  async function release(id: string) {
    setBusy(id);
    const r = await adminApi("POST", `/deliveries/${id}/release`);
    setBusy(null);
    if (r.ok) onReleased(r);
    else toast({ kind: "error", title: "Could not send to the school", body: r.message });
  }
  return (
    <Card className="overflow-hidden">
      <Table>
        <THead><tr><Th>Send</Th><Th>Status</Th><Th>Due</Th><Th>Sent</Th><Th className="text-right">Action</Th></tr></THead>
        <tbody>
          {[...b.deliveries].sort((x, y) => y.createdAt.localeCompare(x.createdAt)).map((d) => (
            <Tr key={d.id}>
              <Td>
                <span className="font-semibold text-navy">#{d.sequence}</span>
                <span className="block text-[12.5px] text-muted-foreground">{d.attempts} attempt{d.attempts === 1 ? "" : "s"}</span>
                {d.lastError && <span className="block max-w-xs truncate text-[12.5px] text-danger" title={d.lastError}>{d.lastError}</span>}
              </Td>
              <Td><StatusBadge map={DELIVERY_STATUS} status={d.status} /></Td>
              <Td className="text-[13px] text-muted-foreground">{dateTime(d.dueAt)}</Td>
              <Td className="text-[13px] text-muted-foreground">{d.sentAt ? dateTime(d.sentAt) : "—"}</Td>
              <Td className="text-right">
                {d.status === "SCHEDULED" ? <Button size="sm" variant="outline" onClick={() => onHold(d.id)}><Pause /> Hold</Button>
                  : d.status === "HELD" ? <Button size="sm" variant="subtle" loading={busy === d.id} onClick={() => release(d.id)}>{busy !== d.id && <Send />} Send to school</Button>
                    : <span className="text-muted-foreground/60">—</span>}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}

function Timeline({ b }: { b: BookingDetail }) {
  const events = [...b.statusEvents].reverse();
  return (
    <Card className="p-6">
      <ol className="relative space-y-6 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-border">
        {events.map((e) => {
          const st = BOOKING_STATUS[e.toStatus as keyof typeof BOOKING_STATUS];
          return (
            <li key={e.id} className="relative flex gap-4">
              <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-border bg-surface text-muted-foreground">
                <History className="size-3.5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {e.fromStatus && <><StatusBadge map={BOOKING_STATUS} status={e.fromStatus} /><span className="text-muted-foreground">→</span></>}
                  {st ? <BookingBadge status={e.toStatus as keyof typeof BOOKING_STATUS} /> : <Badge>{e.toStatus}</Badge>}
                </div>
                {e.note && <p className="mt-1.5 text-sm text-ink-soft">{e.note}</p>}
                <p className="mt-1 text-[12.5px] text-muted-foreground">
                  {dateTime(e.createdAt)} · {e.actor === "STUDENT" ? "Student" : e.actor === "ADMIN" ? "Admin" : e.actor === "SYSTEM" ? "System" : e.actor.toLowerCase()}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function EmailsCard({ b }: { b: BookingDetail }) {
  const rows = [
    { label: "Payment email", at: b.paymentEmailSentAt, tries: b.paymentEmailAttempts, show: true },
    { label: "Payment received email", at: b.confirmationEmailSentAt, tries: b.confirmationEmailAttempts, show: Boolean(b.paidAt) },
  ].filter((r) => r.show);
  return (
    <Card>
      <CardHeader title="Emails" icon={<Mail />} />
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 px-6 py-3.5">
            <span>
              <span className="block text-sm font-medium text-navy">{r.label}</span>
              <span className="block text-[12.5px] text-muted-foreground">{r.at ? dateTime(r.at) : `${r.tries} attempt${r.tries === 1 ? "" : "s"}, not confirmed`}</span>
            </span>
            {r.at ? <Badge tone="success">Sent</Badge> : <Badge tone="danger">Not sent</Badge>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

const REMINDER: Record<string, string> = {
  UNPAID_1H: "Payment reminder · 1 hour",
  UNPAID_24H: "Payment reminder · 1 day",
  UNPAID_3D: "Payment reminder · 3 days",
  UNPAID_7D: "Payment reminder · 7 days",
  UNSUBMITTED_24H: "Upload reminder · 1 day",
  UNSUBMITTED_3D: "Upload reminder · 3 days",
  UNSUBMITTED_7D: "Upload reminder · 7 days",
  UNSUBMITTED_14D: "Upload reminder · 14 days",
};

/** A planned reminder whose stage has passed: the job cancels it when it falls due instead of sending it. */
function stale(kind: string, status: string) {
  if (kind.startsWith("UNPAID")) return status !== "PENDING_PAYMENT";
  if (kind.startsWith("UNSUBMITTED")) return status !== "PAID";
  return false;
}

function RemindersCard({ b }: { b: BookingDetail }) {
  return (
    <Card>
      <CardHeader title="Reminders" icon={<BellRing />} />
      {!b.reminders.length ? <p className="px-6 py-5 text-sm text-muted-foreground">No reminders planned.</p> : (
        <ul className="divide-y divide-border">
          {b.reminders.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-6 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm text-navy">{REMINDER[r.kind] ?? r.kind.replace(/_/g, " ").toLowerCase()}</span>
                <span className="block text-[12.5px] text-muted-foreground">{dateTime(r.sentAt ?? r.cancelledAt ?? r.dueAt)}</span>
              </span>
              {r.sentAt ? <Badge tone="success">Sent</Badge> : r.cancelledAt ? <Badge tone="neutral">Cancelled</Badge>
                : stale(r.kind, b.status) ? <Badge tone="neutral" dot={false}>Will be skipped</Badge> : <Badge tone="blue">Planned</Badge>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
