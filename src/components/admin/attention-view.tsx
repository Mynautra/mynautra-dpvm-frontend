"use client";

import { CheckCircle2, Copy, ExternalLink, FileWarning, MailPlus, MailWarning, MessageSquareWarning, RefreshCw, Send, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { RefundDialog } from "@/components/admin/booking-detail";
import { BookingBadge, LoadError, Person, StatusBadge } from "@/components/admin/parts";
import { PageHeader, stuckCount, useAttention } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, Td, Th, THead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
  adminApi, ago, DELIVERY_STATUS, FILE_KIND, FILE_STATUS, money, useAdminData, type PaymentRow, type Stuck,
} from "@/lib/admin";

export function AttentionView() {
  const toast = useToast();
  const attention = useAttention();
  const stuck = useAdminData<Stuck>("/stuck");
  const dups = useAdminData<PaymentRow[]>("/payments/duplicates?limit=50");
  const [busy, setBusy] = useState<string | null>(null);
  const [refund, setRefund] = useState<PaymentRow | null>(null);

  const reload = () => { stuck.reload(); dups.reload(); attention.refresh(); };

  async function act(key: string, path: string, title: string) {
    setBusy(key);
    const r = await adminApi("POST", path);
    setBusy(null);
    toast(r.ok ? { kind: "success", title, body: r.message } : { kind: "error", title: "That did not work", body: r.message });
    if (r.ok) reload();
  }

  const s = stuck.data;
  const openDups = dups.data?.filter((p) => p.refundableMinor > 0) ?? [];
  const total = stuckCount(s) + openDups.length;

  return (
    <>
      <PageHeader title="Needs attention" description="What the system could not finish on its own. Each list shows the oldest first."
        actions={<Button variant="outline" onClick={reload}><RefreshCw /> Refresh</Button>} />
      <LoadError result={stuck.result} onRetry={stuck.reload} />

      {!s ? <div className="space-y-6">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
        : total === 0 ? (
          <Card><EmptyState icon={<CheckCircle2 className="text-success" />} title="Nothing needs you right now"
            body="Every email, payment, scan and school send has gone through. This page checks again whenever you open it." /></Card>
        ) : (
          <div className="space-y-6">
            <Section icon={<MessageSquareWarning />} title="Problems reported by students"
              description="The student said something is wrong with the generated form instead of approving it. Contact them, then open the booking to ask them to review again."
              count={s.changesRequested?.length ?? 0}>
              <Table>
                <THead><tr><Th>Student</Th><Th>What they wrote</Th><Th>Reported</Th><Th className="text-right">Open</Th></tr></THead>
                <tbody>{(s.changesRequested ?? []).map((b) => (
                  <Tr key={b.bookingId}>
                    <Td><Person name={b.name} email={b.email} /><span className="block text-[12.5px] text-muted-foreground">WhatsApp {b.whatsapp}</span></Td>
                    <Td className="max-w-sm whitespace-pre-line text-[13px] text-ink-soft">{b.reason ?? "—"}</Td>
                    <Td className="text-muted-foreground">{ago(b.reportedAt)}</Td>
                    <Td className="text-right"><Row bookingId={b.bookingId} /></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<MailWarning />} title="Payment emails not sent" description="Booked, but the email with the payment link was not confirmed as sent." count={s.paymentEmailsNotSent.length}>
              <Table>
                <THead><tr><Th>Student</Th><Th>Status</Th><Th>Tries</Th><Th>Booked</Th><Th className="text-right">Fix</Th></tr></THead>
                <tbody>{s.paymentEmailsNotSent.map((b) => (
                  <Tr key={b.bookingId}>
                    <Td><Person name={b.name} email={b.email} /></Td>
                    <Td><BookingBadge status={b.status} /></Td>
                    <Td className="num">{b.attempts}</Td>
                    <Td className="text-muted-foreground">{ago(b.createdAt)}</Td>
                    <Td className="text-right"><Row bookingId={b.bookingId}>
                      <Button size="sm" variant="outline" loading={busy === b.bookingId} onClick={() => act(b.bookingId, `/admin/dpvm/bookings/${b.bookingId}/resend-payment-email`, "Payment email sent")}><MailPlus /> Resend</Button>
                    </Row></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<MailWarning />} title="Payment received emails not sent" description="Paid, but the email with the link to review and approve the form was not confirmed as sent." count={s.confirmationEmailsNotSent.length}>
              <Table>
                <THead><tr><Th>Student</Th><Th>Status</Th><Th>Tries</Th><Th>Paid</Th><Th className="text-right">Fix</Th></tr></THead>
                <tbody>{s.confirmationEmailsNotSent.map((b) => (
                  <Tr key={b.bookingId}>
                    <Td><Person name={b.name} email={b.email} /></Td>
                    <Td><BookingBadge status={b.status} /></Td>
                    <Td className="num">{b.attempts}</Td>
                    <Td className="text-muted-foreground">{ago(b.paidAt)}</Td>
                    <Td className="text-right"><Row bookingId={b.bookingId}>
                      <Button size="sm" variant="outline" loading={busy === b.bookingId} onClick={() => act(b.bookingId, `/admin/dpvm/bookings/${b.bookingId}/resend-submission-email`, "Email sent")}><MailPlus /> Resend</Button>
                    </Row></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<Send />} title="School sends" description="Failed, skipped, held (waiting for you to send), or more than an hour late." count={s.deliveries.length}>
              <Table>
                <THead><tr><Th>Send</Th><Th>Status</Th><Th>Problem</Th><Th>Due</Th><Th className="text-right">Fix</Th></tr></THead>
                <tbody>{s.deliveries.map((d) => (
                  <Tr key={d.deliveryId}>
                    <Td className="font-semibold text-navy">#{d.sequence} <span className="font-normal text-muted-foreground">· {d.attempts} tries</span></Td>
                    <Td><StatusBadge map={DELIVERY_STATUS} status={d.status} /></Td>
                    <Td className="max-w-xs truncate text-[13px] text-danger" title={d.lastError ?? ""}>{d.lastError ?? "—"}</Td>
                    <Td className="text-muted-foreground">{ago(d.dueAt)}</Td>
                    <Td className="text-right"><Row bookingId={d.bookingId}>
                      {d.status === "HELD" && <Button size="sm" variant="subtle" loading={busy === d.deliveryId} onClick={() => act(d.deliveryId, `/admin/dpvm/deliveries/${d.deliveryId}/release`, "Sending to the school")}><Send /> Send to school</Button>}
                    </Row></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<FileWarning />} title="Files waiting for the scan" description="Uploaded more than an hour ago and not yet cleared by the virus scan." count={s.filesWaitingForScan.length}>
              <Table>
                <THead><tr><Th>File</Th><Th>Status</Th><Th>Detail</Th><Th>Uploaded</Th><Th className="text-right">Open</Th></tr></THead>
                <tbody>{s.filesWaitingForScan.map((f) => (
                  <Tr key={f.fileId}>
                    <Td className="font-semibold text-navy">{FILE_KIND[f.kind] ?? f.kind}</Td>
                    <Td><StatusBadge map={FILE_STATUS} status={f.status} /></Td>
                    <Td className="text-[13px] text-muted-foreground">{f.detail ?? "—"}</Td>
                    <Td className="text-muted-foreground">{ago(f.since)}</Td>
                    <Td className="text-right"><Row bookingId={f.bookingId} /></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<Send />} title="Clean documents never sent" description="Every file passed the scan, but no school send was ever scheduled." count={s.cleanButNeverScheduled.length}>
              <Table>
                <THead><tr><Th>Submission</Th><Th>Submitted</Th><Th className="text-right">Fix</Th></tr></THead>
                <tbody>{s.cleanButNeverScheduled.map((x) => (
                  <Tr key={x.submissionId}>
                    <Td className="font-mono text-xs text-muted-foreground">{x.submissionId}</Td>
                    <Td className="text-muted-foreground">{ago(x.submittedAt)}</Td>
                    <Td className="text-right"><Row bookingId={x.bookingId}>
                      <Button size="sm" variant="outline" loading={busy === x.submissionId} onClick={() => act(x.submissionId, `/admin/dpvm/bookings/${x.bookingId}/resend-to-school`, "Send scheduled")}><Send /> Send to school</Button>
                    </Row></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>

            <Section icon={<Copy />} title="Duplicate payments to refund" description="A student paid twice. Refund the extra payment." count={openDups.length}>
              <Table>
                <THead><tr><Th>Student</Th><Th className="text-right">Refundable</Th><Th>Paid</Th><Th className="text-right">Fix</Th></tr></THead>
                <tbody>{openDups.map((p) => (
                  <Tr key={p.id}>
                    <Td><Person name={p.student.name} email={p.student.email} /></Td>
                    <Td className="num text-right font-semibold text-navy">{money(p.refundableMinor, p.currency)}</Td>
                    <Td className="text-muted-foreground">{ago(p.paidAt ?? p.createdAt)}</Td>
                    <Td className="text-right"><Row bookingId={p.bookingId}>
                      <Button size="sm" variant="outline" onClick={() => setRefund(p)}><Undo2 /> Refund</Button>
                    </Row></Td>
                  </Tr>
                ))}</tbody>
              </Table>
            </Section>
          </div>
        )}

      <RefundDialog attempt={refund} onClose={() => setRefund(null)} onDone={(r) => { toast({ kind: "success", title: "Refund started", body: r.message }); reload(); }} />
    </>
  );
}

function Section({ icon, title, description, count, children }: { icon: ReactNode; title: string; description: string; count: number; children: ReactNode }) {
  if (!count) return null;
  return (
    <Card className="overflow-hidden">
      <CardHeader icon={icon} title={<span className="flex items-center gap-2">{title}<span className="num rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">{count}</span></span>} description={description} />
      {children}
    </Card>
  );
}

function Row({ bookingId, children }: { bookingId: string; children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {children}
      <Link href={`/admin/bookings/${bookingId}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-navy/5 hover:text-navy" aria-label="Open booking" title="Open booking">
        <ExternalLink className="size-4" />
      </Link>
    </span>
  );
}
