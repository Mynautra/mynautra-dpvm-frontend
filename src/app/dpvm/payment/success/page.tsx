import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { Loading } from "@/components/link-states";
import { PaymentStatus } from "@/components/payment-status";

export const metadata: Metadata = { title: "Payment" };

export default function PaymentSuccessPage() {
  return (
    <PageShell title="Your" accent="payment" width="max-w-xl">
      <Suspense fallback={<Loading />}>
        <PaymentStatus />
      </Suspense>
    </PageShell>
  );
}
