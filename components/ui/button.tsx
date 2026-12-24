import type { ComponentProps } from "react";

const variants = {
  primary: "bg-accent text-on-accent px-4 enabled:hover:opacity-90",
  secondary: "border border-control px-4 enabled:hover:bg-surface",
  quiet: "px-2 text-muted enabled:hover:text-text",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
};

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-md text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
