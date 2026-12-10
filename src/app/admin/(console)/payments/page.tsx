import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentsList } from "@/components/admin/payments-list";

export const metadata: Metadata = { title: "Payments" };

export default function AdminPaymentsPage() {
  return (
    <Suspense>
      <PaymentsList />
    </Suspense>
  );
}
