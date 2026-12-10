import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { EditView } from "@/components/edit-view";

export const metadata: Metadata = { title: "Edit your details" };

export default function EditPage() {
  return (
    <PageShell title="Edit your" accent="details" lead="Change anything that is wrong, until you pay. Only the fields you change are saved." width="max-w-5xl">
      <EditView />
    </PageShell>
  );
}
