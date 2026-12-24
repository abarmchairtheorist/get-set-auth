import type { ComponentProps, ReactNode } from "react";

type TextInputProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** A button beside the input, or below it on narrow screens. */
  action?: ReactNode;
  large?: boolean;
};

export function TextInput({
  id,
  label,
  hint,
  error,
  action,
  large = false,
  ...props
}: TextInputProps) {
  const message = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          className={`${large ? "h-12" : "h-10"} w-full min-w-0 rounded-md border bg-canvas px-3 text-base text-ellipsis placeholder:text-sm placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface md:text-[15px] ${error ? "border-danger" : "border-control"}`}
          {...props}
        />
        {action}
      </div>
      {message && (
        <p
          id={`${id}-message`}
          className={`mt-2 text-sm ${error ? "text-danger" : "text-muted"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
