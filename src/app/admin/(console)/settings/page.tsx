import type { Metadata } from "next";
import { SchoolSettingsView } from "@/components/admin/school-settings-view";

export const metadata: Metadata = { title: "School emails" };

export default function AdminSettingsPage() {
  return <SchoolSettingsView />;
}
