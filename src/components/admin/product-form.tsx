"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { generateSlug } from "@/lib/utils/slug"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { ImageUpload } from "@/components/admin/image-upload"
import { MarkdownEditor } from "@/components/admin/markdown-editor"
import {
  type Brand,
  type Category,
  type ProductFormData,
  type ProductFormProps,
  type ProductInitialData,
  buildDefaultFormData,
  productFormSchema,
} from "@/components/admin/product-form-types"

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function ProductForm({ initialData }: ProductFormProps) {
  const router = useRouter()
  const isEditMode = Boolean(initialData)

  // -----------------------------------------------------------------------
  // Form state
  // -----------------------------------------------------------------------
  const [form, setForm] = useState<ProductFormData>(() =>
    buildDefaultFormData(initialData),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false)

  // -----------------------------------------------------------------------
  // Dropdown data
  // -----------------------------------------------------------------------
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoadingDropdowns, setIsLoadingDropdowns] = useState(true)

  useEffect(() => {
    async function fetchDropdownData() {
      try {
        const [categoriesRes, brandsRes] = await Promise.all([
          fetch("/api/categories?limit=100&all=true"),
          fetch("/api/brands?limit=100"),
        ])

        if (categoriesRes.ok) {
          const data = (await categoriesRes.json()) as {
            categories: Category[]
          }
          setCategories(data.categories)
        }

        if (brandsRes.ok) {
          const data = (await brandsRes.json()) as { data: Brand[] }
          setBrands(data.data)
        }
      } catch (err) {
        console.error("Failed to load dropdown data:", err)
        toast.error("Failed to load categories or brands.")
      } finally {
        setIsLoadingDropdowns(false)
      }
    }

    fetchDropdownData()
  }, [])

  // -----------------------------------------------------------------------
  // Slug auto-generation
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!slugManuallyEdited && form.name) {
      setForm((prev) => ({ ...prev, slug: generateSlug(prev.name) }))
    }
  }, [form.name, slugManuallyEdited])

  // -----------------------------------------------------------------------
  // Field helpers
  // -----------------------------------------------------------------------
  const setField = useCallback(
    <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
      // Clear the field error on change
      setErrors((prev) => {
        if (!prev[key]) return prev
        const next = { ...prev }
        delete next[key]
        return next
      })
    },
    [],
  )

  const handleInputChange = useCallback(
    (key: keyof ProductFormData) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        setField(key, e.target.value as ProductFormData[typeof key])
      },
    [setField],
  )

  // -----------------------------------------------------------------------
  // Validation
  // -----------------------------------------------------------------------
  const validate = useCallback((): boolean => {
    const raw = {
      name: form.name,
      description: form.description,
      price: form.price,
      compareAtPrice: form.compareAtPrice || undefined,
      sku: form.sku,
      stock: form.stock,
      categoryId: form.categoryId,
      brandId: form.brandId || undefined,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      images: form.images,
    }

    const result = productFormSchema.safeParse(raw)

    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0]
        if (key && !fieldErrors[String(key)]) {
          fieldErrors[String(key)] = issue.message
        }
      }
      setErrors(fieldErrors)
      return false
    }

    setErrors({})
    return true
  }, [form])

  // -----------------------------------------------------------------------
  // Submit
  // -----------------------------------------------------------------------
  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      if (!validate()) return

      setIsSubmitting(true)

      try {
        const body = {
          name: form.name,
          description: form.description,
          price: Number(form.price),
          compareAtPrice: form.compareAtPrice
            ? Number(form.compareAtPrice)
            : null,
          sku: form.sku,
          stock: Number(form.stock),
          categoryId: form.categoryId,
          brandId: form.brandId || null,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
          images: form.images,
        }

        const url = isEditMode
          ? `/api/products/${initialData!.id}`
          : "/api/products"
        const method = isEditMode ? "PATCH" : "POST"

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })

        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            error?: string
            details?: { fieldErrors?: Record<string, string[]> }
          } | null

          // Surface field-level errors from the API (e.g. duplicate SKU)
          if (data?.details?.fieldErrors) {
            const fieldErrors: Record<string, string> = {}
            for (const [key, messages] of Object.entries(
              data.details.fieldErrors,
            )) {
              if (messages.length > 0) {
                fieldErrors[key] = messages[0]
              }
            }
            if (Object.keys(fieldErrors).length > 0) {
              setErrors(fieldErrors)
            }
          }

          throw new Error(
            data?.error ??
              `Failed to ${isEditMode ? "update" : "create"} product.`,
          )
        }

        toast.success(
          isEditMode
            ? "Product updated successfully."
            : "Product created successfully.",
        )
        router.push("/admin/products")
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Something went wrong."
        toast.error(message)
      } finally {
        setIsSubmitting(false)
      }
    },
    [form, isEditMode, initialData, validate, router],
  )

  // -----------------------------------------------------------------------
  // Category / Brand dropdown items for render
  // -----------------------------------------------------------------------
  const categoryItems = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories],
  )

  const brandItems = useMemo(
    () => brands.map((b) => ({ value: b.id, label: b.name })),
    [brands],
  )

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
      {/* Basic information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="product-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="product-name"
              placeholder="e.g. Premium Wireless Headphones"
              value={form.name}
              onChange={handleInputChange("name")}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && (
              <p role="alert" className="text-sm text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          {/* Slug */}
          <div className="space-y-2">
            <Label htmlFor="product-slug">Slug</Label>
            <Input
              id="product-slug"
              placeholder="auto-generated-from-name"
              value={form.slug}
              onChange={(e) => {
                setSlugManuallyEdited(true)
                setField("slug", e.target.value)
              }}
            />
            <p className="text-xs text-muted-foreground">
              Auto-generated from the name. Edit only if you need a custom URL.
            </p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <MarkdownEditor
              label="Description"
              required
              value={form.description}
              onChange={(val) => setField("description", val)}
              error={errors.description}
            />
          </div>
        </CardContent>
      </Card>

      {/* Pricing & Inventory */}
      <Card>
        <CardHeader>
          <CardTitle>Pricing & Inventory</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="product-price">
                Price <span className="text-destructive">*</span>
              </Label>
              <Input
                id="product-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.price}
                onChange={handleInputChange("price")}
                aria-invalid={Boolean(errors.price)}
              />
              {errors.price && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.price}
                </p>
              )}
            </div>

            {/* Compare-at price */}
            <div className="space-y-2">
              <Label htmlFor="product-compare-price">Compare-at Price</Label>
              <Input
                id="product-compare-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.compareAtPrice}
                onChange={handleInputChange("compareAtPrice")}
                aria-invalid={Boolean(errors.compareAtPrice)}
              />
              {errors.compareAtPrice && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.compareAtPrice}
                </p>
              )}
            </div>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            {/* SKU */}
            <div className="space-y-2">
              <Label htmlFor="product-sku">
                SKU <span className="text-destructive">*</span>
              </Label>
              <Input
                id="product-sku"
                placeholder="e.g. WH-1000XM5"
                value={form.sku}
                onChange={handleInputChange("sku")}
                aria-invalid={Boolean(errors.sku)}
              />
              {errors.sku && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.sku}
                </p>
              )}
            </div>

            {/* Stock */}
            <div className="space-y-2">
              <Label htmlFor="product-stock">Stock Quantity</Label>
              <Input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={form.stock}
                onChange={handleInputChange("stock")}
                aria-invalid={Boolean(errors.stock)}
              />
              {errors.stock && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.stock}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Organisation */}
      <Card>
        <CardHeader>
          <CardTitle>Organisation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Category */}
            <div className="space-y-2">
              <Label>
                Category <span className="text-destructive">*</span>
              </Label>
              {isLoadingDropdowns ? (
                <div className="flex h-8 items-center text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Loading categories...
                </div>
              ) : (
                <Select
                  value={form.categoryId}
                  onValueChange={(val) =>
                    setField("categoryId", val as string)
                  }
                >
                  <SelectTrigger
                    className="w-full"
                    aria-invalid={Boolean(errors.categoryId)}
                  >
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {errors.categoryId && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.categoryId}
                </p>
              )}
            </div>

            {/* Brand */}
            <div className="space-y-2">
              <Label>Brand</Label>
              {isLoadingDropdowns ? (
                <div className="flex h-8 items-center text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Loading brands...
                </div>
              ) : (
                <Select
                  value={form.brandId}
                  onValueChange={(val) => setField("brandId", val as string)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a brand (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {brandItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Visibility toggles */}
      <Card>
        <CardHeader>
          <CardTitle>Visibility</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="product-featured">Featured</Label>
              <p className="text-xs text-muted-foreground">
                Show this product in the featured section on the storefront.
              </p>
            </div>
            <Switch
              id="product-featured"
              checked={form.isFeatured}
              onCheckedChange={(checked) => setField("isFeatured", checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="product-active">Active</Label>
              <p className="text-xs text-muted-foreground">
                Inactive products are hidden from the storefront.
              </p>
            </div>
            <Switch
              id="product-active"
              checked={form.isActive}
              onCheckedChange={(checked) => setField("isActive", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Images */}
      <Card>
        <CardHeader>
          <CardTitle>Images</CardTitle>
        </CardHeader>
        <CardContent>
          <ImageUpload
            value={form.images}
            onChange={(urls) => setField("images", urls)}
            maxImages={10}
          />
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/products")}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEditMode ? "Update Product" : "Create Product"}
        </Button>
      </div>
    </form>
  )
}

export { ProductForm }
export type { ProductFormProps, ProductInitialData as ProductFormInitialData }
