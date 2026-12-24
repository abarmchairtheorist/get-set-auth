import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./icon";

type TextInputProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** A button beside the input, or below it on narrow screens. */
  action?: ReactNode;
  /** The search boxes: taller, with an icon. */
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
        <div className="relative w-full min-w-0">
          {large && (
            <Icon name="search" size={20} className="pointer-events-none absolute top-4 left-4 text-muted" />
          )}
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={message ? `${id}-message` : undefined}
            className={`${large ? "h-13 pr-4 pl-11" : "h-11 px-3"} w-full min-w-0 rounded-md border bg-raised text-base text-ellipsis placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface ${error ? "border-danger" : "border-control"}`}
            {...props}
          />
        </div>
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
