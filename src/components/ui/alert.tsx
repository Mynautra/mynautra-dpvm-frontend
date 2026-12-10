import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tone = {
  error: { box: "border-danger/20 bg-danger-50", icon: "text-danger", Icon: AlertCircle },
  success: { box: "border-success/20 bg-success-50", icon: "text-success", Icon: CheckCircle2 },
  warning: { box: "border-warning/25 bg-warning-50", icon: "text-warning", Icon: TriangleAlert },
  info: { box: "border-blue/15 bg-blue-50", icon: "text-blue", Icon: Info },
};

export function Alert({ variant = "info", title, children, className }: {
  variant?: keyof typeof tone;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const { box, icon, Icon } = tone[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border px-4 py-3.5 text-sm", box, className)}>
      <Icon className={cn("mt-0.5 size-[18px] shrink-0", icon)} aria-hidden />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold text-navy">{title}</p>}
        {children && <div className="text-ink-soft">{children}</div>}
      </div>
    </div>
  );
}
