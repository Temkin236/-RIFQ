import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold press disabled:cursor-not-allowed disabled:opacity-50 min-h-target select-none";
const variants: Record<Variant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong border-2 border-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.14)]",
  secondary: "glass text-fg border-2 !border-line-strong hover:!border-brand hover:text-brand",
  ghost: "text-fg hover:bg-surface-2 border-2 border-transparent",
  danger: "bg-card text-danger border-2 border-danger hover:bg-danger-soft",
};
const sizes: Record<Size, string> = {
  md: "px-4 text-[0.95rem]",
  lg: "px-6 text-base sm:text-lg",
  icon: "min-w-target px-0",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
