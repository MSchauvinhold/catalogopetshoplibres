"use client";

export default function ErrorGlobal({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-harina px-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Algo salió mal</h1>
        <p className="mt-2 text-humo">Probá de nuevo. Tu carrito sigue guardado.</p>
        <button type="button" onClick={reset} className="mt-6 inline-flex h-12 items-center rounded-full bg-tinta px-6 font-bold text-papel">
          Reintentar
        </button>
      </div>
    </main>
  );
}
