import { ChevronRight } from "lucide-react";
import type { ProductoCatalogo } from "@/lib/tipos";
import { IconoCategoria } from "./piezas";
import { TarjetaProducto } from "./tarjeta-producto";

type Acciones = {
  enCarrito: (id: string) => number;
  onAgregar: (p: ProductoCatalogo) => void;
  onCambiar: (p: ProductoCatalogo, cantidad: number) => void;
  onVer: (p: ProductoCatalogo) => void;
};

/** Acceso rápido a categorías (tarjetas con ícono y cantidad de productos). */
export function CategoriasRapidas({
  categorias,
  onElegir,
}: {
  categorias: { nombre: string; cantidad: number }[];
  onElegir: (c: string) => void;
}) {
  if (categorias.length < 2) return null;
  return (
    <section aria-labelledby="titulo-categorias">
      <h2 id="titulo-categorias" className="mb-4 font-display text-2xl font-extrabold tracking-tight">
        Comprá por categoría
      </h2>
      <ul className="sin-barra -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 lg:grid-cols-6">
        {categorias.map((c) => (
          <li key={c.nombre} className="w-36 shrink-0 md:w-auto">
            <button
              type="button"
              onClick={() => onElegir(c.nombre)}
              className="group flex h-full w-full flex-col items-start gap-3 rounded-3xl border border-bruma bg-papel p-4 text-left transition-all hover:-translate-y-0.5 hover:border-etiqueta/50 hover:shadow-md"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-durazno text-etiqueta-oscura transition-colors group-hover:bg-etiqueta group-hover:text-tinta-profunda">
                <IconoCategoria categoria={c.nombre} className="size-6" />
              </span>
              <span>
                <span className="block font-display font-bold leading-tight">{c.nombre}</span>
                <span className="text-sm text-humo">
                  {c.cantidad} {c.cantidad === 1 ? "producto" : "productos"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Fila deslizable de productos (Más vendidos, Destacados). */
export function FilaProductos({
  id,
  titulo,
  descripcion,
  icono,
  productos,
  verTodos,
  ...acciones
}: Acciones & {
  id: string;
  titulo: string;
  descripcion: string;
  icono: React.ReactNode;
  productos: ProductoCatalogo[];
  verTodos?: () => void;
}) {
  if (productos.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 id={id} className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
            {icono}
            {titulo}
          </h2>
          <p className="mt-0.5 text-sm text-humo">{descripcion}</p>
        </div>
        {verTodos ? (
          <button
            type="button"
            onClick={verTodos}
            className="hidden shrink-0 items-center gap-1 text-sm font-bold text-tinta hover:underline sm:inline-flex"
          >
            Ver catálogo completo
            <ChevronRight className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      <ul className="sin-barra -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:gap-4 md:px-0">
        {productos.map((p, i) => (
          <li key={p.id} className="w-[46vw] max-w-[260px] shrink-0 snap-start sm:w-56 lg:w-[calc((100%-3rem)/4)] lg:max-w-none">
            <TarjetaProducto
              producto={p}
              enCarrito={acciones.enCarrito(p.id)}
              onAgregar={acciones.onAgregar}
              onCambiar={acciones.onCambiar}
              onVer={acciones.onVer}
              prioridad={i < 2}
              compacta
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
