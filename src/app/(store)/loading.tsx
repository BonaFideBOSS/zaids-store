import { Skeleton } from "@/components/ui/skeleton";

function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      {/* Image placeholder */}
      <Skeleton className="aspect-square w-full rounded-none rounded-t-xl" />

      {/* Card header: category badge + title */}
      <div className="space-y-2 px-4 pt-4">
        <Skeleton className="h-4 w-16 rounded-full" />
        <Skeleton className="h-5 w-3/4" />
      </div>

      {/* Card content: price */}
      <div className="px-4 pt-4 pb-4">
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}

export default function StoreLoading() {
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page heading skeleton */}
      <div className="mb-8 space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Product grid skeleton: matches ProductGrid layout */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
