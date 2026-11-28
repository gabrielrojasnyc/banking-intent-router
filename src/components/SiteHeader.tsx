import Image from "next/image";
import Link from "next/link";
import { BANK_NAME } from "@/brand";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-6 py-5">
      <Link
        href="/"
        className="flex items-center gap-2.5 whitespace-nowrap text-xl font-medium tracking-tight"
      >
        <Image
          src="/icon.png"
          alt=""
          width={32}
          height={32}
          loading="eager"
          unoptimized
        />
        {BANK_NAME}
      </Link>
      <p className="text-sm text-ink-soft">A demonstration. Not a real bank.</p>
    </header>
  );
}
