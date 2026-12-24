import Form from "next/form";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextInput } from "@/components/ui/text-input";

const field = {
  id: "app",
  name: "q",
  placeholder: "Slack or slack.com",
  maxLength: 200,
  autoComplete: "off",
};
const LABEL = "App name or website";
const SUBMIT = "Find setup requirements";
const BUSY = "Looking…";

/** The home page's search, with the moving border. */
export function HomeSearch() {
  return (
    <Form
      action="/search"
      role="search"
      className="glow relative flex flex-col gap-1.5 rounded-xl p-1.5 outline-offset-3 outline-accent focus-within:outline-2 sm:flex-row"
    >
      <label htmlFor={field.id} className="sr-only">
        {LABEL}
      </label>
      {/* The form's own outline shows the focus. */}
      <input
        {...field}
        className="min-w-0 flex-1 bg-transparent px-3 py-[9px] text-[15px]/[22px] outline-none placeholder:text-muted"
      />
      <SubmitButton busy={BUSY} className="px-[18px] text-base! max-sm:w-full max-sm:py-2.5">
        {SUBMIT}
      </SubmitButton>
    </Form>
  );
}

export function SearchForm({ query, error }: { query?: string; error?: string }) {
  return (
    <Form action="/search" role="search">
      <TextInput
        key={query}
        {...field}
        label={LABEL}
        defaultValue={query}
        error={error}
        action={<SubmitButton busy={BUSY}>{SUBMIT}</SubmitButton>}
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
          <SubmitButton busy={BUSY} variant="secondary">
            Check this website
          </SubmitButton>
        }
      />
    </Form>
  );
}
