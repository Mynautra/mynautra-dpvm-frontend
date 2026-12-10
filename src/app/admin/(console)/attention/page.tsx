import type { Metadata } from "next";
import { AttentionView } from "@/components/admin/attention-view";

export const metadata: Metadata = { title: "Needs attention" };

export default function AdminAttentionPage() {
  return <AttentionView />;
}
