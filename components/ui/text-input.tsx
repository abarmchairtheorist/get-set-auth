import type { ComponentProps, ReactNode } from "react";

type TextInputProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** A button beside the input, or below it on narrow screens. */
  action?: ReactNode;
};

export function TextInput({ id, label, hint, error, action, ...props }: TextInputProps) {
  const message = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          className={`w-full min-w-0 rounded-[7px] border bg-raised px-3 py-[7px] text-ellipsis placeholder:text-muted ${error ? "border-danger-ink" : "border-control"}`}
          {...props}
        />
        {action}
      </div>
      {message && (
        <p id={`${id}-message`} className={`mt-1 text-sm ${error ? "text-danger-ink" : "text-muted"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
