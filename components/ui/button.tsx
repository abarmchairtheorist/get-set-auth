import type { ComponentProps } from "react";

const variants = {
  primary: "rounded-[7px] bg-accent px-4 py-2 text-on-accent hover:opacity-90",
  /** The same weight as primary, for a choice we are less sure of. */
  secondary: "rounded-[7px] border border-control bg-raised px-4 py-[7px] hover:border-accent hover:text-accent",
  small: "rounded-md border border-control bg-raised px-2.5 py-1 text-xs leading-4 hover:border-accent hover:text-accent",
};

type Variant = keyof typeof variants;

/** Also for links that look like buttons. */
export const buttonClass = (variant: Variant = "primary", className = "") =>
  `inline-flex w-fit shrink-0 cursor-pointer items-center justify-center text-sm font-medium whitespace-nowrap ${variants[variant]} ${className}`;

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
