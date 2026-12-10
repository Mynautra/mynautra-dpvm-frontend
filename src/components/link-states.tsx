import { CalendarX, CheckCircle2, Clock, LinkIcon, Loader2, ServerCrash } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { LinkProblem } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";

export function Loading({ text = "Loading..." }: { text?: string }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-center gap-3 py-14 text-muted-foreground" role="status">
        <Loader2 className="size-5 animate-spin" aria-hidden /> {text}
      </CardContent>
    </Card>
  );
}

const copy: Record<LinkProblem, { Icon: typeof Clock; title: string; body: ReactNode }> = {
  invalid: {
    Icon: LinkIcon,
    title: "This link is not valid",
    body: "Use the link in your latest email. If you asked for a new one, older links stop working.",
  },
  expired: {
    Icon: Clock,
    title: "This link has expired",
    body: (
      <>
        Contact us at{" "}
        <a className="font-medium text-brand hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{" "}
        and we will send you a new one.
      </>
    ),
  },
  closed: {
    Icon: CalendarX,
    title: "Booking for this month has closed",
    body: (
      <>
        This link no longer works. If you still want a place, contact us at{" "}
        <a className="font-medium text-brand hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </>
    ),
  },
  done: { Icon: CheckCircle2, title: "Nothing more to do here", body: null },
  unavailable: {
    Icon: ServerCrash,
    title: "We could not load this page",
    body: "Something went wrong on our side. Please try again in a few minutes.",
  },
};

/** A dead end: wrong, replaced, expired or already used link. `message` is the API's own sentence. */
export function LinkProblemCard({ problem, message }: { problem: LinkProblem; message?: string }) {
  const { Icon, title, body } = copy[problem];
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-tint text-brand">
          <Icon className="size-6" aria-hidden />
        </span>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{problem === "done" ? message || body : body}</p>
      </CardContent>
    </Card>
  );
}

export function MissingToken() {
  return <LinkProblemCard problem="invalid" />;
}
