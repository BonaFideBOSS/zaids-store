"use client";

import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CategoryData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
}

interface CategoryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: CategoryData | null;
  onSuccess: () => void;
}

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const categoryFormSchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
  description: z.string().optional(),
  imageUrl: z
    .string()
    .url("Must be a valid URL")
    .optional()
    .or(z.literal("")),
  displayOrder: z.number().int("Must be a whole number"),
  isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CategoryForm({
  open,
  onOpenChange,
  category,
  onSuccess,
}: CategoryFormProps) {
  const isEditing = category !== null;

  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(
    category?.description ?? ""
  );
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");
  const [displayOrder, setDisplayOrder] = useState(
    category?.displayOrder ?? 0
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CategoryFormValues, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setName("");
    setDescription("");
    setImageUrl("");
    setDisplayOrder(0);
    setIsActive(true);
    setErrors({});
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    const values: CategoryFormValues = {
      name,
      description: description || undefined,
      imageUrl: imageUrl || undefined,
      displayOrder,
      isActive,
    };

    const result = categoryFormSchema.safeParse(values);

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const mapped: Partial<Record<keyof CategoryFormValues, string>> = {};
      for (const key of Object.keys(fieldErrors) as (keyof typeof fieldErrors)[]) {
        const messages = fieldErrors[key];
        if (messages && messages.length > 0) {
          mapped[key] = messages[0];
        }
      }
      setErrors(mapped);
      return;
    }

    setSubmitting(true);

    try {
      const url = isEditing
        ? `/api/categories/${category.id}`
        : "/api/categories";

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Something went wrong");
      }

      toast.success(
        isEditing ? "Category updated" : "Category created"
      );
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Category" : "New Category"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the category details below."
              : "Fill in the details to create a new category."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          {/* Name */}
          <div className="grid gap-1.5">
            <Label htmlFor="category-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Electronics"
              aria-invalid={errors.name ? true : undefined}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div className="grid gap-1.5">
            <Label htmlFor="category-description">Description</Label>
            <Textarea
              id="category-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              rows={3}
            />
          </div>

          {/* Image URL */}
          <div className="grid gap-1.5">
            <Label htmlFor="category-image-url">Image URL</Label>
            <Input
              id="category-image-url"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
              aria-invalid={errors.imageUrl ? true : undefined}
            />
            {errors.imageUrl && (
              <p className="text-xs text-destructive">{errors.imageUrl}</p>
            )}
          </div>

          {/* Display Order */}
          <div className="grid gap-1.5">
            <Label htmlFor="category-display-order">Display Order</Label>
            <Input
              id="category-display-order"
              type="number"
              value={displayOrder}
              onChange={(e) =>
                setDisplayOrder(parseInt(e.target.value, 10) || 0)
              }
              aria-invalid={errors.displayOrder ? true : undefined}
            />
            {errors.displayOrder && (
              <p className="text-xs text-destructive">
                {errors.displayOrder}
              </p>
            )}
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="category-active">Active</Label>
            <Switch
              id="category-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Spinner className="mr-1.5" />}
              {isEditing ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
