import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonStyles = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-55 active:translate-y-px [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-navy text-white shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1px_2px_rgb(0_25_40/0.3)] hover:bg-navy-700",
        brand: "bg-brand text-navy shadow-[0_1px_2px_rgb(0_127_138/0.35)] hover:bg-brand-600 hover:text-white",
        outline: "border border-border-strong bg-surface text-foreground shadow-[var(--shadow-sm)] hover:border-navy/30 hover:bg-surface-2",
        ghost: "text-ink-soft hover:bg-navy/[0.05] hover:text-foreground",
        subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
        danger: "bg-danger text-white shadow-[0_1px_2px_rgb(208_41_58/0.35)] hover:bg-danger/90",
        "danger-outline": "border border-danger/30 bg-surface text-danger hover:bg-danger-50",
        link: "h-auto px-0 text-blue underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-9 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Variants = VariantProps<typeof buttonStyles>;
type Props = ButtonHTMLAttributes<HTMLButtonElement> & Variants & { loading?: boolean };

export function Button({ className, variant, size, loading, disabled, children, type = "button", ...props }: Props) {
  return (
    <button type={type} className={cn(buttonStyles({ variant, size }), className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ className, variant, size, ...props }: ComponentProps<typeof Link> & Variants) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
