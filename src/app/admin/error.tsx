"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Admin Error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="rounded-full bg-destructive/10 p-4">
        <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
      </div>

      <h2 className="mt-6 text-2xl font-bold tracking-tight">
        Something went wrong
      </h2>
      <p className="mt-2 max-w-md text-muted-foreground">{error.message}</p>

      {error.digest && (
        <p className="mt-1 font-mono text-xs text-muted-foreground/70">
          Digest: {error.digest}
        </p>
      )}

      <Button onClick={reset} className="mt-8" size="lg">
        Try Again
      </Button>
    </div>
  );
}
