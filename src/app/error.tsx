"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-heading text-xl font-semibold tracking-tight">
        Algo deu errado
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        {error.message || "Ocorreu um erro inesperado ao renderizar esta página."}
        {error.digest ? ` (digest: ${error.digest})` : ""}
      </p>
      <pre className="max-w-full overflow-auto rounded-lg border bg-muted p-4 text-left font-mono text-xs">
        {error.stack}
      </pre>
      <Button onClick={reset}>Tentar novamente</Button>
    </div>
  );
}
