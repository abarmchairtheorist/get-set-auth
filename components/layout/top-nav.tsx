import Link from "next/link";
import { ThemeSwitch } from "./theme-switch";

export function TopNav() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 md:px-8">
        <Link href="/" className="font-semibold tracking-tight">
          Get Set Auth
        </Link>
        <ThemeSwitch />
      </div>
    </header>
  );
}
