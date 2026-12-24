import Link from "next/link";

export default function GuideNotFound() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 md:px-8 md:py-16">
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight">
        There is no guide at this address.
      </h1>
      <p className="mt-3 text-muted">
        Check the link, or{" "}
        <Link href="/" className="text-accent underline underline-offset-4">
          search for the app
        </Link>
        .
      </p>
    </main>
  );
}
