"use client";

import { CheckCircle2, Loader2, SearchX, XCircle, Hourglass } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusPanel } from "@/components/link-states";
import { api } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";

type State = "PENDING" | "PAID" | "FAILED" | "UNKNOWN" | "SLOW";

const POLL_MS = 2000;
const MAX_POLLS = 30; // about a minute

/** The page Stripe and Paystack send the student back to. Confirmation arrives by webhook, so poll. */
export function PaymentStatus() {
  const params = useSearchParams();
  const ref = params.get("session_id") ?? params.get("reference") ?? params.get("trxref");
  const [state, setState] = useState<State>(ref ? "PENDING" : "UNKNOWN");

  useEffect(() => {
    if (!ref) return;
    let stop = false;
    let n = 0;
    const tick = async () => {
      const r = await api<{ status: "PENDING" | "PAID" | "FAILED" }>("GET", `/dpvm/pay/status?ref=${encodeURIComponent(ref)}`);
      if (stop) return;
      if (r.status === 404) return setState("UNKNOWN");
      const s = r.data?.status;
      if (s === "PAID" || s === "FAILED") return setState(s);
      if (++n >= MAX_POLLS) return setState("SLOW");
      setTimeout(tick, POLL_MS);
    };
    tick();
    return () => { stop = true; };
  }, [ref]);

  const view = {
    PENDING: { icon: <Loader2 className="animate-spin" aria-hidden />, tone: "bg-brand-50 text-brand-700", title: "Confirming your payment...", body: "This usually takes a few seconds. Please keep this page open." },
    PAID: { icon: <CheckCircle2 aria-hidden />, tone: "bg-success-50 text-success", title: "Payment received", body: "Your place is confirmed. We are filling in your registration form now. Check your email for the link to review and approve it." },
    FAILED: { icon: <XCircle aria-hidden />, tone: "bg-danger-50 text-danger", title: "This payment did not go through", body: "Use the payment link in your email to try again. You have not been charged for a failed payment." },
    SLOW: { icon: <Hourglass aria-hidden />, tone: "bg-blue-50 text-blue", title: "We are still confirming", body: "Your confirmation email will follow shortly. You can close this page." },
    UNKNOWN: { icon: <SearchX aria-hidden />, tone: "bg-surface-2 text-muted-foreground", title: "We could not find this payment", body: `If you paid, your confirmation email will arrive soon. Otherwise write to ${SUPPORT_EMAIL}.` },
  }[state];

  return (
    <div role="status" aria-live="polite">
      <StatusPanel icon={view.icon} tone={view.tone} title={view.title}>{view.body}</StatusPanel>
    </div>
  );
}
