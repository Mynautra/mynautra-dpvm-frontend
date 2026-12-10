import type { NextRequest } from "next/server";
import { forwardAuth } from "@/lib/server/auth-proxy";

export const dynamic = "force-dynamic";

export function POST(req: NextRequest) {
  return forwardAuth(req, "refresh-token");
}
