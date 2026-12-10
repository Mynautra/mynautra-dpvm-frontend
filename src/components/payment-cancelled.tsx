"use client";

import { RotateCcw, CircleSlash } from "lucide-react";
import { StatusPanel } from "@/components/link-states";
import { ButtonLink } from "@/components/ui/button";
import { useLinkToken } from "@/lib/use-link-token";

/**
 * Where Stripe sends a student who left checkout. The pay token never goes in Stripe's return URL
 * (it would reach logs and Referers), so "Try again" is offered only when this tab still holds the
 * token from opening the pay link; otherwise the student uses the link in their email.
 */
export function PaymentCancelled() {
  const token = useLinkToken("pay");
  return (
    <StatusPanel icon={<CircleSlash aria-hidden />} tone="bg-surface-2 text-ink-soft" title="You have not been charged"
      action={token ? <ButtonLink href="/dpvm/pay" size="lg"><RotateCcw /> Try again</ButtonLink> : undefined}>
      {token ? "Your payment was not completed. You can try again now." : "Your payment was not completed. Use the link in your email to try again."}
    </StatusPanel>
  );
}
