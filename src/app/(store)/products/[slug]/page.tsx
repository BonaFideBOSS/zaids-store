import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { createProductMetadata } from "@/lib/metadata";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductInfo } from "@/components/store/product-info";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

async function getProduct(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { displayOrder: "asc" } },
      category: { select: { name: true, slug: true } },
      brand: { select: { name: true, slug: true } },
    },
  });

  return product;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const firstImage = product.images[0];

  return createProductMetadata({
    name: product.name,
    description: product.description,
    image: firstImage?.url,
    price: product.price.toString(),
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    notFound();
  }

  const firstImage = product.images[0];

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <ProductGallery
          images={product.images.map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
          }))}
          productName={product.name}
        />

        {/* Product info */}
        <ProductInfo
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price.toString(),
            compareAtPrice: product.compareAtPrice?.toString() ?? null,
            description: product.description,
            stock: product.stock,
            category: product.category,
            brand: product.brand,
            image: firstImage?.url,
          }}
        />
      </div>
    </div>
  );
}
