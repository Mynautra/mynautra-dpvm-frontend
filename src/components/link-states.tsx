import { CalendarX, CheckCircle2, Clock, LinkIcon, Loader2, ServerCrash } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import type { LinkProblem } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/config";
import { cn } from "@/lib/utils";

export function Loading({ text = "Loading..." }: { text?: string }) {
  return (
    <Card className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden /> {text}
    </Card>
  );
}

const mail = <a className="font-semibold text-blue hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

const copy: Record<LinkProblem, { Icon: typeof Clock; tone: string; title: string; body: ReactNode }> = {
  invalid: {
    Icon: LinkIcon,
    tone: "bg-blue-50 text-blue",
    title: "This link is not valid",
    body: "Use the link in your latest email. If you asked for a new one, older links stop working.",
  },
  expired: {
    Icon: Clock,
    tone: "bg-warning-50 text-warning",
    title: "This link has expired",
    body: <>Contact us at {mail} and we will send you a new one.</>,
  },
  closed: {
    Icon: CalendarX,
    tone: "bg-warning-50 text-warning",
    title: "Booking for this month has closed",
    body: <>This link no longer works. If you still want a place, contact us at {mail}.</>,
  },
  done: { Icon: CheckCircle2, tone: "bg-success-50 text-success", title: "Nothing more to do here", body: null },
  unavailable: {
    Icon: ServerCrash,
    tone: "bg-danger-50 text-danger",
    title: "We could not load this page",
    body: "Something went wrong on our side. Please try again in a few minutes.",
  },
};

/** A big centred message: an icon in a soft badge, a title and a line or two. */
export function StatusPanel({ icon, tone, title, children, action }: {
  icon: ReactNode;
  tone: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className={cn("mb-1 grid size-16 place-items-center rounded-2xl [&_svg]:size-7", tone)}>{icon}</span>
      <h2 className="text-2xl font-semibold">{title}</h2>
      {children && <div className="max-w-md text-[15px] leading-relaxed text-muted-foreground">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </Card>
  );
}

/** A dead end: wrong, replaced, expired or already used link. `message` is the API's own sentence. */
export function LinkProblemCard({ problem, message }: { problem: LinkProblem; message?: string }) {
  const { Icon, tone, title, body } = copy[problem];
  return (
    <StatusPanel icon={<Icon aria-hidden />} tone={tone} title={title}>
      {problem === "done" ? message || body : body}
    </StatusPanel>
  );
}

export function MissingToken() {
  return <LinkProblemCard problem="invalid" />;
}
