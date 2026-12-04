import clsx from "clsx";
import { Flame, Minus, Plus, ShoppingCart, Star } from "lucide-react";
import { maximoPermitido } from "@/lib/carrito";
import type { ProductoCatalogo } from "@/lib/tipos";
import { EstadoStockChip, FotoProducto, Precio } from "./piezas";

export function TarjetaProducto({
  producto,
  enCarrito,
  onAgregar,
  onCambiar,
  onVer,
  prioridad = false,
  compacta = false,
}: {
  producto: ProductoCatalogo;
  enCarrito: number;
  onAgregar: (p: ProductoCatalogo) => void;
  onCambiar: (p: ProductoCatalogo, cantidad: number) => void;
  onVer: (p: ProductoCatalogo) => void;
  prioridad?: boolean;
  compacta?: boolean;
}) {
  const max = maximoPermitido(producto);
  const sinStock = max === 0;
  const tope = enCarrito >= max;

  return (
    <article
      className={clsx(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-bruma bg-papel transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-etiqueta/40 hover:shadow-[0_12px_30px_-12px_rgb(10_45_79_/_0.25)]",
        sinStock && "opacity-90",
      )}
    >
      <button
        type="button"
        onClick={() => onVer(producto)}
        className="relative block aspect-square w-full overflow-hidden bg-papel p-3"
        aria-label={`Ver detalle de ${producto.nombre}`}
      >
        <FotoProducto
          url={producto.imagen_url}
          nombre={producto.nombre}
          prioridad={prioridad}
          className={clsx("rounded-2xl transition-transform duration-300 group-hover:scale-[1.03]", sinStock && "grayscale-[60%]")}
        />
        <span className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {producto.mas_vendido ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-tinta px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-papel">
              <Flame className="size-3.5 text-etiqueta-fuerte" aria-hidden />
              Más vendido
            </span>
          ) : null}
          {producto.destacado ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-etiqueta px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-tinta-profunda">
              <Star className="size-3.5" aria-hidden />
              Destacado
            </span>
          ) : null}
        </span>
      </button>

      <div className={clsx("flex flex-1 flex-col gap-2 px-4 pb-4", compacta ? "pt-1" : "pt-2")}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-etiqueta-oscura">{producto.categoria}</p>
        <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug md:text-base">
          <button type="button" onClick={() => onVer(producto)} className="text-left hover:underline">
            {producto.nombre}
          </button>
        </h3>
        {producto.descripcion && !compacta ? (
          <p className="line-clamp-2 text-sm leading-snug text-humo">{producto.descripcion}</p>
        ) : null}

        <div className="mt-auto space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Precio precio={producto.precio} anterior={producto.precio_anterior} />
            <EstadoStockChip estado={producto.estado_stock} />
          </div>

          {sinStock ? (
            <button
              type="button"
              disabled
              className="h-11 w-full cursor-not-allowed rounded-control bg-bruma/70 text-sm font-bold text-humo"
            >
              Sin stock
            </button>
          ) : enCarrito > 0 ? (
            <div className="flex h-11 items-center justify-between rounded-control border-2 border-tinta bg-papel">
              <button
                type="button"
                onClick={() => onCambiar(producto, enCarrito - 1)}
                aria-label={`Quitar una unidad de ${producto.nombre}`}
                className="grid h-full w-11 place-items-center rounded-l-control text-tinta transition-colors hover:bg-durazno"
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <span className="text-sm font-bold tabular-nums" aria-live="polite">
                {enCarrito}
                <span className="sr-only sm:not-sr-only"> en el carrito</span>
              </span>
              <button
                type="button"
                onClick={() => onAgregar(producto)}
                disabled={tope}
                aria-label={`Agregar otra unidad de ${producto.nombre}`}
                title={tope ? `Máximo disponible: ${max}` : undefined}
                className="grid h-full w-11 place-items-center rounded-r-control text-tinta transition-colors hover:bg-durazno disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAgregar(producto)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-control bg-tinta text-sm font-bold text-papel transition-colors hover:bg-tinta-suave active:scale-[0.98]"
            >
              <ShoppingCart className="size-4 shrink-0" aria-hidden />
              Agregar<span className="sr-only sm:not-sr-only"> al carrito</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
