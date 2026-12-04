import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import { maximoPermitido, type LineaCarrito } from "@/lib/carrito";
import { formatCentavos, formatPesos } from "@/lib/dinero";
import { Dialogo } from "../ui/dialogo";
import { EstadoStockChip, FotoProducto } from "./piezas";

export function PanelCarrito({
  abierto,
  onCerrar,
  lineas,
  subtotalCentavos,
  onCambiar,
  onQuitar,
  onVaciar,
  onFinalizar,
  hayEnvio,
}: {
  abierto: boolean;
  onCerrar: () => void;
  lineas: LineaCarrito[];
  subtotalCentavos: number;
  onCambiar: (id: string, cantidad: number) => void;
  onQuitar: (id: string) => void;
  onVaciar: () => void;
  onFinalizar: () => void;
  hayEnvio: boolean;
}) {
  const [confirmarVaciar, setConfirmarVaciar] = useState(false);
  const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={() => {
        setConfirmarVaciar(false);
        onCerrar();
      }}
      titulo="Tu carrito"
      subtitulo={lineas.length ? `${unidades} ${unidades === 1 ? "unidad" : "unidades"}` : undefined}
      variante="lateral"
      pie={
        lineas.length ? (
          <div className="space-y-3">
            <dl className="space-y-1.5 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-humo">Subtotal</dt>
                <dd className="font-bold tabular-nums">{formatCentavos(subtotalCentavos)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="flex items-center gap-1.5 text-humo">
                  <Truck className="size-4" aria-hidden />
                  Delivery
                </dt>
                <dd className="text-right text-sm text-humo">
                  {hayEnvio ? "Se calcula según la zona" : "Retiro en el local"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-bruma pt-2">
                <dt className="font-display text-lg font-extrabold">Total</dt>
                <dd className="font-display text-2xl font-extrabold tabular-nums">{formatCentavos(subtotalCentavos)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={onFinalizar}
              className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-control bg-etiqueta py-3.5 text-base font-extrabold text-tinta-profunda transition-colors hover:bg-etiqueta-fuerte"
            >
              Finalizar pedido
              <ArrowRight className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onCerrar}
              className="h-10 w-full text-sm font-semibold text-tinta hover:underline"
            >
              Seguir comprando
            </button>
          </div>
        ) : undefined
      }
    >
      {lineas.length === 0 ? (
        <div className="grid h-full place-items-center py-16 text-center">
          <div>
            <span className="mx-auto grid size-20 place-items-center rounded-full bg-durazno">
              <ShoppingBag className="size-9 text-etiqueta-oscura" aria-hidden />
            </span>
            <p className="mt-5 font-display text-lg font-bold">Tu carrito está vacío</p>
            <p className="mt-1 text-sm text-humo">Agregá productos del catálogo para armar tu pedido.</p>
            <button
              type="button"
              onClick={onCerrar}
              className="mt-6 inline-flex h-11 items-center rounded-full bg-tinta px-5 text-sm font-bold text-papel hover:bg-tinta-suave"
            >
              Ver productos
            </button>
          </div>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-bruma">
            {lineas.map(({ producto, cantidad, subtotalCentavos: sub }) => {
              const max = maximoPermitido(producto);
              return (
                <li key={producto.id} className="flex gap-3 py-4 first:pt-0">
                  <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-bruma bg-papel p-1.5 sm:size-20">
                    <FotoProducto url={producto.imagen_url} nombre={producto.nombre} pixeles={160} className="rounded-xl" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 font-semibold leading-snug">{producto.nombre}</p>
                      <button
                        type="button"
                        onClick={() => onQuitar(producto.id)}
                        aria-label={`Eliminar ${producto.nombre} del carrito`}
                        className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-lg text-humo hover:bg-frambuesa-claro hover:text-frambuesa"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                    <p className="mt-0.5 text-sm text-humo tabular-nums">
                      {formatPesos(producto.precio)} x {cantidad} = <span className="font-bold text-tinta">{formatCentavos(sub)}</span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex h-10 items-center rounded-full border border-bruma">
                        <button
                          type="button"
                          onClick={() => onCambiar(producto.id, cantidad - 1)}
                          aria-label={`Quitar una unidad de ${producto.nombre}`}
                          className="grid size-10 place-items-center rounded-l-full hover:bg-durazno"
                        >
                          <Minus className="size-3.5" aria-hidden />
                        </button>
                        <span className="min-w-8 text-center text-sm font-bold tabular-nums">{cantidad}</span>
                        <button
                          type="button"
                          onClick={() => onCambiar(producto.id, cantidad + 1)}
                          disabled={cantidad >= max}
                          aria-label={`Agregar una unidad de ${producto.nombre}`}
                          className="grid size-10 place-items-center rounded-r-full hover:bg-durazno disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Plus className="size-3.5" aria-hidden />
                        </button>
                      </div>
                      {producto.estado_stock === "ultimas" ? <EstadoStockChip estado="ultimas" /> : null}
                    </div>
                    {cantidad >= max ? (
                      <p className="mt-1 text-xs font-semibold text-ambar">Máximo disponible: {max}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 border-t border-bruma pt-4">
            {confirmarVaciar ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-frambuesa-claro p-3 text-sm">
                <span className="font-semibold text-frambuesa">¿Vaciar todo el carrito?</span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmarVaciar(false)}
                    className="h-9 rounded-full px-3 font-semibold text-tinta hover:bg-papel"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onVaciar();
                      setConfirmarVaciar(false);
                    }}
                    className="h-9 rounded-full bg-frambuesa px-4 font-bold text-papel"
                  >
                    Sí, vaciar
                  </button>
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmarVaciar(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-humo hover:text-frambuesa"
              >
                <Trash2 className="size-4" aria-hidden />
                Vaciar carrito
              </button>
            )}
          </div>
        </>
      )}
    </Dialogo>
  );
}
