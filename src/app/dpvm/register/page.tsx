import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { BookingForm } from "@/components/booking-form";

export const metadata: Metadata = { title: "Register for the DPVM course" };

export default function RegisterPage() {
  return (
    <PageShell
      title="Register for the"
      accent="DPVM course"
      lead="Ten short steps, about eight minutes. Have your passport and Certificate of Competency ready to upload. After you pay, we fill in and sign your registration form for you, and you approve it."
      width="max-w-5xl"
    >
      <BookingForm />
    </PageShell>
  );
}
