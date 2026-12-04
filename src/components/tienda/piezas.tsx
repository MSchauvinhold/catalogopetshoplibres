import clsx from "clsx";
import { Bird, Bone, Cat, Dog, Fish, Gift, PawPrint, Pill, ShoppingBasket, Sparkles, Tag } from "lucide-react";
import { formatPesos, porcentajeDescuento } from "@/lib/dinero";
import { iniciales, imagenOptimizada } from "@/lib/imagenes";
import { normalizarBusqueda } from "@/lib/texto";
import type { EstadoStock } from "@/lib/tipos";

/** Foto del producto, o un recuadro con sus iniciales si todavía no tiene. */
export function FotoProducto({
  url,
  nombre,
  pixeles = 480,
  className,
  prioridad = false,
}: {
  url: string | null;
  nombre: string;
  pixeles?: number;
  className?: string;
  prioridad?: boolean;
}) {
  const src = imagenOptimizada(url, pixeles);
  if (!src) {
    return (
      <div
        aria-hidden
        className={clsx(
          "grid size-full place-items-center bg-gradient-to-br from-durazno to-durazno-suave font-display text-3xl font-extrabold text-tinta/60",
          className,
        )}
      >
        <span className="flex flex-col items-center gap-1">
          <PawPrint className="size-7 text-etiqueta/70" />
          {iniciales(nombre)}
        </span>
      </div>
    );
  }
  return (
    // Cloudinary ya entrega la foto optimizada (formato y calidad automáticos).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={nombre}
      loading={prioridad ? "eager" : "lazy"}
      fetchPriority={prioridad ? "high" : "auto"}
      decoding="async"
      width={pixeles}
      height={pixeles}
      className={clsx("size-full object-contain", className)}
    />
  );
}

const ESTADOS: Record<EstadoStock, { texto: string; clase: string; punto: string }> = {
  disponible: { texto: "Disponible", clase: "bg-pasto-claro text-pasto", punto: "bg-pasto" },
  ultimas: { texto: "Últimas unidades", clase: "bg-ambar-claro text-ambar", punto: "bg-etiqueta" },
  sin_stock: { texto: "Sin stock", clase: "bg-frambuesa-claro text-frambuesa", punto: "bg-frambuesa" },
};

export function EstadoStockChip({ estado, className }: { estado: EstadoStock; className?: string }) {
  const e = ESTADOS[estado];
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", e.clase, className)}>
      <span className={clsx("size-1.5 rounded-full", e.punto)} aria-hidden />
      {e.texto}
    </span>
  );
}

export function Precio({
  precio,
  anterior,
  grande = false,
}: {
  precio: number;
  anterior: number | null;
  grande?: boolean;
}) {
  const descuento = porcentajeDescuento(precio, anterior);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={clsx("font-display font-extrabold tracking-tight tabular-nums text-tinta", grande ? "text-3xl" : "text-xl")}>
        {formatPesos(precio)}
      </span>
      {descuento && anterior ? (
        <>
          <span className="text-sm text-humo line-through tabular-nums">
            <span className="sr-only">Antes </span>
            {formatPesos(anterior)}
          </span>
          <span className="rounded-md bg-etiqueta px-1.5 py-0.5 text-xs font-extrabold text-tinta-profunda">-{descuento}%</span>
        </>
      ) : null}
    </div>
  );
}

/** Ícono según el nombre de la categoría (las categorías son texto libre del inventario). */
export function IconoCategoria({ categoria, className }: { categoria: string; className?: string }) {
  const c = normalizarBusqueda(categoria);
  const Icono = /gat|felin/.test(c)
    ? Cat
    : /perr|can/.test(c)
      ? Dog
      : /aliment|balance|comida|snack|golos|premio/.test(c)
        ? Bone
        : /higien|arena|sanit|limpi|piedra|shampoo|piel/.test(c)
          ? Sparkles
          : /accesor|juguet|correa|collar|cama|ropa/.test(c)
            ? Gift
            : /pez|pec|acuar/.test(c)
              ? Fish
              : /ave|pajar|loro/.test(c)
                ? Bird
                : /salud|farma|medic|antipulg|vacun/.test(c)
                  ? Pill
                  : /promo|ofert/.test(c)
                    ? Tag
                    : /todo/.test(c)
                      ? ShoppingBasket
                      : PawPrint;
  return <Icono className={className} aria-hidden />;
}
