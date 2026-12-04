import { createClient as crear } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./config";

/** Etiqueta de caché de los datos públicos del catálogo (se invalida al guardar en /admin). */
export const ETIQUETA_CATALOGO = "catalogo";
/** Segundos que la portada puede mostrar datos cacheados antes de volver a consultar. */
export const SEGUNDOS_CACHE = 30;

/**
 * Cliente ANÓNIMO para el catálogo público (solo servidor). Sin sesión ni cookies: con la clave
 * anon solo puede ejecutar catalogo_publico() y catalogo_cotizar(). No ve tablas ni costos.
 *
 * "cacheable": para la portada (se reutiliza unos segundos; el pedido se valida igual al final).
 * "fresco": para validar pedidos y refrescar stock, siempre contra la base.
 */
export function clientePublico(modo: "fresco" | "cacheable" = "fresco") {
  return crear(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, init) =>
        fetch(
          url,
          modo === "cacheable"
            ? { ...init, next: { revalidate: SEGUNDOS_CACHE, tags: [ETIQUETA_CATALOGO] } }
            : { ...init, cache: "no-store" },
        ),
    },
  });
}
