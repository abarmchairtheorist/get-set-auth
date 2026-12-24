import type { ComponentProps } from "react";

const variants = {
  primary: "bg-accent text-on-accent px-4 enabled:hover:bg-accent-hover [a]:hover:bg-accent-hover",
  secondary: "border border-control bg-raised px-4 enabled:hover:bg-surface [a]:hover:bg-surface",
  quiet: "px-2 text-muted enabled:hover:text-text",
};

type Variant = keyof typeof variants;

/** Also for links that look like buttons. */
export const buttonClass = (variant: Variant = "primary", className = "") =>
  `inline-flex h-11 w-fit shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
