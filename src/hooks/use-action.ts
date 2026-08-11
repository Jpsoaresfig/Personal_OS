"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/types/action";

export function useAction<TArgs extends unknown[]>(
  action: (...args: TArgs) => Promise<ActionResult>,
  options?: {
    onSuccess?: (...args: TArgs) => void;
    successMessage?: string;
  }
) {
  const [pending, startTransition] = useTransition();

  const run = (...args: TArgs) => {
    startTransition(async () => {
      const result = await action(...args);
      if (result.ok) {
        if (options?.successMessage) toast.success(options.successMessage);
        options?.onSuccess?.(...args);
      } else {
        toast.error(result.error ?? "Algo deu errado.");
      }
    });
  };

  return { run, pending };
}
