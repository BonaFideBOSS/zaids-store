"use client"

import Image from "next/image"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface ImagePreviewProps {
  urls: string[]
  onRemove: (index: number) => void
  className?: string
}

/**
 * Thumbnail grid displaying uploaded images with a remove button on each.
 * Uses `next/image` for optimised loading from Gyazo.  A checkerboard
 * background makes transparent (background-removed) images easy to
 * distinguish.
 */
function ImagePreview({ urls, onRemove, className }: ImagePreviewProps) {
  if (urls.length === 0) return null

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4",
        className,
      )}
    >
      {urls.map((url, index) => (
        <div
          key={`${url}-${index}`}
          className="group/thumb relative aspect-square overflow-hidden rounded-lg border border-border bg-[length:20px_20px] bg-[image:linear-gradient(45deg,var(--color-muted)_25%,transparent_25%,transparent_75%,var(--color-muted)_75%),linear-gradient(45deg,var(--color-muted)_25%,transparent_25%,transparent_75%,var(--color-muted)_75%)] bg-[position:0_0,10px_10px]"
        >
          <Image
            src={url}
            alt={`Uploaded image ${index + 1}`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
            className="object-contain"
          />

          <Button
            variant="destructive"
            size="icon-xs"
            className="absolute right-1 top-1 opacity-0 transition-opacity group-hover/thumb:opacity-100"
            onClick={() => onRemove(index)}
            aria-label={`Remove image ${index + 1}`}
          >
            <X className="size-3" />
          </Button>
        </div>
      ))}
    </div>
  )
}

export { ImagePreview }
export type { ImagePreviewProps }
