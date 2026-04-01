"use client"

import { ProductForm } from "@/components/admin/product-form"

export default function NewProductPage() {
  return (
    <div className="space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create Product
        </h1>
        <p className="text-sm text-muted-foreground">
          Add a new product to your store catalogue.
        </p>
      </div>

      <ProductForm />
    </div>
  )
}
