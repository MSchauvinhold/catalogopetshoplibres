import { PackageSearch, SlidersHorizontal } from "lucide-react";
import { ORDENES, type Orden } from "@/lib/filtros";
import type { ProductoCatalogo } from "@/lib/tipos";
import { TarjetaProducto } from "./tarjeta-producto";

export function CatalogoCompleto({
  productos,
  total,
  titulo,
  orden,
  onOrden,
  soloDisponibles,
  onSoloDisponibles,
  hayFiltros,
  onLimpiar,
  enCarrito,
  onAgregar,
  onCambiar,
  onVer,
}: {
  productos: ProductoCatalogo[];
  total: number;
  titulo: string;
  orden: Orden;
  onOrden: (o: Orden) => void;
  soloDisponibles: boolean;
  onSoloDisponibles: (v: boolean) => void;
  hayFiltros: boolean;
  onLimpiar: () => void;
  enCarrito: (id: string) => number;
  onAgregar: (p: ProductoCatalogo) => void;
  onCambiar: (p: ProductoCatalogo, cantidad: number) => void;
  onVer: (p: ProductoCatalogo) => void;
}) {
  return (
    <section id="catalogo" aria-labelledby="titulo-catalogo">
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="titulo-catalogo" className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">
            {titulo}
          </h2>
          <p className="mt-0.5 text-sm text-humo" aria-live="polite">
            {productos.length === total
              ? `${total} ${total === 1 ? "producto" : "productos"}`
              : `${productos.length} de ${total} productos`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-bruma bg-papel px-4 text-base font-semibold sm:text-sm">
            <input
              type="checkbox"
              checked={soloDisponibles}
              onChange={(e) => onSoloDisponibles(e.target.checked)}
              className="size-4 accent-tinta"
            />
            Solo con stock
          </label>
          <label className="relative inline-flex items-center">
            <span className="sr-only">Ordenar</span>
            <SlidersHorizontal className="pointer-events-none absolute left-4 size-4 text-humo" aria-hidden />
            <select
              value={orden}
              onChange={(e) => onOrden(e.target.value as Orden)}
              className="h-11 appearance-none rounded-full border border-bruma bg-papel pl-10 pr-9 text-base font-semibold text-tinta hover:border-humo"
            >
              {Object.entries(ORDENES).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 text-xs text-humo" aria-hidden>
              ▼
            </span>
          </label>
        </div>
      </div>

      {productos.length === 0 ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-bruma bg-papel px-6 py-16 text-center">
          <PackageSearch className="size-12 text-etiqueta" aria-hidden />
          <p className="mt-4 font-display text-lg font-bold">No encontramos productos</p>
          <p className="mt-1 max-w-sm text-sm text-humo">
            Probá con otra palabra o mirá todas las categorías. Si no está lo que buscás, escribinos y lo consultamos.
          </p>
          {hayFiltros ? (
            <button
              type="button"
              onClick={onLimpiar}
              className="mt-5 inline-flex h-11 items-center rounded-full bg-tinta px-5 text-sm font-bold text-papel hover:bg-tinta-suave"
            >
              Ver todos los productos
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {productos.map((p, i) => (
            <li key={p.id} className="animate-entrar" style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
              <TarjetaProducto
                producto={p}
                enCarrito={enCarrito(p.id)}
                onAgregar={onAgregar}
                onCambiar={onCambiar}
                onVer={onVer}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
