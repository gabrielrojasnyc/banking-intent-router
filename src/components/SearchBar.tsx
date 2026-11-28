"use client";

import { Search } from "lucide-react";

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSubmit: () => void;
  submitLabel: string;
}

export function SearchBar({
  query,
  onQueryChange,
  onSubmit,
  submitLabel,
}: SearchBarProps) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="mx-auto flex w-full max-w-xl items-center gap-2 rounded-full border border-line bg-paper py-1.5 pl-5 pr-1.5 shadow-[0_8px_30px_rgba(20,22,26,0.08)] focus-within:border-ink"
    >
      <Search aria-hidden className="size-5 shrink-0 text-ink-soft" />
      <input
        type="text"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        maxLength={280}
        autoFocus
        autoComplete="off"
        aria-label="Describe what you need"
        placeholder="I think someone used my card in Lisbon"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none focus-visible:outline-none placeholder:text-ink-soft/70"
      />
      <button
        type="submit"
        className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-[3px_3px_0_var(--signal)] hover:bg-ink/85"
      >
        {submitLabel}
      </button>
    </form>
  );
}
