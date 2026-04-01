"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SearchBarProps {
  /** Placeholder text shown when input is empty */
  placeholder?: string;
  /** Debounce delay in milliseconds (default: 300) */
  debounceMs?: number;
  /** Additional CSS classes for the wrapper */
  className?: string;
}

// ---------------------------------------------------------------------------
// Hook: useDebounce
// ---------------------------------------------------------------------------

function useDebounce<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}

// ---------------------------------------------------------------------------
// SearchBar Component
// ---------------------------------------------------------------------------

export function SearchBar({
  placeholder = "Search products...",
  debounceMs = 300,
  className,
}: SearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSearch = searchParams.get("search") ?? "";
  const [query, setQuery] = React.useState(currentSearch);
  const debouncedQuery = useDebounce(query, debounceMs);

  // Sync the URL when the debounced value changes
  React.useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = debouncedQuery.trim();

    if (trimmed) {
      params.set("search", trimmed);
    } else {
      params.delete("search");
    }

    // Reset to page 1 when search changes
    params.delete("page");

    const qs = params.toString();
    const href = qs ? `/products?${qs}` : "/products";

    // Only push if the URL actually changed
    const currentQs = searchParams.toString();
    if (qs !== currentQs) {
      router.push(href);
    }
  }, [debouncedQuery, router, searchParams]);

  // Sync local state when URL changes externally (e.g. "Clear filters")
  React.useEffect(() => {
    setQuery(searchParams.get("search") ?? "");
  }, [searchParams]);

  function handleClear() {
    setQuery("");
  }

  return (
    <div className={className}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8 pr-8"
          aria-label="Search products"
        />
        {query.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="absolute right-1.5"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <X className="size-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
