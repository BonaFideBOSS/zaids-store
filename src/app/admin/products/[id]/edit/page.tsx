"use client"

import { useEffect, useState } from "react"
import { notFound } from "next/navigation"
import { use } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ProductForm } from "@/components/admin/product-form"
import type { ProductInitialData } from "@/components/admin/product-form-types"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProductApiResponse {
  id: string
  name: string
  slug: string
  description: string
  price: string | number
  compareAtPrice?: string | number | null
  sku: string
  stock: number
  categoryId: string
  brandId?: string | null
  isFeatured: boolean
  isActive: boolean
  images?: Array<{ url: string }>
  category?: { name: string; slug: string }
  brand?: { name: string; slug: string } | null
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function EditProductSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-32 w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Pricing & Inventory */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-44" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Organisation */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Visibility */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-10 rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-6 w-10 rounded-full" />
          </div>
        </CardContent>
      </Card>

      {/* Images */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-20" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helper: map API response to ProductInitialData
// ---------------------------------------------------------------------------

function mapToInitialData(product: ProductApiResponse): ProductInitialData {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    sku: product.sku,
    stock: product.stock,
    categoryId: product.categoryId,
    brandId: product.brandId,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    images: product.images,
  }
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)

  const [product, setProduct] = useState<ProductInitialData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    async function fetchProduct() {
      try {
        const response = await fetch(`/api/products/${id}`)

        if (response.status === 404) {
          setIsNotFound(true)
          return
        }

        if (!response.ok) {
          throw new Error("Failed to fetch product")
        }

        const data: ProductApiResponse = await response.json()
        setProduct(mapToInitialData(data))
      } catch (error) {
        console.error("Failed to load product:", error)
        setIsNotFound(true)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProduct()
  }, [id])

  if (isNotFound) {
    notFound()
  }

  if (isLoading || !product) {
    return (
      <div className="space-y-6 py-4">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-72" />
        </div>
        <EditProductSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit Product
        </h1>
        <p className="text-sm text-muted-foreground">
          Update details for{" "}
          <span className="font-medium text-foreground">{product.name}</span>.
        </p>
      </div>

      <ProductForm initialData={product} />
    </div>
  )
}
