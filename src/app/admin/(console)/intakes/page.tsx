import type { Metadata } from "next";
import { IntakesView } from "@/components/admin/intakes-view";

export const metadata: Metadata = { title: "Course months" };

export default function AdminIntakesPage() {
  return <IntakesView />;
}
