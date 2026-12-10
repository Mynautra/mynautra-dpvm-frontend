import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { PaymentCancelled } from "@/components/payment-cancelled";

export const metadata: Metadata = { title: "Payment not completed" };

export default function PaymentCancelPage() {
  return (
    <PageShell title="Payment" accent="not completed" width="max-w-xl">
      <PaymentCancelled />
    </PageShell>
  );
}
