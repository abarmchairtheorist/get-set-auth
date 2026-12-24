import Form from "next/form";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";

type Props = { query?: string; error?: string; large?: boolean };

export function SearchForm({ query, error, large }: Props) {
  return (
    <Form action="/search" role="search">
      <TextInput
        key={query}
        id="app"
        name="q"
        label="App name or website"
        placeholder="Slack or slack.com"
        defaultValue={query}
        error={error}
        maxLength={200}
        autoComplete="off"
        large={large}
        action={
          <Button type="submit" className={large ? "h-13 px-6" : ""}>
            Find setup requirements
          </Button>
        }
      />
    </Form>
  );
}

/** The way out when no suggestion is right. */
export function WebsiteForm({ label }: { label: string }) {
  return (
    <Form action="/search">
      <TextInput
        id="website"
        name="q"
        label={label}
        placeholder="example.com"
        maxLength={200}
        required
        autoComplete="off"
        inputMode="url"
        action={
          <Button type="submit" variant="secondary">
            Check this website
          </Button>
        }
      />
    </Form>
  );
}
