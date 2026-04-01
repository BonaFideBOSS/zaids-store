import Image from "next/image";
import Link from "next/link";
import { Building2 } from "lucide-react";

import { prisma } from "@/lib/prisma";

async function getActiveBrands() {
  const brands = await prisma.brand.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
    },
  });

  return brands;
}

export async function BrandsSection() {
  const brands = await getActiveBrands();

  if (brands.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Our Brands
        </h2>
        <p className="mt-4 text-muted-foreground">
          No brands available yet. Check back soon!
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Our Brands
      </h2>

      <div className="relative mt-6">
        <div className="-mx-4 flex gap-6 overflow-x-auto px-4 pb-4 snap-x snap-mandatory scrollbar-thin sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/products?brand=${brand.slug}`}
              className="group flex flex-none snap-start flex-col items-center gap-3"
            >
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-card ring-1 ring-foreground/10 transition-all duration-200 group-hover:shadow-md group-hover:ring-primary/30 sm:h-24 sm:w-24">
                {brand.logoUrl ? (
                  <Image
                    src={brand.logoUrl}
                    alt={brand.name}
                    fill
                    sizes="96px"
                    className="object-contain p-2"
                  />
                ) : (
                  <Building2
                    className="size-8 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                )}
              </div>

              <span className="max-w-[96px] truncate text-center text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary sm:text-sm">
                {brand.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
