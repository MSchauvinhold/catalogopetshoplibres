import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Diálogo accesible sobre <dialog> (mismo patrón que el inventario): foco atrapado, Esc y clic
 * afuera cierran. "centro": en el celular sube como hoja desde abajo y en escritorio se centra.
 * "lateral": panel que entra desde la derecha (carrito).
 */
export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  subtitulo,
  variante = "centro",
  ancho = "md",
  pie,
  vista,
  children,
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: React.ReactNode;
  variante?: "centro" | "lateral";
  ancho?: "md" | "lg" | "xl";
  /** Zona fija abajo (botones principales), siempre visible aunque el contenido sea largo. */
  pie?: React.ReactNode;
  /** Al cambiar, el contenido vuelve arriba (pasos de un mismo diálogo). */
  vista?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      aria-label={titulo}
      className={clsx(
        "max-w-none overflow-hidden bg-papel p-0 text-tinta shadow-2xl",
        variante === "lateral"
          ? "m-0 ml-auto h-dvh max-h-dvh w-full rounded-none sm:w-[440px] sm:rounded-l-3xl open:animate-lateral"
          : clsx(
              "m-0 mt-auto max-h-[94dvh] w-full rounded-t-3xl md:m-auto md:rounded-3xl open:animate-subir",
              ancho === "xl" ? "md:max-w-3xl" : ancho === "lg" ? "md:max-w-2xl" : "md:max-w-lg",
            ),
      )}
    >
      {abierto ? (
        <div className={clsx("flex flex-col", variante === "lateral" ? "h-dvh" : "max-h-[94dvh]")}>
          <header className="flex items-start justify-between gap-4 border-b border-bruma px-5 py-4 md:px-6">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-extrabold tracking-tight md:text-2xl">{titulo}</h2>
              {subtitulo ? <div className="mt-0.5 text-sm text-humo">{subtitulo}</div> : null}
            </div>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className="-mr-2 grid size-11 shrink-0 place-items-center rounded-control text-humo transition-colors hover:bg-durazno hover:text-tinta"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div key={vista} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-6">{children}</div>
          {pie ? (
            <footer className="border-t border-bruma bg-papel px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 md:px-6">
              {pie}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
