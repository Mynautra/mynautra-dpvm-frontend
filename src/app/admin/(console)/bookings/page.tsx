import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingsList } from "@/components/admin/bookings-list";

export const metadata: Metadata = { title: "Bookings" };

export default function AdminBookingsPage() {
  return (
    <Suspense>
      <BookingsList />
    </Suspense>
  );
}
