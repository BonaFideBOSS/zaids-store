"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Minus, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AddToCartButton } from "@/components/store/add-to-cart-button";

interface ProductInfoProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    compareAtPrice?: number | string | null;
    description: string;
    stock: number;
    category: { name: string; slug: string } | null;
    brand: { name: string; slug: string } | null;
    image?: string;
  };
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
  const priceNum = typeof price === "string" ? parseFloat(price) : price;
  const compareNum =
    typeof compareAtPrice === "string"
      ? parseFloat(compareAtPrice)
      : compareAtPrice;

  if (compareNum <= priceNum || compareNum === 0) return 0;
  return Math.round(((compareNum - priceNum) / compareNum) * 100);
}

export function ProductInfo({ product }: ProductInfoProps) {
  const [quantity, setQuantity] = useState(1);

  const hasComparePrice =
    product.compareAtPrice != null &&
    calculateDiscountPercent(product.price, product.compareAtPrice) > 0;
  const discountPercent = hasComparePrice
    ? calculateDiscountPercent(product.price, product.compareAtPrice!)
    : 0;

  const inStock = product.stock > 0;
  const maxQuantity = Math.min(product.stock, 10);

  function decrementQuantity() {
    setQuantity((prev) => Math.max(1, prev - 1));
  }

  function incrementQuantity() {
    setQuantity((prev) => Math.min(maxQuantity, prev + 1));
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Category & Brand badges */}
      <div className="flex flex-wrap items-center gap-2">
        {product.category && (
          <Badge variant="secondary">{product.category.name}</Badge>
        )}
        {product.brand && (
          <Badge variant="outline">{product.brand.name}</Badge>
        )}
      </div>

      {/* Product name */}
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {product.name}
      </h1>

      {/* Price section */}
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold">
          &#8377;{formatPrice(product.price)}
        </span>

        {hasComparePrice && (
          <>
            <span className="text-lg text-muted-foreground line-through">
              &#8377;{formatPrice(product.compareAtPrice!)}
            </span>
            <Badge variant="destructive">-{discountPercent}% off</Badge>
          </>
        )}
      </div>

      {/* Stock status */}
      <div className="flex items-center gap-2">
        <span
          className={
            inStock
              ? "text-sm font-medium text-green-600 dark:text-green-500"
              : "text-sm font-medium text-red-600 dark:text-red-500"
          }
        >
          {inStock ? "In Stock" : "Out of Stock"}
        </span>
        {inStock && product.stock <= 5 && (
          <span className="text-sm text-muted-foreground">
            (Only {product.stock} left)
          </span>
        )}
      </div>

      <Separator />

      {/* Quantity selector + Add to cart */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Quantity */}
        <div className="flex items-center gap-1">
          <span className="mr-2 text-sm font-medium">Qty:</span>
          <Button
            variant="outline"
            size="icon"
            className="size-9"
            onClick={decrementQuantity}
            disabled={!inStock || quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="size-4" />
          </Button>
          <span className="flex size-9 items-center justify-center text-sm font-medium tabular-nums">
            {quantity}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-9"
            onClick={incrementQuantity}
            disabled={!inStock || quantity >= maxQuantity}
            aria-label="Increase quantity"
          >
            <Plus className="size-4" />
          </Button>
        </div>

        <AddToCartButton
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            stock: product.stock,
            image: product.image,
          }}
          quantity={quantity}
          className="flex-1 sm:max-w-xs"
        />
      </div>

      <Separator />

      {/* Description (Markdown) */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Description</h2>
        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <ReactMarkdown>{product.description}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
