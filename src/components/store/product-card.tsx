import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    compareAtPrice?: number | string | null;
    images: { url: string; altText?: string | null }[];
    category?: { name: string } | null;
  };
  className?: string;
}

function formatPrice(value: number | string): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return num.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}

function calculateDiscountPercent(
  price: number | string,
  compareAtPrice: number | string
): number {
  const priceNum =
    typeof price === "string" ? parseFloat(price) : price;
  const compareNum =
    typeof compareAtPrice === "string"
      ? parseFloat(compareAtPrice)
      : compareAtPrice;

  if (compareNum <= priceNum || compareNum === 0) return 0;
  return Math.round(((compareNum - priceNum) / compareNum) * 100);
}

export function ProductCard({ product, className }: ProductCardProps) {
  const firstImage = product.images[0];
  const hasComparePrice =
    product.compareAtPrice != null &&
    calculateDiscountPercent(product.price, product.compareAtPrice) > 0;
  const discountPercent = hasComparePrice
    ? calculateDiscountPercent(product.price, product.compareAtPrice!)
    : 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn("group/product-card block", className)}
    >
      <Card className="h-full transition-shadow duration-200 group-hover/product-card:shadow-lg">
        {/* Product Image */}
        <div className="relative aspect-square overflow-hidden rounded-t-xl">
          {firstImage ? (
            <Image
              src={firstImage.url}
              alt={firstImage.altText ?? product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-300 group-hover/product-card:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted">
              <Package
                className="size-12 text-muted-foreground/50"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Discount Badge (overlayed on image) */}
          {hasComparePrice && (
            <Badge
              variant="destructive"
              className="absolute left-2 top-2"
            >
              -{discountPercent}%
            </Badge>
          )}
        </div>

        {/* Product Info */}
        <CardHeader className="pb-0">
          {product.category && (
            <Badge variant="secondary" className="w-fit text-[10px]">
              {product.category.name}
            </Badge>
          )}
          <CardTitle className="line-clamp-2">{product.name}</CardTitle>
        </CardHeader>

        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold">
              &#8377;{formatPrice(product.price)}
            </span>

            {hasComparePrice && (
              <span className="text-sm text-muted-foreground line-through">
                &#8377;{formatPrice(product.compareAtPrice!)}
              </span>
            )}
          </div>
        </CardContent>

        {/* Placeholder footer for future "Add to Cart" button (TASK-032) */}
        <CardFooter />
      </Card>
    </Link>
  );
}
