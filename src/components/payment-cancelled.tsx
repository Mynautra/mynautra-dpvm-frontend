"use client";

import { useRouter } from "next/navigation";
import { RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLinkToken } from "@/lib/use-link-token";

/**
 * Where Stripe sends a student who left checkout. The pay token never goes in Stripe's return URL
 * (it would reach logs and Referers), so "Try again" is offered only when this tab still holds the
 * token from opening the pay link; otherwise the student uses the link in their email.
 */
export function PaymentCancelled() {
  const router = useRouter();
  const token = useLinkToken("pay");
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground"><XCircle className="size-7" aria-hidden /></span>
        <h2 className="text-2xl font-semibold">You have not been charged</h2>
        {token ? (
          <>
            <p className="max-w-md text-muted-foreground">Your payment was not completed. You can try again now.</p>
            <Button size="lg" onClick={() => router.push("/dpvm/pay")}><RotateCcw /> Try again</Button>
          </>
        ) : (
          <p className="max-w-md text-muted-foreground">Your payment was not completed. Use the link in your email to try again.</p>
        )}
      </CardContent>
    </Card>
  );
}
