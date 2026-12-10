"use client";

import { ChevronRight, MailCheck, MailX, SearchX, Users } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BookingBadge, LoadError, Person, StatusBadge } from "@/components/admin/parts";
import { PageHeader } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterSelect, SearchInput } from "@/components/ui/input";
import { EmptyState, Segmented } from "@/components/ui/misc";
import { Pagination, Table, TableSkeleton, Td, Th, THead, Tr } from "@/components/ui/table";
import {
  ago, BOOKING_STATUS, DELIVERY_STATUS, fullName, query, shortDate, useAdminData,
  type AdminIntake, type BookingRow, type BookingStatus, type Overview,
} from "@/lib/admin";

const STATUSES = Object.keys(BOOKING_STATUS) as BookingStatus[];

export function BookingsList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = (params.get("status") ?? "") as BookingStatus | "";
  const intakeId = params.get("intake") ?? "";
  const page = Number(params.get("page") ?? 1) || 1;
  const q = params.get("q") ?? "";
  const [search, setSearch] = useState(q);

  const set = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || (k === "page" && v === 1)) next.delete(k);
      else next.set(k, String(v));
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  // Search as you type, a moment after the last key
  useEffect(() => {
    if (search.trim() === q) return;
    const t = setTimeout(() => set({ q: search.trim() || undefined, page: 1 }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const list = useAdminData<BookingRow[]>(`/bookings${query({ status, intakeId, q, page, limit: 20 })}`);
  const ov = useAdminData<Overview>("/overview");
  const intakes = useAdminData<AdminIntake[]>("/intakes");
  const total = ov.data ? Object.values(ov.data.bookings).reduce((a, b) => a + (b ?? 0), 0) : undefined;
  const filtered = Boolean(status || intakeId || q);

  return (
    <>
      <PageHeader title="Bookings" description="Every student who booked, with where they are in the process." />

      <Card className="overflow-hidden">
        <div className="space-y-4 border-b border-border p-4 sm:p-5">
          <Segmented<BookingStatus | "">
            value={status}
            onChange={(v) => set({ status: v || undefined, page: 1 })}
            items={[
              { value: "", label: "All", count: total },
              ...STATUSES.map((s) => ({ value: s, label: BOOKING_STATUS[s].label, count: ov.data?.bookings[s] ?? (ov.data ? 0 : undefined) })),
            ]}
            className="w-full"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchInput placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1" aria-label="Search bookings" />
            <FilterSelect value={intakeId} onChange={(e) => set({ intake: e.target.value || undefined, page: 1 })} className="sm:w-56" aria-label="Course month">
              <option value="">All months</option>
              {intakes.data?.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </FilterSelect>
            {filtered && <Button variant="ghost" onClick={() => { setSearch(""); router.replace(pathname); }}>Clear</Button>}
          </div>
        </div>

        <div className="p-4 empty:hidden sm:px-5"><LoadError result={list.result} onRetry={list.reload} /></div>

        <Table>
          <THead>
            <tr>
              <Th>Student</Th><Th>Month</Th><Th>Status</Th><Th>Emails</Th><Th>School send</Th><Th>Booked</Th><Th className="w-10"><span className="sr-only">Open</span></Th>
            </tr>
          </THead>
          <tbody>
            {list.loading ? <TableSkeleton cols={7} /> : !list.data?.length ? (
              <tr><td colSpan={7}>
                {filtered
                  ? <EmptyState icon={<SearchX />} title="No bookings match" body="Try another status, month or search." />
                  : <EmptyState icon={<Users />} title="No bookings yet" body="They show up here as soon as students book." />}
              </td></tr>
            ) : list.data.map((b) => (
              <Tr key={b.id} onClick={() => router.push(`/admin/bookings/${b.id}`)}>
                <Td><Person name={fullName(b)} email={b.email} /></Td>
                <Td className="whitespace-nowrap text-ink-soft">{b.intake.label}</Td>
                <Td><BookingBadge status={b.status} /></Td>
                <Td>
                  <span className="flex items-center gap-2">
                    <MailIcon ok={b.paymentEmailSent} label="Payment email" />
                    {b.status !== "PENDING_PAYMENT" && <MailIcon ok={b.confirmationEmailSent} label="Confirmation email" />}
                  </span>
                </Td>
                <Td>{b.latestDeliveryStatus ? <StatusBadge map={DELIVERY_STATUS} status={b.latestDeliveryStatus} /> : <span className="text-muted-foreground/70">—</span>}</Td>
                <Td className="whitespace-nowrap text-muted-foreground" title={shortDate(b.createdAt)}>{ago(b.createdAt)}</Td>
                <Td><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pagination info={list.result?.pagination ?? null} onPage={(p) => set({ page: p })} />
      </Card>
    </>
  );
}

function MailIcon({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? MailCheck : MailX;
  return (
    <span title={`${label}: ${ok ? "sent" : "not sent"}`} className={ok ? "text-success" : "text-danger"}>
      <Icon className="size-4" aria-label={`${label} ${ok ? "sent" : "not sent"}`} />
    </span>
  );
}
