import clsx from "clsx";
import { Search, ShoppingBag, X } from "lucide-react";
import Image from "next/image";
import { IconoCategoria } from "./piezas";

export function Encabezado({
  nombre,
  busqueda,
  onBuscar,
  unidades,
  latido,
  onAbrirCarrito,
  categorias,
  categoria,
  onCategoria,
}: {
  nombre: string;
  busqueda: string;
  onBuscar: (texto: string) => void;
  unidades: number;
  /** Cambia cada vez que se agrega algo: reinicia la animación del contador. */
  latido: number;
  onAbrirCarrito: () => void;
  categorias: string[];
  categoria: string | null;
  onCategoria: (c: string | null) => void;
}) {
  const buscador = (id: string, className?: string) => (
    <div className={clsx("relative", className)}>
      <label htmlFor={id} className="sr-only">
        Buscar productos
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-humo" aria-hidden />
      <input
        id={id}
        type="search"
        value={busqueda}
        onChange={(e) => onBuscar(e.target.value)}
        placeholder="Buscar productos…"
        autoComplete="off"
        enterKeyHint="search"
        className="h-12 w-full rounded-full border border-bruma bg-harina pl-12 pr-11 text-base text-tinta placeholder:text-humo/70 transition-colors hover:border-humo focus-visible:border-tinta focus-visible:bg-papel [&::-webkit-search-cancel-button]:hidden"
      />
      {busqueda ? (
        <button
          type="button"
          onClick={() => onBuscar("")}
          aria-label="Borrar búsqueda"
          className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-humo hover:bg-durazno hover:text-tinta"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-bruma/80 bg-papel/95 backdrop-blur supports-[backdrop-filter]:bg-papel/85">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-6 md:px-6">
        <a href="#inicio" className="flex shrink-0 items-center gap-2.5" aria-label={`${nombre}, ir al inicio`}>
          <Image src="/marca.png" alt="" width={200} height={240} priority className="h-11 w-auto md:h-12" />
          <span className="font-display text-lg font-extrabold leading-none tracking-tight text-tinta md:text-xl">
            {nombre.replace(/\s*pet\s*shop\s*$/i, "") || nombre}
            <span className="block pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-etiqueta-oscura">
              Pet Shop
            </span>
          </span>
        </a>

        {buscador("buscar-escritorio", "hidden flex-1 md:block md:max-w-xl")}

        <button
          type="button"
          onClick={onAbrirCarrito}
          className="relative ml-auto inline-flex h-12 items-center gap-2 rounded-full bg-tinta px-4 font-bold text-papel transition-colors hover:bg-tinta-suave md:px-5"
          aria-label={`Abrir carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`}
        >
          <ShoppingBag className="size-5" aria-hidden />
          <span className="hidden sm:inline">Carrito</span>
          <span
            key={latido}
            className={clsx(
              "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-extrabold tabular-nums",
              unidades > 0 ? "bg-etiqueta text-tinta-profunda" : "bg-papel/20 text-papel",
              latido > 0 && "animate-latido",
            )}
          >
            {unidades > 99 ? "99+" : unidades}
          </span>
        </button>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden">{buscador("buscar-movil")}</div>

      {categorias.length > 0 ? (
        <nav aria-label="Categorías" className="mx-auto max-w-7xl">
          <ul className="sin-barra flex gap-2 overflow-x-auto px-4 pb-3 md:px-6">
            {[null, ...categorias].map((c) => {
              const activa = categoria === c;
              return (
                <li key={c ?? "todas"} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onCategoria(c)}
                    aria-pressed={activa}
                    className={clsx(
                      "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
                      activa
                        ? "border-tinta bg-tinta text-papel"
                        : "border-bruma bg-papel text-tinta hover:border-tinta/40 hover:bg-durazno-suave",
                    )}
                  >
                    <IconoCategoria categoria={c ?? "todos"} className={clsx("size-4", activa ? "text-etiqueta-fuerte" : "text-etiqueta")} />
                    {c ?? "Todos"}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
