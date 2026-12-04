import { Flame, ShoppingCart, Star } from "lucide-react";
import { maximoPermitido } from "@/lib/carrito";
import type { ProductoCatalogo } from "@/lib/tipos";
import { Dialogo } from "../ui/dialogo";
import { EstadoStockChip, FotoProducto, Precio } from "./piezas";

export function DetalleProducto({
  producto,
  enCarrito,
  onCerrar,
  onAgregar,
  onIrAlCarrito,
}: {
  producto: ProductoCatalogo | null;
  enCarrito: number;
  onCerrar: () => void;
  onAgregar: (p: ProductoCatalogo) => void;
  onIrAlCarrito: () => void;
}) {
  const max = producto ? maximoPermitido(producto) : 0;

  // Las acciones van en la barra de abajo del diálogo: en el celular quedan siempre a la vista.
  const pie = producto ? (
    max === 0 ? (
      <p className="rounded-2xl bg-frambuesa-claro p-3 text-center text-sm font-semibold text-frambuesa">
        Este producto no tiene stock en este momento.
      </p>
    ) : (
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="button"
          onClick={() => onAgregar(producto)}
          disabled={enCarrito >= max}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-control bg-tinta px-4 py-3 font-bold text-papel transition-colors hover:bg-tinta-suave disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ShoppingCart className="size-5 shrink-0" aria-hidden />
          {enCarrito >= max ? `Tenés el máximo disponible (${max})` : "Agregar al carrito"}
        </button>
        {enCarrito > 0 ? (
          <button
            type="button"
            onClick={onIrAlCarrito}
            className="min-h-11 rounded-control px-4 text-sm font-bold text-tinta hover:bg-durazno"
          >
            Ver carrito ({enCarrito} {enCarrito === 1 ? "unidad" : "unidades"})
          </button>
        ) : null}
      </div>
    )
  ) : undefined;

  return (
    <Dialogo abierto={producto !== null} onCerrar={onCerrar} titulo={producto?.nombre ?? ""} ancho="xl" pie={pie}>
      {producto ? (
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          <div className="mx-auto aspect-square w-full max-w-[min(100%,42dvh)] overflow-hidden rounded-3xl border border-bruma bg-papel p-3 md:max-w-none md:p-4">
            <FotoProducto url={producto.imagen_url} nombre={producto.nombre} pixeles={900} className="rounded-2xl" />
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-durazno px-3 py-1 text-xs font-bold uppercase tracking-wide text-etiqueta-oscura">
                {producto.categoria}
              </span>
              {producto.mas_vendido ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-tinta px-3 py-1 text-xs font-bold uppercase text-papel">
                  <Flame className="size-3.5 text-etiqueta-fuerte" aria-hidden />
                  Más vendido
                </span>
              ) : null}
              {producto.destacado ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-etiqueta px-3 py-1 text-xs font-bold uppercase text-tinta-profunda">
                  <Star className="size-3.5" aria-hidden />
                  Destacado
                </span>
              ) : null}
            </div>
            <Precio precio={producto.precio} anterior={producto.precio_anterior} grande />
            <EstadoStockChip estado={producto.estado_stock} className="self-start" />
            {producto.descripcion ? (
              <p className="whitespace-pre-line leading-relaxed text-humo">{producto.descripcion}</p>
            ) : (
              <p className="text-humo">Consultanos por WhatsApp si tenés dudas sobre este producto.</p>
            )}
          </div>
        </div>
      ) : null}
    </Dialogo>
  );
}
