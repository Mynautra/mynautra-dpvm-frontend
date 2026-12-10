"use client";

import { CreditCard, Landmark, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { LinkProblemCard, Loading, MissingToken } from "@/components/link-states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api, linkProblem, type LinkProblem } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";
import type { PayDetails } from "@/lib/types";
import { useLinkToken } from "@/lib/use-link-token";

const GATEWAY = {
  STRIPE: { label: "Pay by card", note: "Visa, Mastercard and other cards, handled by Stripe", Icon: CreditCard },
  PAYSTACK: { label: "Pay with Paystack", note: "Card, bank transfer or USSD in naira", Icon: Landmark },
};

export function PayView() {
  const token = useLinkToken("pay");
  const [details, setDetails] = useState<PayDetails | null>(null);
  const [problem, setProblem] = useState<{ kind: LinkProblem; message: string } | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api<PayDetails>("GET", "/dpvm/pay", { token }).then((r) => {
      const p = linkProblem(r);
      if (p) setProblem({ kind: p, message: r.message });
      else setDetails(r.data);
    });
  }, [token]);

  async function pay(gateway: string) {
    if (!token) return;
    setError(null);
    setStarting(gateway);
    const r = await api<{ checkoutUrl: string }>("POST", "/dpvm/pay/checkout", { token, body: { gateway } });
    if (r.ok && r.data) return window.location.assign(r.data.checkoutUrl);
    setStarting(null);
    if (r.status === 409 && /already been completed/i.test(r.message)) return setProblem({ kind: "done", message: r.message });
    setError(r.status === 429 && /limit for payment attempts/i.test(r.message) ? `${r.message} Write to ${SUPPORT_EMAIL}.` : r.message);
  }

  if (token === undefined) return <Loading />;
  if (token === null) return <MissingToken />;
  if (problem) return <LinkProblemCard problem={problem.kind} message={problem.message} />;
  if (!details) return <Loading />;

  return (
    <Card>
      <CardContent className="space-y-6 p-6 sm:p-8">
        <div>
          <p className="text-lg">Hello {details.firstName},</p>
          <p className="mt-1 text-muted-foreground">
            Your place on the <strong className="text-foreground">{details.intake.label}</strong> course (starting{" "}
            {formatDate(details.intake.startsOn)}) is held until you pay.
          </p>
        </div>

        {details.gateways.length === 0 ? (
          <Alert variant="info" title="Payment is not available right now">
            Please try again later or write to {SUPPORT_EMAIL}.
          </Alert>
        ) : (
          <ul className="space-y-3">
            {details.gateways.map((g) => {
              const { label, note, Icon } = GATEWAY[g.gateway];
              return (
                <li key={g.gateway}>
                  <Button
                    variant={g.gateway === "STRIPE" ? "default" : "outline"}
                    className="h-auto w-full justify-between rounded-xl px-5 py-4 text-left"
                    loading={starting === g.gateway}
                    disabled={starting !== null}
                    onClick={() => pay(g.gateway)}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="!size-5" aria-hidden />
                      <span className="flex flex-col whitespace-normal">
                        <span className="text-base font-semibold">{label}</span>
                        <span className="text-xs font-normal opacity-80">{note}</span>
                      </span>
                    </span>
                    <span className="text-lg font-bold">{formatMoney(g.amountMinor, g.currency)}</span>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {error && <Alert variant="error">{error}</Alert>}

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" aria-hidden /> You will pay on the payment provider&apos;s secure page. We never see your card details.
        </p>
        <p className="text-sm text-muted-foreground">
          Something wrong in your details? Use the &ldquo;edit your details&rdquo; link in the same email, before you pay.
        </p>
      </CardContent>
    </Card>
  );
}
