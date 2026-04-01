"use client"

import { useId } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import type MDEditorType from "@uiw/react-md-editor"

import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

const MDEditor = dynamic<React.ComponentProps<typeof MDEditorType>>(
  () => import("@uiw/react-md-editor"),
  { ssr: false }
)

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  label?: string
  error?: string
  required?: boolean
}

function MarkdownEditor({
  value,
  onChange,
  label,
  error,
  required,
}: MarkdownEditorProps) {
  const id = useId()
  const { resolvedTheme } = useTheme()

  return (
    <div className="flex w-full flex-col gap-2">
      {label && (
        <Label htmlFor={id}>
          {label}
          {required && <span className="text-destructive"> *</span>}
        </Label>
      )}

      <div
        className={cn(
          "overflow-hidden rounded-md border border-input",
          "[&_.w-md-editor]:!bg-background [&_.w-md-editor]:!text-foreground [&_.w-md-editor]:!shadow-none [&_.w-md-editor]:!border-none",
          "[&_.w-md-editor-toolbar]:!bg-muted [&_.w-md-editor-toolbar]:!border-b [&_.w-md-editor-toolbar]:!border-input",
          "[&_.w-md-editor-toolbar_button]:!text-foreground",
          "[&_.w-md-editor-toolbar_li_>_button:hover]:!bg-accent",
          "[&_.w-md-editor-content]:!bg-background",
          "[&_.wmde-markdown]:!bg-background [&_.wmde-markdown]:!text-foreground",
          "[&_.w-md-editor-text-input]:!text-foreground [&_.w-md-editor-text-input]:!caret-foreground",
          "[&_.w-md-editor-preview]:!bg-background",
          error && "border-destructive"
        )}
        data-color-mode={resolvedTheme === "dark" ? "dark" : "light"}
      >
        <MDEditor
          id={id}
          value={value}
          onChange={(val) => onChange(val ?? "")}
          height={300}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export { MarkdownEditor }
export type { MarkdownEditorProps }
