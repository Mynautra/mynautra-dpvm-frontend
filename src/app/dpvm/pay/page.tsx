import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { PayView } from "@/components/pay-view";

export const metadata: Metadata = { title: "Pay for your place" };

export default function PayPage() {
  return (
    <PageShell title="Pay for your" accent="place" width="max-w-xl">
      <PayView />
    </PageShell>
  );
}
