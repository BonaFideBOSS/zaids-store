"use client";

import { useCallback, useEffect, useState } from "react";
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
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const brandSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Brand name is required.")
    .max(120, "Brand name must be 120 characters or fewer."),
  description: z.string().trim().max(500, "Description must be 500 characters or fewer.").optional(),
  logoUrl: z
    .string()
    .trim()
    .url("Must be a valid URL.")
    .or(z.literal(""))
    .optional(),
  isActive: z.boolean(),
});

type BrandFormValues = z.infer<typeof brandSchema>;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface BrandFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brand?: Brand | null;
  onSaved: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function BrandForm({ open, onOpenChange, brand, onSaved }: BrandFormProps) {
  const isEditing = Boolean(brand);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when dialog opens/closes or brand changes
  useEffect(() => {
    if (open) {
      setName(brand?.name ?? "");
      setDescription(brand?.description ?? "");
      setLogoUrl(brand?.logoUrl ?? "");
      setIsActive(brand?.isActive ?? true);
      setErrors({});
    }
  }, [open, brand]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      // Validate
      const result = brandSchema.safeParse({
        name,
        description: description || undefined,
        logoUrl: logoUrl || undefined,
        isActive,
      });

      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0];
          if (typeof key === "string") {
            fieldErrors[key] = issue.message;
          }
        }
        setErrors(fieldErrors);
        return;
      }

      setErrors({});
      setSubmitting(true);

      try {
        const payload = {
          name: result.data.name,
          description: result.data.description ?? null,
          logoUrl: result.data.logoUrl || null,
          isActive: result.data.isActive,
        };

        const url = isEditing ? `/api/brands/${brand!.id}` : "/api/brands";
        const method = isEditing ? "PUT" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const json = (await res.json()) as { data?: Brand; error?: string };

        if (!res.ok) {
          toast.error(json.error ?? "Something went wrong.");
          return;
        }

        toast.success(isEditing ? "Brand updated." : "Brand created.");
        onOpenChange(false);
        onSaved();
      } catch {
        toast.error("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
    [name, description, logoUrl, isActive, isEditing, brand, onOpenChange, onSaved],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Brand" : "New Brand"}</DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update the brand details below."
                : "Fill in the details to create a new brand."}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex flex-col gap-4">
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="brand-name"
                placeholder="e.g. Samsung"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-description">Description</Label>
              <Textarea
                id="brand-description"
                placeholder="Optional short description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description}</p>
              )}
            </div>

            {/* Logo URL */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-logo-url">Logo URL</Label>
              <Input
                id="brand-logo-url"
                placeholder="https://i.gyazo.com/..."
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                aria-invalid={Boolean(errors.logoUrl)}
              />
              {errors.logoUrl && (
                <p className="text-xs text-destructive">{errors.logoUrl}</p>
              )}
            </div>

            {/* Active toggle */}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="brand-active">Active</Label>
              <Switch
                id="brand-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Spinner className="mr-1.5" />}
              {isEditing ? "Save Changes" : "Create Brand"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
