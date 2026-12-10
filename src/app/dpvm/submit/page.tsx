import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SubmitView } from "@/components/submit-view";

export const metadata: Metadata = { title: "Send your documents" };

export default function SubmitPage() {
  return (
    <PageShell eyebrow="Step 3 of 3 · Documents" title="Send your" accent="documents" lead="Download your filled form, sign it, then upload it with your Certificate of Competency and passport.">
      <SubmitView />
    </PageShell>
  );
}
