"use client";

import { ArrowRight, CalendarDays, CreditCard, Landmark, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { LinkProblemCard, Loading, MissingToken } from "@/components/link-states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceCard } from "@/components/ui/misc";
import { api, linkProblem, type LinkProblem } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";
import type { PayDetails } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";

const GATEWAY = {
  STRIPE: { label: "Card", note: "Visa, Mastercard and other cards, by Stripe", Icon: CreditCard },
  PAYSTACK: { label: "Paystack", note: "Card, bank transfer or USSD in naira", Icon: Landmark },
};

export function PayView() {
  const token = useLinkToken("pay");
  const [details, setDetails] = useState<PayDetails | null>(null);
  const [problem, setProblem] = useState<{ kind: LinkProblem; message: string } | null>(null);
  const [choice, setChoice] = useState<string>("");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api<PayDetails>("GET", "/dpvm/pay", { token }).then((r) => {
      const p = linkProblem(r);
      if (p) return setProblem({ kind: p, message: r.message });
      setDetails(r.data);
      if (r.data?.gateways.length) setChoice(r.data.gateways[0].gateway);
    });
  }, [token]);

  async function pay() {
    if (!token || !choice) return;
    setError(null);
    setStarting(true);
    const r = await api<{ checkoutUrl: string }>("POST", "/dpvm/pay/checkout", { token, body: { gateway: choice } });
    if (r.ok && r.data) return window.location.assign(r.data.checkoutUrl);
    setStarting(false);
    if (r.status === 409 && /already been completed/i.test(r.message)) return setProblem({ kind: "done", message: r.message });
    setError(r.status === 429 && /limit for payment attempts/i.test(r.message) ? `${r.message} Write to ${SUPPORT_EMAIL}.` : r.message);
  }

  if (token === undefined) return <Loading />;
  if (token === null) return <MissingToken />;
  if (problem) return <LinkProblemCard problem={problem.kind} message={problem.message} />;
  if (!details) return <Loading />;

  const selected = details.gateways.find((g) => g.gateway === choice);

  return (
    <Card className="overflow-hidden">
      {/* The booking, like a ticket stub */}
      <div className="relative bg-navy px-6 py-6 text-white sm:px-8">
        <div aria-hidden className="absolute -right-16 -top-20 size-56 rounded-full bg-brand/25 blur-3xl" />
        <p className="relative text-sm text-white/70">Hello {details.firstName}, your place is held until you pay</p>
        <div className="relative mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">DPVM course</p>
            <p className="mt-1 font-display text-2xl font-semibold">{details.intake.label}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70">
              <CalendarDays className="size-4" aria-hidden /> Starts {formatDate(details.intake.startsOn)}
            </p>
          </div>
          {selected && (
            <div className="text-right">
              <p className="text-xs text-white/60">Course fee</p>
              <p className="num font-display text-3xl font-bold">{formatMoney(selected.amountMinor, selected.currency)}</p>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5 px-6 py-6 sm:px-8">
        {details.gateways.length === 0 ? (
          <Alert variant="info" title="Payment is not available right now">Please try again later or write to {SUPPORT_EMAIL}.</Alert>
        ) : (
          <>
            <div role="radiogroup" aria-label="How do you want to pay?" className="space-y-3">
              <p className="text-[13.5px] font-semibold text-navy">How do you want to pay?</p>
              {details.gateways.map((g) => {
                const { label, note, Icon } = GATEWAY[g.gateway];
                return (
                  <ChoiceCard key={g.gateway} name="gateway" value={g.gateway} checked={choice === g.gateway} onChange={setChoice}
                    icon={<Icon />} description={note}
                    title={<span className="flex flex-wrap items-baseline justify-between gap-x-3"><span>{label}</span><span className="num text-[15px] font-bold">{formatMoney(g.amountMinor, g.currency)}</span></span>} />
                );
              })}
            </div>
            {error && <Alert variant="error">{error}</Alert>}
            <Button variant="brand" size="lg" className="w-full" loading={starting} disabled={!selected} onClick={pay}>
              {starting ? "Opening secure checkout..." : <>Pay {selected && formatMoney(selected.amountMinor, selected.currency)} <ArrowRight /></>}
            </Button>
          </>
        )}

        <div className="grid gap-2 rounded-xl bg-surface-2 px-4 py-3.5 text-[13px] text-muted-foreground">
          <p className="flex items-center gap-2"><Lock className="size-3.5 shrink-0 text-success" aria-hidden /> You pay on the provider&apos;s secure page. We never see your card details.</p>
          <p className="flex items-center gap-2"><ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden /> Something wrong in your details? Use the &ldquo;edit your details&rdquo; link in the same email, before you pay.</p>
        </div>
      </div>
    </Card>
  );
}
