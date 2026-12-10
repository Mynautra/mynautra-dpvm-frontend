import type { Metadata } from "next";
import { BookingDetailView } from "@/components/admin/booking-detail";

export const metadata: Metadata = { title: "Booking" };

export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingDetailView id={id} />;
}
