import { Suspense } from "react";

import { HeroSection } from "@/components/store/hero-section";
import { FeaturedProducts } from "@/components/store/featured-products";
import { Skeleton } from "@/components/ui/skeleton";

function HeroSkeleton() {
  return (
    <div className="bg-primary/20 animate-pulse">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36">
        <div className="max-w-2xl space-y-4">
          <Skeleton className="h-10 w-3/4 bg-primary/10" />
          <Skeleton className="h-5 w-full bg-primary/10" />
          <Skeleton className="h-5 w-2/3 bg-primary/10" />
        </div>
      </div>
    </div>
  );
}

function FeaturedProductsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-8 w-56" />
      <div className="mt-6 flex gap-4 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-[260px] flex-none sm:w-[280px]">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="mt-3 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection />
      </Suspense>

      <Suspense fallback={<FeaturedProductsSkeleton />}>
        <FeaturedProducts />
      </Suspense>
    </>
  );
}
