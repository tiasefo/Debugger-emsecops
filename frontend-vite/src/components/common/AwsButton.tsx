import { cn } from "@/lib/utils";
import React from "react";

type Variant = "primary" | "secondary" | "link" | "danger";

export function AwsButton({
  variant = "secondary", className, children, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] border border-[var(--aws-orange)] font-semibold",
    secondary: "bg-white hover:bg-[var(--aws-surface-alt)] text-[var(--aws-navy)] border border-[var(--input)]",
    link: "bg-transparent text-[var(--aws-info)] hover:underline border border-transparent px-2",
    danger: "bg-[var(--aws-danger)] hover:opacity-90 text-white border border-[var(--aws-danger)] font-semibold",
  };
  return (
    <button className={cn(
      "inline-flex items-center gap-1.5 rounded text-sm px-3 py-1.5 transition-colors disabled:opacity-50",
      styles[variant], className)} {...props}>
      {children}
    </button>
  );
}