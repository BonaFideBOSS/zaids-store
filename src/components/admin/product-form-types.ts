import { z } from "zod"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Category {
  id: string
  name: string
  slug: string
}

export interface Brand {
  id: string
  name: string
  slug: string
}

export interface ProductFormData {
  name: string
  slug: string
  description: string
  price: string
  compareAtPrice: string
  sku: string
  stock: string
  categoryId: string
  brandId: string
  isFeatured: boolean
  isActive: boolean
  images: string[]
}

/** Shape accepted by the `initialData` prop for edit mode. */
export interface ProductInitialData {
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
  images?: Array<{ url: string }> | string[]
}

export interface ProductFormProps {
  /** Pass existing product data to pre-fill the form for editing. */
  initialData?: ProductInitialData
}

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

export const productFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().min(1, "Description is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  compareAtPrice: z.coerce
    .number()
    .positive("Compare-at price must be greater than 0")
    .optional()
    .or(z.literal("")),
  sku: z.string().min(1, "SKU is required").max(100),
  stock: z.coerce
    .number()
    .int("Stock must be a whole number")
    .nonnegative("Stock cannot be negative"),
  categoryId: z.string().min(1, "Category is required"),
  brandId: z.string().optional(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  images: z.array(z.string().url()),
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normaliseImages(
  images?: Array<{ url: string }> | string[],
): string[] {
  if (!images || images.length === 0) return []
  if (typeof images[0] === "string") return images as string[]
  return (images as Array<{ url: string }>).map((img) => img.url)
}

export function buildDefaultFormData(
  data?: ProductInitialData,
): ProductFormData {
  if (!data) {
    return {
      name: "",
      slug: "",
      description: "",
      price: "",
      compareAtPrice: "",
      sku: "",
      stock: "0",
      categoryId: "",
      brandId: "",
      isFeatured: false,
      isActive: true,
      images: [],
    }
  }

  return {
    name: data.name,
    slug: data.slug,
    description: data.description,
    price: String(data.price),
    compareAtPrice:
      data.compareAtPrice != null ? String(data.compareAtPrice) : "",
    sku: data.sku,
    stock: String(data.stock),
    categoryId: data.categoryId,
    brandId: data.brandId ?? "",
    isFeatured: data.isFeatured,
    isActive: data.isActive,
    images: normaliseImages(data.images),
  }
}
