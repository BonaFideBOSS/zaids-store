"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SearchBar } from "@/components/store/search-bar";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FilterOption {
  id: string;
  name: string;
  slug: string;
}

interface FilterSidebarProps {
  categories: FilterOption[];
  brands: FilterOption[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parse a comma-separated param string into an array of slugs. */
function parseMultiParam(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Serialize an array of slugs into a comma-separated string. */
function serializeMultiParam(values: string[]): string {
  return values.join(",");
}

// ---------------------------------------------------------------------------
// CheckboxGroup — reusable for categories and brands
// ---------------------------------------------------------------------------

function CheckboxGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (slugs: string[]) => void;
}) {
  function handleToggle(slug: string, checked: boolean) {
    if (checked) {
      onChange([...selected, slug]);
    } else {
      onChange(selected.filter((s) => s !== slug));
    }
  }

  if (options.length === 0) return null;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-col gap-2">
        {options.map((option) => {
          const isChecked = selected.includes(option.slug);
          return (
            <Label
              key={option.id}
              className="flex cursor-pointer items-center gap-2 text-sm font-normal"
            >
              <Checkbox
                checked={isChecked}
                onCheckedChange={(checked) =>
                  handleToggle(option.slug, checked === true)
                }
                aria-label={option.name}
              />
              <span>{option.name}</span>
            </Label>
          );
        })}
      </div>
    </fieldset>
  );
}

// ---------------------------------------------------------------------------
// PriceRangeInputs
// ---------------------------------------------------------------------------

function PriceRangeInputs({
  minPrice,
  maxPrice,
  onMinChange,
  onMaxChange,
}: {
  minPrice: string;
  maxPrice: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
}) {
  const minNum = minPrice ? Number(minPrice) : undefined;
  const maxNum = maxPrice ? Number(maxPrice) : undefined;
  const hasError =
    minNum !== undefined &&
    maxNum !== undefined &&
    !isNaN(minNum) &&
    !isNaN(maxNum) &&
    minNum > maxNum;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Price Range</legend>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Input
            type="number"
            placeholder="Min"
            min={0}
            value={minPrice}
            onChange={(e) => onMinChange(e.target.value)}
            aria-label="Minimum price"
            className={hasError ? "border-destructive" : ""}
          />
        </div>
        <span className="text-sm text-muted-foreground">-</span>
        <div className="flex-1">
          <Input
            type="number"
            placeholder="Max"
            min={0}
            value={maxPrice}
            onChange={(e) => onMaxChange(e.target.value)}
            aria-label="Maximum price"
            className={hasError ? "border-destructive" : ""}
          />
        </div>
      </div>
      {hasError && (
        <p className="mt-1 text-xs text-destructive">
          Min price must be less than or equal to max price.
        </p>
      )}
    </fieldset>
  );
}

// ---------------------------------------------------------------------------
// useDebounce (for price inputs)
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
// FilterSidebar Component
// ---------------------------------------------------------------------------

export function FilterSidebar({ categories, brands }: FilterSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ---------------------------------------------------------------------------
  // Local state derived from URL
  // ---------------------------------------------------------------------------

  const [selectedCategories, setSelectedCategories] = React.useState<string[]>(
    () => parseMultiParam(searchParams.get("category"))
  );
  const [selectedBrands, setSelectedBrands] = React.useState<string[]>(() =>
    parseMultiParam(searchParams.get("brand"))
  );
  const [minPrice, setMinPrice] = React.useState(
    searchParams.get("minPrice") ?? ""
  );
  const [maxPrice, setMaxPrice] = React.useState(
    searchParams.get("maxPrice") ?? ""
  );

  // Debounce price inputs so we don't push on every keystroke
  const debouncedMinPrice = useDebounce(minPrice, 300);
  const debouncedMaxPrice = useDebounce(maxPrice, 300);

  // ---------------------------------------------------------------------------
  // Sync URL when filters change
  // ---------------------------------------------------------------------------

  const pushFilters = React.useCallback(
    (overrides?: {
      categories?: string[];
      brands?: string[];
      min?: string;
      max?: string;
    }) => {
      const cats = overrides?.categories ?? selectedCategories;
      const brnds = overrides?.brands ?? selectedBrands;
      const min = overrides?.min ?? debouncedMinPrice;
      const max = overrides?.max ?? debouncedMaxPrice;

      const params = new URLSearchParams(searchParams.toString());

      // Categories
      if (cats.length > 0) {
        params.set("category", serializeMultiParam(cats));
      } else {
        params.delete("category");
      }

      // Brands
      if (brnds.length > 0) {
        params.set("brand", serializeMultiParam(brnds));
      } else {
        params.delete("brand");
      }

      // Price range
      if (min && !isNaN(Number(min)) && Number(min) > 0) {
        params.set("minPrice", min);
      } else {
        params.delete("minPrice");
      }

      if (max && !isNaN(Number(max)) && Number(max) > 0) {
        params.set("maxPrice", max);
      } else {
        params.delete("maxPrice");
      }

      // Reset page when filters change
      params.delete("page");

      const qs = params.toString();
      const href = qs ? `/products?${qs}` : "/products";
      router.push(href);
    },
    [
      selectedCategories,
      selectedBrands,
      debouncedMinPrice,
      debouncedMaxPrice,
      searchParams,
      router,
    ]
  );

  // Push to URL when categories or brands change (immediate)
  const isInitialMount = React.useRef(true);

  React.useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    pushFilters();
  }, [selectedCategories, selectedBrands, debouncedMinPrice, debouncedMaxPrice]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync local state when URL changes externally (e.g. browser back/forward)
  React.useEffect(() => {
    setSelectedCategories(parseMultiParam(searchParams.get("category")));
    setSelectedBrands(parseMultiParam(searchParams.get("brand")));
    setMinPrice(searchParams.get("minPrice") ?? "");
    setMaxPrice(searchParams.get("maxPrice") ?? "");
  }, [searchParams]);

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    selectedBrands.length > 0 ||
    minPrice !== "" ||
    maxPrice !== "" ||
    searchParams.has("search");

  // ---------------------------------------------------------------------------
  // Clear all filters
  // ---------------------------------------------------------------------------

  function handleClearAll() {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setMinPrice("");
    setMaxPrice("");
    router.push("/products");
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <aside
      className="flex flex-col gap-5"
      aria-label="Product filters"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <SlidersHorizontal className="size-4" />
          Filters
        </h2>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleClearAll}
          >
            Clear all
          </Button>
        )}
      </div>

      <Separator />

      {/* Search */}
      <SearchBar placeholder="Search products..." />

      <Separator />

      {/* Categories */}
      <CheckboxGroup
        label="Categories"
        options={categories}
        selected={selectedCategories}
        onChange={setSelectedCategories}
      />

      {brands.length > 0 && (
        <>
          <Separator />

          {/* Brands */}
          <CheckboxGroup
            label="Brands"
            options={brands}
            selected={selectedBrands}
            onChange={setSelectedBrands}
          />
        </>
      )}

      <Separator />

      {/* Price Range */}
      <PriceRangeInputs
        minPrice={minPrice}
        maxPrice={maxPrice}
        onMinChange={setMinPrice}
        onMaxChange={setMaxPrice}
      />
    </aside>
  );
}
