"use client";

import {
  ArrowRight, ArrowUpRight, BellRing, CalendarRange, CheckCircle2, Copy, MailWarning, MessageSquareWarning, PoundSterling, RefreshCw, Send, Users, Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookingBadge, LoadError, Person, StatCard } from "@/components/admin/parts";
import { PageHeader, stuckCount } from "@/components/admin/shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableSkeleton, Td, Th, THead, Tr } from "@/components/ui/table";
import {
  ago, BOOKING_FLOW, BOOKING_STATUS, fullName, money, useAdminData, type BookingRow, type BookingStatus, type Overview, type Stuck,
} from "@/lib/admin";
import { cn } from "@/lib/utils";

const BAR: Record<BookingStatus, string> = {
  PENDING_PAYMENT: "bg-warning",
  PAID: "bg-blue",
  CHANGES_REQUESTED: "bg-danger/70",
  SUBMITTED: "bg-violet",
  SENT: "bg-success",
  CANCELLED: "bg-navy/25",
  REFUNDED: "bg-danger",
  EXPIRED: "bg-navy/15",
};

export function OverviewView() {
  const router = useRouter();
  const ov = useAdminData<Overview>("/overview");
  const recent = useAdminData<BookingRow[]>("/bookings?limit=8");
  const stuck = useAdminData<Stuck>("/stuck");
  const o = ov.data;

  const count = (s: BookingStatus) => o?.bookings[s] ?? 0;
  const total = o ? Object.values(o.bookings).reduce((a, b) => a + (b ?? 0), 0) : 0;
  const placed = count("PAID") + count("CHANGES_REQUESTED") + count("SUBMITTED") + count("SENT");
  const main = o?.payments.money[0];
  const reload = () => { ov.reload(); recent.reload(); stuck.reload(); };

  const attention = [
    { label: "Problems reported by students", n: stuck.data?.changesRequested?.length ?? 0, Icon: MessageSquareWarning },
    { label: "Payment emails not sent", n: o?.emails.paymentNotSent ?? 0, Icon: MailWarning },
    { label: "Confirmation emails not sent", n: o?.emails.confirmationNotSent ?? 0, Icon: MailWarning },
    { label: "Duplicate payments to refund", n: o?.payments.duplicatesNeedingRefund ?? 0, Icon: Copy },
    { label: "School sends failed or held", n: stuck.data?.deliveries.length ?? 0, Icon: Send },
    { label: "Files waiting for the scan", n: stuck.data?.filesWaitingForScan.length ?? 0, Icon: BellRing },
  ];
  const attentionTotal = stuckCount(stuck.data) + (o?.payments.duplicatesNeedingRefund ?? 0);

  return (
    <>
      <PageHeader title="Overview" description="Where every DPVM booking stands right now."
        actions={<>
          <Button variant="outline" onClick={reload}><RefreshCw /> Refresh</Button>
          <ButtonLink href="/admin/bookings" variant="primary">All bookings <ArrowRight /></ButtonLink>
        </>} />

      <LoadError result={ov.result} onRetry={ov.reload} />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings" icon={<Users />} loading={!o} value={total.toLocaleString("en-GB")}
          foot={<><span className="font-semibold text-warning">{count("PENDING_PAYMENT")}</span> waiting for payment</>} />
        <StatCard label="Paid places" icon={<CheckCircle2 />} tone="success" loading={!o} value={placed.toLocaleString("en-GB")}
          foot={<><span className="font-semibold text-success">{count("SENT")}</span> already sent to the school</>} />
        <StatCard label="Net income" icon={main?.currency === "GBP" ? <PoundSterling /> : <Wallet />} tone="blue" loading={!o}
          value={main ? money(main.netMinor, main.currency) : "£0.00"}
          foot={main ? <>{money(main.takenMinor, main.currency)} taken · {money(main.refundedMinor, main.currency)} refunded</> : "No payments yet"} />
        <StatCard label="Open course months" icon={<CalendarRange />} tone="violet" loading={!o} value={o?.openIntakes ?? 0}
          foot={<Link href="/admin/intakes" className="font-semibold text-blue hover:underline">Manage months</Link>} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Pipeline */}
        <Card>
          <CardHeader title="Booking pipeline" description="From booking to the school, and the ones that left the flow." />
          <div className="p-6">
            {!o ? <Skeleton className="h-3 w-full" /> : (
              <div className="flex h-3 overflow-hidden rounded-full bg-navy/[0.06]" role="img"
                aria-label={Object.entries(o.bookings).map(([k, v]) => `${BOOKING_STATUS[k as BookingStatus].label}: ${v}`).join(", ")}>
                {(Object.keys(BAR) as BookingStatus[]).map((s) => count(s) > 0 && (
                  <div key={s} className={cn("h-full border-r-2 border-surface last:border-r-0", BAR[s])} style={{ width: `${(count(s) / Math.max(total, 1)) * 100}%` }} title={`${BOOKING_STATUS[s].label}: ${count(s)}`} />
                ))}
              </div>
            )}
            <ol className="mt-5 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {BOOKING_FLOW.map((s, i) => (
                <li key={s}>
                  <button type="button" onClick={() => router.push(`/admin/bookings?status=${s}`)}
                    className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2">
                    <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-navy/[0.06] text-[11.5px] font-semibold text-ink-soft">{i + 1}</span>
                    <span className={cn("size-2 shrink-0 rounded-full", BAR[s])} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-soft group-hover:text-navy">{BOOKING_STATUS[s].label}</span>
                    <span className="num font-display text-lg font-bold text-navy">{o ? count(s) : "–"}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-40 transition-opacity group-hover:opacity-100" aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-[13px] text-muted-foreground">
              {(["CANCELLED", "REFUNDED", "EXPIRED"] as BookingStatus[]).map((s) => (
                <Link key={s} href={`/admin/bookings?status=${s}`} className="flex items-center gap-2 hover:text-foreground">
                  <span className={cn("size-2 rounded-full", BAR[s])} aria-hidden />{BOOKING_STATUS[s].label}
                  <span className="num font-semibold text-foreground">{o ? count(s) : "–"}</span>
                </Link>
              ))}
            </div>
          </div>
        </Card>

        {/* Attention */}
        <Card>
          <CardHeader title="Needs attention" description="Things the system could not finish on its own."
            actions={attentionTotal > 0 ? <ButtonLink href="/admin/attention" variant="subtle" size="sm">Review</ButtonLink> : undefined} />
          {attentionTotal === 0 && o && stuck.data ? (
            <EmptyState icon={<CheckCircle2 className="text-success" />} title="All clear" body="Every email, payment and school send has gone through." />
          ) : (
            <ul className="divide-y divide-border">
              {attention.map((a) => (
                <li key={a.label}>
                  <Link href="/admin/attention" className="flex items-center gap-3 px-6 py-3.5 text-sm transition-colors hover:bg-surface-2">
                    <span className={cn("grid size-8 place-items-center rounded-lg", a.n ? "bg-danger-50 text-danger" : "bg-surface-2 text-muted-foreground")}><a.Icon className="size-4" aria-hidden /></span>
                    <span className="flex-1 text-ink-soft">{a.label}</span>
                    <span className={cn("num font-semibold", a.n ? "text-danger" : "text-muted-foreground")}>{a.n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Recent bookings */}
      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Latest bookings" description="The newest eight, across all months."
          actions={<ButtonLink href="/admin/bookings" variant="ghost" size="sm">View all <ArrowRight /></ButtonLink>} />
        <Table>
          <THead><tr><Th>Student</Th><Th>Month</Th><Th>Status</Th><Th className="text-right">Booked</Th></tr></THead>
          <tbody>
            {!recent.data ? <TableSkeleton cols={4} rows={5} /> : recent.data.length === 0 ? (
              <tr><td colSpan={4}><EmptyState icon={<Users />} title="No bookings yet" body="They show up here as soon as students book." /></td></tr>
            ) : recent.data.map((b) => (
              <Tr key={b.id} onClick={() => router.push(`/admin/bookings/${b.id}`)}>
                <Td><Person name={fullName(b)} email={b.email} /></Td>
                <Td className="text-ink-soft">{b.intake.label}</Td>
                <Td><BookingBadge status={b.status} /></Td>
                <Td className="whitespace-nowrap text-right text-muted-foreground" title={b.createdAt}>{ago(b.createdAt)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
