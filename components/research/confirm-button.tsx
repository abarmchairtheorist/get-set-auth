import { startRun } from "@/app/search/actions";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";
import { signChoice } from "@/lib/visitor";

/** Starts a run for one site. Signed, so only a site and name we offered can be sent. */
export function ConfirmButton({
  site,
  name,
  askName = false,
  variant,
  children,
}: {
  site: string;
  name: string;
  /** Lets the visitor give the app's name when the site did not. */
  askName?: boolean;
  variant?: "primary" | "secondary";
  children: string;
}) {
  return (
    <form action={startRun} className={askName ? "w-full space-y-3 sm:w-72 sm:shrink-0" : undefined}>
      {askName && (
        <TextInput
          id={`name-${site}`}
          name="typed"
          label="App name (optional)"
          hint="We use it only if the app’s own pages show it too."
          maxLength={60}
          autoComplete="off"
        />
      )}
      <input type="hidden" name="site" value={site} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="token" value={signChoice(site, name)} />
      <Button type="submit" variant={variant} aria-label={`${children}: ${site}`}>
        {children}
      </Button>
    </form>
  );
}
