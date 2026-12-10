"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
    PENDING: { Icon: Loader2, tone: "text-brand bg-tint", spin: true, title: "Confirming your payment...", body: "This usually takes a few seconds. Please keep this page open." },
    PAID: { Icon: CheckCircle2, tone: "text-success bg-success/10", spin: false, title: "Payment received", body: "Check your email for the next step: your link to download and send your registration form." },
    FAILED: { Icon: XCircle, tone: "text-destructive bg-destructive/10", spin: false, title: "This payment did not go through", body: "Use the payment link in your email to try again. You have not been charged for a failed payment." },
    SLOW: { Icon: CheckCircle2, tone: "text-brand bg-tint", spin: false, title: "We are still confirming", body: "Your confirmation email will follow shortly. You can close this page." },
    UNKNOWN: { Icon: XCircle, tone: "text-muted-foreground bg-muted", spin: false, title: "We could not find this payment", body: `If you paid, your confirmation email will arrive soon. Otherwise write to ${SUPPORT_EMAIL}.` },
  }[state];

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-12 text-center" role="status" aria-live="polite">
        <span className={`grid size-14 place-items-center rounded-full ${view.tone}`}>
          <view.Icon className={`size-7 ${view.spin ? "animate-spin" : ""}`} aria-hidden />
        </span>
        <h2 className="text-2xl font-semibold">{view.title}</h2>
        <p className="max-w-md text-muted-foreground">{view.body}</p>
      </CardContent>
    </Card>
  );
}
