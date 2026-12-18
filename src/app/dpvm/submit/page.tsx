import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { ReviewView } from "@/components/review-view";

export const metadata: Metadata = { title: "Review your registration" };

/** The link in the payment email (kept at /dpvm/submit so links already sent keep working). */
export default function ReviewPage() {
  return (
    <PageShell eyebrow="Last step · Review" title="Review your" accent="registration" width="max-w-6xl"
      lead="We have filled in your registration form and signed it with your signature. Check it, then approve it and we send it to the school.">
      <ReviewView />
    </PageShell>
  );
}
