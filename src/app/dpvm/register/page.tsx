import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { BookingForm } from "@/components/booking-form";

export const metadata: Metadata = { title: "Register for the DPVM course" };

export default function RegisterPage() {
  return (
    <PageShell
      title="Register for the"
      accent="DPVM course"
      lead="Tell us about yourself once. After you pay, we fill in your registration form for you, and you only need to sign it."
    >
      <BookingForm />
    </PageShell>
  );
}
