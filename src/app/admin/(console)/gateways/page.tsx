import type { Metadata } from "next";
import { GatewaysView } from "@/components/admin/gateways-view";

export const metadata: Metadata = { title: "Fees & gateways" };

export default function AdminGatewaysPage() {
  return <GatewaysView />;
}
