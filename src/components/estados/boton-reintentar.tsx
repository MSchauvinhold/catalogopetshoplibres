"use client";

import { RefreshCw } from "lucide-react";

export function BotonReintentar() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-tinta px-6 font-bold text-papel hover:bg-tinta-suave"
    >
      <RefreshCw className="size-5" aria-hidden />
      Probar de nuevo
    </button>
  );
}
