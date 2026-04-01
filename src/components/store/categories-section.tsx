import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";

import { prisma } from "@/lib/prisma";

async function getActiveCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      imageUrl: true,
    },
  });

  return categories;
}

export async function CategoriesSection() {
  const categories = await getActiveCategories();

  if (categories.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Shop by Category
        </h2>
        <p className="mt-4 text-muted-foreground">
          No categories available yet. Check back soon!
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Shop by Category
      </h2>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/products?category=${category.slug}`}
            className="group relative flex flex-col items-center overflow-hidden rounded-xl border bg-card p-4 ring-1 ring-foreground/10 transition-all duration-200 hover:shadow-lg hover:ring-primary/30"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
              {category.imageUrl ? (
                <Image
                  src={category.imageUrl}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <LayoutGrid
                    className="size-10 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            <span className="mt-3 text-center text-sm font-medium text-card-foreground group-hover:text-primary">
              {category.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
