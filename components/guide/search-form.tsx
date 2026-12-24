import Form from "next/form";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";

export function SearchForm({ query }: { query?: string }) {
  return (
    <Form action="/search" role="search">
      <TextInput
        key={query}
        id="app"
        name="q"
        label="App name or website"
        placeholder="Search an app or enter its developer website."
        defaultValue={query}
        maxLength={200}
        required
        autoComplete="off"
        action={<Button type="submit">Find setup requirements</Button>}
      />
    </Form>
  );
}
