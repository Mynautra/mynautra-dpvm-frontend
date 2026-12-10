import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tone = {
  error: { box: "border-destructive/30 bg-destructive/5 text-destructive", Icon: AlertCircle },
  success: { box: "border-success/30 bg-success/5 text-success", Icon: CheckCircle2 },
  info: { box: "border-brand/20 bg-tint text-brand", Icon: Info },
};

export function Alert({ variant = "info", title, children, className }: {
  variant?: keyof typeof tone;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const { box, Icon } = tone[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-lg border p-4 text-sm", box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-foreground/80">{children}</div>}
      </div>
    </div>
  );
}
