import { ArrowRight, Clock, MapPin, MessageCircle, Store, Truck } from "lucide-react";
import { imagenOptimizada } from "@/lib/imagenes";
import type { AjustesPublicos, Zona } from "@/lib/tipos";

/** Banner principal. Título, texto e imagen se configuran en /admin/ajustes. */
export function Banner({ ajustes, delivery }: { ajustes: AjustesPublicos; delivery: Record<Zona, number | null> }) {
  // Solo se anuncian las zonas que tienen precio configurado en el inventario.
  const zonas = [delivery.Centro != null ? "Centro" : null, delivery.Barrio != null ? "barrios" : null].filter(Boolean);
  const titulo = ajustes.banner_titulo ?? "Todo para tu mascota, a un mensaje de distancia";
  const subtitulo =
    ajustes.banner_subtitulo ??
    "Elegí tus productos, armá el pedido y envialo por WhatsApp. Te confirmamos disponibilidad y coordinamos la entrega.";
  const imagen = imagenOptimizada(ajustes.banner_imagen_url, 1200, 900);

  return (
    <section
      id="inicio"
      aria-labelledby="titulo-banner"
      className="sobre-oscuro relative overflow-hidden rounded-[2rem] bg-tinta-profunda text-papel"
    >
      {/* Huellas decorativas */}
      <svg aria-hidden className="absolute -right-10 -top-10 size-72 text-tinta-suave/60" viewBox="0 0 100 100" fill="currentColor">
        <ellipse cx="50" cy="66" rx="20" ry="16" />
        <ellipse cx="26" cy="42" rx="8" ry="11" />
        <ellipse cx="42" cy="28" rx="8" ry="11" />
        <ellipse cx="60" cy="28" rx="8" ry="11" />
        <ellipse cx="76" cy="42" rx="8" ry="11" />
      </svg>
      <div aria-hidden className="absolute -bottom-24 -left-16 size-64 rounded-full bg-etiqueta/15 blur-2xl" />

      <div className="relative grid items-center gap-6 p-6 md:grid-cols-[1.25fr_1fr] md:p-10 lg:p-12">
        <div className="animate-entrar">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-papel/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-etiqueta-fuerte">
            Catálogo online<span className="hidden sm:inline"> · {ajustes.nombre_comercial}</span>
          </p>
          <h1 id="titulo-banner" className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">
            {titulo}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-papel/80 md:text-lg">{subtitulo}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#catalogo"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-etiqueta px-6 font-bold text-tinta-profunda transition-colors hover:bg-etiqueta-fuerte"
            >
              Ver productos
              <ArrowRight className="size-5" aria-hidden />
            </a>
          </div>

          <ul className="mt-7 grid gap-2 text-sm text-papel/85 sm:grid-cols-2">
            <li className="flex items-center gap-2">
              <Store className="size-4 shrink-0 text-etiqueta-fuerte" aria-hidden />
              Retiro en el local sin cargo
            </li>
            {zonas.length > 0 ? (
              <li className="flex items-center gap-2">
                <Truck className="size-4 shrink-0 text-etiqueta-fuerte" aria-hidden />
                Envío a domicilio: {zonas.join(" y ")}
              </li>
            ) : null}
            <li className="flex items-center gap-2">
              <MessageCircle className="size-4 shrink-0 text-etiqueta-fuerte" aria-hidden />
              Pedido por WhatsApp, sin registrarte
            </li>
            {ajustes.horarios ? (
              <li className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-etiqueta-fuerte" aria-hidden />
                <span className="line-clamp-1">{ajustes.horarios}</span>
              </li>
            ) : null}
            {ajustes.direccion ? (
              <li className="flex items-center gap-2 sm:col-span-2">
                <MapPin className="size-4 shrink-0 text-etiqueta-fuerte" aria-hidden />
                {ajustes.direccion}
              </li>
            ) : null}
          </ul>
        </div>

        <div className="relative hidden md:block">
          {imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagen}
              alt=""
              fetchPriority="high"
              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl"
            />
          ) : (
            <div className="relative mx-auto grid aspect-square max-w-sm place-items-center rounded-full bg-papel p-10 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" className="h-auto w-full" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
