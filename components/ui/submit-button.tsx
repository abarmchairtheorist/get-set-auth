"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";

type Props = Omit<Parameters<typeof Button>[0], "type" | "children"> & {
  children: string;
  /** Shown from the click until the next page appears. */
  busy: string;
};

export function SubmitButton({ children, busy, ...props }: Props) {
  const { pending } = useFormStatus();
  return (
    <>
      <Button type="submit" aria-disabled={pending} {...props}>
        {pending ? busy : children}
      </Button>
      <span role="status" className="sr-only">
        {pending ? busy : ""}
      </span>
    </>
  );
}
