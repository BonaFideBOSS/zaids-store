"use client"

import {
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react"
import { ImagePlus, Trash2, Upload } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { ImagePreview } from "@/components/admin/image-preview"

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const ALLOWED_EXTENSIONS = "JPEG, PNG, WebP"
const MAX_SIZE_LABEL = "10 MB"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type UploadStatus = "idle" | "uploading" | "success" | "error"

interface QueuedFile {
  /** Unique identifier for React keys and state lookups. */
  id: string
  file: File
  /** Object URL for the local preview. */
  previewUrl: string
  /** Upload status. */
  status: UploadStatus
  /** Error message when status is "error". */
  error?: string
  /** Remote URL returned by the API on success. */
  remoteUrl?: string
  /** Whether background removal is requested for this file. */
  removeBg: boolean
}

interface ImageUploadProps {
  /** Current array of uploaded Gyazo URLs (controlled). */
  value: string[]
  /** Callback whenever the URL array changes. */
  onChange: (urls: string[]) => void
  /** Maximum number of images allowed. Defaults to 10. */
  maxImages?: number
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return `"${file.name}" is not an accepted format. Use ${ALLOWED_EXTENSIONS}.`
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" exceeds the ${MAX_SIZE_LABEL} limit.`
  }
  return null
}

let fileCounter = 0
function nextFileId(): string {
  fileCounter += 1
  return `file-${fileCounter}-${Date.now()}`
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function ImageUpload({
  value,
  onChange,
  maxImages = 10,
}: ImageUploadProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [queue, setQueue] = useState<QueuedFile[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // -----------------------------------------------------------------------
  // Upload a single file to /api/upload
  // -----------------------------------------------------------------------
  const uploadFile = useCallback(
    async (queued: QueuedFile) => {
      const endpoint = queued.removeBg
        ? "/api/upload?removeBg=true"
        : "/api/upload"

      const formData = new FormData()
      formData.append("file", queued.file)

      // Mark uploading
      setQueue((prev) =>
        prev.map((f) =>
          f.id === queued.id ? { ...f, status: "uploading" as const, error: undefined } : f,
        ),
      )

      try {
        const res = await fetch(endpoint, { method: "POST", body: formData })

        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: string
          } | null
          throw new Error(body?.error ?? `Upload failed (${res.status})`)
        }

        const data = (await res.json()) as { url: string }

        // Mark success and store the remote URL
        setQueue((prev) =>
          prev.map((f) =>
            f.id === queued.id
              ? { ...f, status: "success" as const, remoteUrl: data.url }
              : f,
          ),
        )

        return data.url
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Upload failed"

        setQueue((prev) =>
          prev.map((f) =>
            f.id === queued.id
              ? { ...f, status: "error" as const, error: message }
              : f,
          ),
        )

        return null
      }
    },
    [],
  )

  // -----------------------------------------------------------------------
  // Reconcile queue successes back into the parent `value` array.
  // Called after every batch upload completes and after removals.
  // -----------------------------------------------------------------------
  const syncValue = useCallback(
    (newUrls: (string | null)[]) => {
      const successful = newUrls.filter((u): u is string => u !== null)
      if (successful.length > 0) {
        onChange([...value, ...successful])
      }
    },
    [onChange, value],
  )

  // -----------------------------------------------------------------------
  // Process selected / dropped files
  // -----------------------------------------------------------------------
  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files)

      // Clear previous inline validation errors
      setValidationErrors([])

      // Capacity check
      const remaining = maxImages - value.length
      if (remaining <= 0) {
        setValidationErrors([
          `Maximum of ${maxImages} images reached.`,
        ])
        return
      }

      const errors: string[] = []
      const accepted: QueuedFile[] = []

      for (const file of fileArray) {
        if (accepted.length >= remaining) {
          errors.push(
            `Only ${remaining} more image(s) allowed. "${file.name}" was skipped.`,
          )
          continue
        }

        const validationError = validateFile(file)
        if (validationError) {
          errors.push(validationError)
          continue
        }

        accepted.push({
          id: nextFileId(),
          file,
          previewUrl: URL.createObjectURL(file),
          status: "idle",
          removeBg: false,
        })
      }

      if (errors.length > 0) {
        setValidationErrors(errors)
      }

      if (accepted.length === 0) return

      // Add to queue
      setQueue((prev) => [...prev, ...accepted])

      // Upload all accepted files in parallel
      const results = await Promise.all(
        accepted.map((queued) => uploadFile(queued)),
      )

      syncValue(results)
    },
    [maxImages, value, uploadFile, syncValue],
  )

  // -----------------------------------------------------------------------
  // Re-upload a file with the removeBg flag toggled
  // -----------------------------------------------------------------------
  const handleToggleRemoveBg = useCallback(
    async (id: string, checked: boolean) => {
      // Find the queued file
      const queued = queue.find((f) => f.id === id)
      if (!queued) return

      // Optimistically update the removeBg flag
      const updated: QueuedFile = { ...queued, removeBg: checked }
      setQueue((prev) => prev.map((f) => (f.id === id ? updated : f)))

      // If the file was previously uploaded successfully, we need to
      // remove the old URL from value and re-upload.
      const oldUrl = queued.remoteUrl
      const newUrl = await uploadFile(updated)

      if (newUrl && oldUrl) {
        // Swap old URL for the new one
        onChange(value.map((u) => (u === oldUrl ? newUrl : u)))
      } else if (newUrl && !oldUrl) {
        // First successful upload (previous attempt may have errored)
        onChange([...value, newUrl])
      }
    },
    [queue, uploadFile, onChange, value],
  )

  // -----------------------------------------------------------------------
  // Remove a file from the queue (before or after upload)
  // -----------------------------------------------------------------------
  const handleRemoveFromQueue = useCallback(
    (id: string) => {
      const removed = queue.find((f) => f.id === id)
      if (!removed) return

      // Revoke object URL to free memory
      URL.revokeObjectURL(removed.previewUrl)

      setQueue((prev) => prev.filter((f) => f.id !== id))

      if (removed.remoteUrl) {
        onChange(value.filter((u) => u !== removed.remoteUrl))
      }
    },
    [queue, onChange, value],
  )

  // -----------------------------------------------------------------------
  // Remove an already-committed image (from the ImagePreview grid)
  // -----------------------------------------------------------------------
  const handleRemoveCommitted = useCallback(
    (index: number) => {
      const url = value[index]
      // Also remove the matching queue entry so the row disappears
      setQueue((prev) => {
        const match = prev.find((f) => f.remoteUrl === url)
        if (match) URL.revokeObjectURL(match.previewUrl)
        return prev.filter((f) => f.remoteUrl !== url)
      })
      onChange(value.filter((_, i) => i !== index))
    },
    [onChange, value],
  )

  // -----------------------------------------------------------------------
  // Drag-and-drop handlers
  // -----------------------------------------------------------------------
  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const onDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setIsDragOver(false)
      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files)
      }
    },
    [processFiles],
  )

  // -----------------------------------------------------------------------
  // File input handler
  // -----------------------------------------------------------------------
  const onFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        processFiles(e.target.files)
      }
      // Reset so the same file can be re-selected
      e.target.value = ""
    },
    [processFiles],
  )

  // -----------------------------------------------------------------------
  // Computed
  // -----------------------------------------------------------------------
  const hasQueue = queue.length > 0
  const isUploading = queue.some((f) => f.status === "uploading")

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  return (
    <div className="flex w-full flex-col gap-4">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop images here or click to browse"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
          isDragOver
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
        )}
      >
        <div className="rounded-full bg-muted p-3">
          <ImagePlus className="size-6 text-muted-foreground" />
        </div>
        <div>
          <p className="text-sm font-medium">
            Drag &amp; drop images here, or click to browse
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {ALLOWED_EXTENSIONS} up to {MAX_SIZE_LABEL} each.{" "}
            {maxImages - value.length > 0
              ? `${maxImages - value.length} remaining.`
              : "Limit reached."}
          </p>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={onFileChange}
      />

      {/* Inline validation errors */}
      {validationErrors.length > 0 && (
        <ul
          role="alert"
          className="flex flex-col gap-1 text-sm text-destructive"
        >
          {validationErrors.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      )}

      {/* Upload queue — per-file rows */}
      {hasQueue && (
        <div className="flex flex-col gap-2">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-2"
            >
              {/* Local preview thumbnail */}
              <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL, no optimisation needed */}
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="size-full object-cover"
                />
              </div>

              {/* File name + status */}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-sm font-medium">
                  {item.file.name}
                </p>

                {item.status === "uploading" && (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Spinner className="size-3" />
                    Uploading{item.removeBg ? " (removing background)" : ""}...
                  </span>
                )}

                {item.status === "success" && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    <Upload className="mb-px mr-1 inline size-3" />
                    Uploaded
                  </span>
                )}

                {item.status === "error" && (
                  <span className="text-xs text-destructive">
                    {item.error ?? "Upload failed"}
                  </span>
                )}
              </div>

              {/* Remove BG toggle */}
              <div className="flex shrink-0 items-center gap-1.5">
                <Label
                  htmlFor={`removebg-${item.id}`}
                  className="text-xs text-muted-foreground"
                >
                  Remove BG
                </Label>
                <Switch
                  id={`removebg-${item.id}`}
                  size="sm"
                  checked={item.removeBg}
                  onCheckedChange={(checked) =>
                    handleToggleRemoveBg(item.id, checked)
                  }
                  disabled={item.status === "uploading"}
                />
              </div>

              {/* Delete from queue */}
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleRemoveFromQueue(item.id)}
                disabled={item.status === "uploading"}
                aria-label={`Remove ${item.file.name}`}
              >
                <Trash2 className="size-3.5 text-muted-foreground" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Committed images — preview grid */}
      <ImagePreview urls={value} onRemove={handleRemoveCommitted} />

      {/* Summary line */}
      {value.length > 0 && !isUploading && (
        <p className="text-xs text-muted-foreground">
          {value.length} of {maxImages} image{maxImages === 1 ? "" : "s"}{" "}
          uploaded.
        </p>
      )}
    </div>
  )
}

export { ImageUpload }
export type { ImageUploadProps }
