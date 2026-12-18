"use client";

import { useCallback, useEffect, useState } from "react";
import type { Tone } from "@/components/ui/badge";
import { api, type ApiResult } from "@/lib/api";

// ---- types: what the admin API returns ---------------------------------------

export type BookingStatus = "PENDING_PAYMENT" | "PAID" | "CHANGES_REQUESTED" | "SUBMITTED" | "SENT" | "CANCELLED" | "REFUNDED" | "EXPIRED";
export type AttemptStatus = "OPEN" | "SUCCEEDED" | "EXPIRED" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED";
export type GatewayName = "STRIPE" | "PAYSTACK";

export type Profile = { firstName: string; lastName: string; email: string; role: string };

export type Overview = {
  bookings: Partial<Record<BookingStatus, number>>;
  payments: {
    succeeded: number;
    open: number;
    duplicatesNeedingRefund: number;
    money: { currency: string; takenMinor: number; refundedMinor: number; netMinor: number }[];
  };
  refunds: Record<string, number>;
  deliveries: Record<string, number>;
  files: Record<string, number>;
  emails: { paymentNotSent: number; confirmationNotSent: number };
  openIntakes: number;
};

export type BookingRow = {
  id: string;
  status: BookingStatus;
  firstName: string;
  middleName: string | null;
  surname: string;
  email: string;
  position: string;
  createdAt: string;
  paidAt: string | null;
  submittedAt: string | null;
  sentAt: string | null;
  cancelledAt: string | null;
  intake: { id: string; label: string };
  latestDeliveryStatus: string | null;
  paymentEmailSent: boolean;
  confirmationEmailSent: boolean;
};

export type Refund = { id: string; amountMinor: number; currency?: string; status: string; reason?: string | null; createdAt: string };

export type PaymentAttempt = {
  id: string;
  gateway: GatewayName;
  status: AttemptStatus;
  amountMinor: number;
  currency: string;
  gatewaySessionRef: string | null;
  gatewayPaymentRef: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  isDuplicate: boolean;
  refundedMinor: number;
  failureReason: string | null;
  createdAt: string;
  refunds?: Refund[];
};

export type DpvmFile = {
  id: string;
  kind: "FORM" | "COC" | "PASSPORT" | "SIGNATURE";
  mimeType: string;
  sizeBytes: number;
  status: string;
  scanDetail: string | null;
  scannedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
};

export type Delivery = {
  id: string;
  submissionId: string;
  sequence: number;
  status: string;
  dueAt: string;
  attempts: number;
  lastError: string | null;
  messageId: string | null;
  heldAt: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type BookingDetail = Record<string, unknown> & {
  id: string;
  status: BookingStatus;
  firstName: string;
  middleName: string | null;
  surname: string;
  email: string;
  createdAt: string;
  paidAt: string | null;
  submittedAt: string | null;
  sentAt: string | null;
  cancelledAt: string | null;
  sensitiveClearedAt: string | null;
  paymentEmailSentAt: string | null;
  paymentEmailAttempts: number;
  confirmationEmailSentAt: string | null;
  confirmationEmailAttempts: number;
  intake: { id: string; label: string; startsOn?: string };
  alternativeIntake: { id: string; label: string; startsOn?: string } | null;
  statusEvents: { id: string; fromStatus: string | null; toStatus: string; actor: string; actorUserId: string | null; note: string | null; createdAt: string }[];
  paymentAttempts: PaymentAttempt[];
  submissions: {
    id: string;
    attemptNo: number;
    submittedAt: string;
    supersededAt: string | null;
    /** How the student gave the signature, for submissions made at booking. */
    signatureMethod: "DRAWN" | "UPLOADED" | null;
    /** When the student approved the generated form, and the fingerprint of that exact PDF. */
    approvedAt: string | null;
    approvedFormSha256: string | null;
    /** The student's "something is wrong" report. */
    rejectedAt: string | null;
    rejectionReason: string | null;
    files: DpvmFile[];
  }[];
  deliveries: Delivery[];
  reminders: { id: string; kind: string; dueAt: string; sentAt: string | null; cancelledAt: string | null }[];
};

export type PaymentRow = {
  id: string;
  bookingId: string;
  gateway: GatewayName;
  status: AttemptStatus;
  amountMinor: number;
  currency: string;
  refundedMinor: number;
  isDuplicate: boolean;
  paidAt: string | null;
  failureReason: string | null;
  gatewayPaymentRef: string | null;
  createdAt: string;
  student: { name: string; email: string };
  refundableMinor: number;
};

export type AdminIntake = {
  id: string;
  label: string;
  month: string;
  startsOn: string;
  endsOn: string;
  cutoffDays: number | null;
  effectiveCutoffDays: number;
  bookingClosesAt: string;
  isOpen: boolean;
  bookableNow: boolean;
  bookings: Partial<Record<BookingStatus, number>>;
};

export type GatewaySetting = {
  gateway: GatewayName;
  configured: boolean;
  amountMinor: number | null;
  currency: string | null;
  isActive: boolean;
  updatedAt: string | null;
  platform: { enabled: boolean; mode: "test" | "live"; currencies: string[]; refunds: boolean };
  offeredToStudents: boolean;
};

type StuckStudent = { bookingId: string; name: string; email: string; status: BookingStatus; createdAt: string; paidAt: string | null; attempts: number };
export type Stuck = {
  paymentEmailsNotSent: StuckStudent[];
  confirmationEmailsNotSent: StuckStudent[];
  deliveries: { deliveryId: string; bookingId: string; sequence: number; status: string; dueAt: string; attempts: number; lastError: string | null; heldAt: string | null }[];
  filesWaitingForScan: { fileId: string; bookingId: string; kind: string; status: string; detail: string | null; since: string }[];
  cleanButNeverScheduled: { submissionId: string; bookingId: string; submittedAt: string }[];
  changesRequested: (Omit<StuckStudent, "attempts"> & { whatsapp: string; reportedAt: string | null; reason: string | null })[];
  limitPerList: number;
};

export type SchoolSettings = {
  emailTo: string | null;
  emailCc: string[];
  sendMode: "AUTO" | "MANUAL";
  /** Wait between approval and an automatic send, in force now (seconds). */
  sendDelaySeconds: number;
  /** The server's setting (DPVM_SEND_GRACE_SECONDS), used while sendDelayCustom is false. */
  defaultSendDelaySeconds: number;
  sendDelayCustom: boolean;
  /** "server": nothing saved in the console yet, the server's settings apply. */
  source: "console" | "server";
  updatedAt: string | null;
  updatedBy: string | null;
};

// ---- calling the API ---------------------------------------------------------

const BASE = "/admin/dpvm";

/**
 * An admin call. The session lives in HttpOnly cookies; an expired access token is refreshed once,
 * and a session that cannot be refreshed sends the admin to the sign-in page.
 */
export async function adminApi<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  const full = path.startsWith("/admin") || path.startsWith("/auth") ? path : BASE + path;
  let r = await api<T>(method, full, { body });
  if (r.status === 401) {
    const refreshed = await api("POST", "/auth/refresh-token", { body: {} });
    if (refreshed.ok) r = await api<T>(method, full, { body });
    if (r.status === 401 && typeof window !== "undefined" && !location.pathname.startsWith("/admin/login")) {
      location.assign(`/admin/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    }
  }
  return r;
}

/** Load a GET once (and again on `reload()` or when `path` changes). */
export function useAdminData<T>(path: string | null) {
  const [state, setState] = useState<{ path: string; result: ApiResult<T> } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    adminApi<T>("GET", path).then((result) => { if (live) setState({ path, result }); });
    return () => { live = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  // A reload keeps showing the old rows; a new filter (new path) shows the loading state
  const current = state && state.path === path ? state.result : null;
  return { data: current?.data ?? null, result: current, loading: !current, reload };
}

export function query(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
}

// ---- labels and tones ------------------------------------------------------------

export const BOOKING_STATUS: Record<BookingStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  PAID: { label: "Paid, to approve", tone: "blue" },
  CHANGES_REQUESTED: { label: "Problem reported", tone: "danger" },
  SUBMITTED: { label: "Approved", tone: "violet" },
  SENT: { label: "Sent to school", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  REFUNDED: { label: "Refunded", tone: "danger" },
  EXPIRED: { label: "Expired", tone: "neutral" },
};

export const BOOKING_FLOW: BookingStatus[] = ["PENDING_PAYMENT", "PAID", "SUBMITTED", "SENT"];

export const ATTEMPT_STATUS: Record<AttemptStatus, { label: string; tone: Tone }> = {
  OPEN: { label: "Open", tone: "warning" },
  SUCCEEDED: { label: "Succeeded", tone: "success" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  FAILED: { label: "Failed", tone: "danger" },
  PARTIALLY_REFUNDED: { label: "Part refunded", tone: "violet" },
  REFUNDED: { label: "Refunded", tone: "danger" },
};

export const DELIVERY_STATUS: Record<string, { label: string; tone: Tone }> = {
  SCHEDULED: { label: "Scheduled", tone: "blue" },
  SENDING: { label: "Sending", tone: "blue" },
  SENT: { label: "Sent", tone: "success" },
  HELD: { label: "Held", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
  SKIPPED: { label: "Skipped", tone: "neutral" },
};

export const FILE_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING_SCAN: { label: "Scanning", tone: "blue" },
  CLEAN: { label: "Clean", tone: "success" },
  HELD: { label: "Held", tone: "warning" },
  INFECTED: { label: "Infected", tone: "danger" },
  DELETED: { label: "Deleted", tone: "neutral" },
};

export const FILE_KIND: Record<string, string> = { FORM: "Registration form", COC: "Certificate of Competency", PASSPORT: "Passport page", SIGNATURE: "Signature" };

export function statusOf<T extends string>(map: Record<string, { label: string; tone: Tone }>, s: T) {
  return map[s] ?? { label: s.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()), tone: "neutral" as Tone };
}

// ---- formatting ---------------------------------------------------------------

export function fullName(b: { firstName: string; middleName?: string | null; surname: string }) {
  return [b.firstName, b.middleName, b.surname].filter(Boolean).join(" ");
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

export function dateTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function shortDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function ago(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "";
  const s = Math.round((now - new Date(iso).getTime()) / 1000);
  const future = s < 0;
  const a = Math.abs(s);
  const [n, unit] = a < 60 ? [a, "s"] : a < 3600 ? [Math.round(a / 60), "m"] : a < 86400 ? [Math.round(a / 3600), "h"] : [Math.round(a / 86400), "d"];
  if (a < 45) return "just now";
  return future ? `in ${n}${unit}` : `${n}${unit} ago`;
}

export function money(minor: number | null | undefined, currency: string | null | undefined) {
  if (minor === null || minor === undefined || !currency) return "";
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100);
}
