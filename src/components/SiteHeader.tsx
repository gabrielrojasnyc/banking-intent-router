import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
      <Link
        href="/"
        className="flex items-center gap-2 text-xl font-medium tracking-tight"
      >
        <span
          aria-hidden
          className="size-5 rounded-full bg-ink shadow-[3px_3px_0_var(--signal)]"
        />
        Fennick
      </Link>
      <p className="text-sm text-ink-soft">A demonstration. Not a real bank.</p>
    </header>
  );
}
