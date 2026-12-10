"use client";

import { CreditCard, ExternalLink, SearchX, Undo2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RefundDialog } from "@/components/admin/booking-detail";
import { LoadError, Person, StatCard, StatusBadge } from "@/components/admin/parts";
import { PageHeader } from "@/components/admin/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterSelect } from "@/components/ui/input";
import { EmptyState, Segmented } from "@/components/ui/misc";
import { Pagination, Table, TableSkeleton, Td, Th, THead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
  ATTEMPT_STATUS, dateTime, money, query, useAdminData, type AttemptStatus, type Overview, type PaymentRow,
} from "@/lib/admin";

const STATUSES = Object.keys(ATTEMPT_STATUS) as AttemptStatus[];

export function PaymentsList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const status = (params.get("status") ?? "") as AttemptStatus | "";
  const gateway = params.get("gateway") ?? "";
  const duplicates = params.get("duplicates") === "1";
  const page = Number(params.get("page") ?? 1) || 1;
  const [refund, setRefund] = useState<PaymentRow | null>(null);

  const set = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || (k === "page" && v === 1)) next.delete(k);
      else next.set(k, String(v));
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const list = useAdminData<PaymentRow[]>(`/payments${query({ status, gateway, isDuplicate: duplicates ? "true" : undefined, page, limit: 20 })}`);
  const ov = useAdminData<Overview>("/overview");

  return (
    <>
      <PageHeader title="Payments" description="Every checkout attempt, with refunds. Refunds go back through the same provider." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(ov.data?.payments.money.length ? ov.data.payments.money : [{ currency: "GBP", takenMinor: 0, refundedMinor: 0, netMinor: 0 }]).slice(0, 2).map((m) => (
          <StatCard key={m.currency} label={`Net income · ${m.currency}`} icon={<CreditCard />} tone="blue" loading={!ov.data}
            value={money(m.netMinor, m.currency)} foot={<>{money(m.takenMinor, m.currency)} taken · {money(m.refundedMinor, m.currency)} refunded</>} />
        ))}
        <StatCard label="Successful payments" icon={<CreditCard />} tone="success" loading={!ov.data} value={ov.data?.payments.succeeded ?? 0}
          foot={<>{ov.data?.payments.open ?? 0} checkout{ov.data?.payments.open === 1 ? "" : "s"} still open</>} />
        <StatCard label="Duplicates to refund" icon={<Undo2 />} tone="warning" loading={!ov.data} value={ov.data?.payments.duplicatesNeedingRefund ?? 0}
          foot={<button type="button" className="font-semibold text-blue hover:underline" onClick={() => set({ duplicates: "1", status: undefined, page: 1 })}>Show duplicates</button>} />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center">
          <Segmented<AttemptStatus | "">
            value={status}
            onChange={(v) => set({ status: v || undefined, page: 1 })}
            items={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: ATTEMPT_STATUS[s].label }))]}
          />
          <div className="flex flex-1 flex-wrap items-center gap-3 lg:justify-end">
            <FilterSelect value={gateway} onChange={(e) => set({ gateway: e.target.value || undefined, page: 1 })} className="w-44" aria-label="Gateway">
              <option value="">All gateways</option>
              <option value="STRIPE">Stripe</option>
              <option value="PAYSTACK">Paystack</option>
            </FilterSelect>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-border-strong bg-surface px-3 text-sm font-medium text-ink-soft">
              <input type="checkbox" className="size-4 accent-[var(--brand-600)]" checked={duplicates} onChange={(e) => set({ duplicates: e.target.checked ? "1" : undefined, page: 1 })} />
              Duplicates only
            </label>
          </div>
        </div>

        <div className="p-4 empty:hidden sm:px-5"><LoadError result={list.result} onRetry={list.reload} /></div>

        <Table>
          <THead>
            <tr><Th>Student</Th><Th>Payment</Th><Th>Status</Th><Th className="text-right">Amount</Th><Th>Date</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr>
          </THead>
          <tbody>
            {list.loading ? <TableSkeleton cols={6} /> : !list.data?.length ? (
              <tr><td colSpan={6}><EmptyState icon={<SearchX />} title="No payments match" body="Try another status or gateway." /></td></tr>
            ) : list.data.map((p) => (
              <Tr key={p.id}>
                <Td><Person name={p.student.name} email={p.student.email} /></Td>
                <Td>
                  <span className="flex items-center gap-2 font-semibold text-navy">
                    {p.gateway === "STRIPE" ? "Stripe" : "Paystack"}
                    {p.isDuplicate && <Badge tone="danger" dot={false}>Duplicate</Badge>}
                  </span>
                  <span className="block font-mono text-[11.5px] text-muted-foreground">{p.gatewayPaymentRef ?? p.id}</span>
                </Td>
                <Td><StatusBadge map={ATTEMPT_STATUS} status={p.status} /></Td>
                <Td className="num text-right">
                  <span className="block font-semibold text-navy">{money(p.amountMinor, p.currency)}</span>
                  {p.refundedMinor > 0 && <span className="block text-[12px] text-danger">{money(p.refundedMinor, p.currency)} refunded</span>}
                </Td>
                <Td className="text-[13px] text-muted-foreground">{dateTime(p.paidAt ?? p.createdAt)}</Td>
                <Td className="text-right">
                  <span className="inline-flex items-center gap-1.5">
                    {p.refundableMinor > 0 && <Button size="sm" variant="outline" onClick={() => setRefund(p)}><Undo2 /> Refund</Button>}
                    <Link href={`/admin/bookings/${p.bookingId}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-navy/5 hover:text-navy" aria-label="Open booking" title="Open booking">
                      <ExternalLink className="size-4" />
                    </Link>
                  </span>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination info={list.result?.pagination ?? null} onPage={(p) => set({ page: p })} />
      </Card>

      <RefundDialog attempt={refund} onClose={() => setRefund(null)}
        onDone={(r) => { toast({ kind: "success", title: "Refund started", body: r.message }); list.reload(); ov.reload(); }} />
    </>
  );
}
