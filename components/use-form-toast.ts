"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Shows the result of a form server action as a toast once it arrives. */
export function useFormToast(state: { ok: boolean; message: string } | null) {
  useEffect(() => {
    if (state) (state.ok ? toast.success : toast.error)(state.message);
  }, [state]);
}
