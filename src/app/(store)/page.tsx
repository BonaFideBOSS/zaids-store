import { Suspense } from "react";

import { HeroSection } from "@/components/store/hero-section";
import { FeaturedProducts } from "@/components/store/featured-products";
import { CategoriesSection } from "@/components/store/categories-section";
import { BrandsSection } from "@/components/store/brands-section";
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

function CategoriesSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-8 w-48" />
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center rounded-xl border p-4">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mt-3 h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

function BrandsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Skeleton className="h-8 w-36" />
      <div className="mt-6 flex gap-6 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-3">
            <Skeleton className="h-20 w-20 rounded-full sm:h-24 sm:w-24" />
            <Skeleton className="h-4 w-16" />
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

      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesSection />
      </Suspense>

      <Suspense fallback={<BrandsSkeleton />}>
        <BrandsSection />
      </Suspense>
    </>
  );
}
