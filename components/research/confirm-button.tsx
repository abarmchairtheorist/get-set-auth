import { startRun } from "@/app/search/actions";
import { Button } from "@/components/ui/button";
import { signChoice } from "@/lib/visitor";

/** Starts a run for one site. Signed, so only a site and name we offered can be sent. */
export function ConfirmButton({
  site,
  name,
  children,
}: {
  site: string;
  name: string;
  children: string;
}) {
  return (
    <form action={startRun}>
      <input type="hidden" name="site" value={site} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="token" value={signChoice(site, name)} />
      <Button type="submit" aria-label={`${children}: ${site}`}>
        {children}
      </Button>
    </form>
  );
}
