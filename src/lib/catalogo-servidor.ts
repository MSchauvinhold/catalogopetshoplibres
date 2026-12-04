import { unstable_rethrow } from "next/navigation";
import { aCotizacion, aDatosCatalogo } from "./mapeo";
import { clientePublico } from "./supabase/publico";
import { isSupabaseConfigured } from "./supabase/config";
import type { Cotizacion, DatosCatalogo, ItemCarrito, Zona } from "./tipos";

/**
 * Acceso a los datos del inventario desde el servidor del catálogo. Solo usa las dos
 * funciones públicas de la base (catalogo_publico / catalogo_cotizar): el catálogo nunca
 * lee tablas directamente ni escribe stock.
 */

export type Resultado<T> = { ok: true; datos: T } | { ok: false; motivo: "sin_configurar" | "sin_conexion" | "error" };

export interface CotizacionServidor extends Cotizacion {
  /** Número receptor configurado en el panel (null si falta). Nunca se manda al navegador. */
  whatsapp: string | null;
  nombreComercial: string;
}

export async function obtenerCatalogo(modo: "fresco" | "cacheable" = "fresco"): Promise<Resultado<DatosCatalogo>> {
  if (!isSupabaseConfigured) return { ok: false, motivo: "sin_configurar" };
  try {
    // GET: es una función de solo lectura y así la respuesta se puede cachear.
    const { data, error } = await clientePublico(modo).rpc("catalogo_publico", undefined, { get: true });
    if (error) {
      console.error("catalogo_publico:", error.message);
      return { ok: false, motivo: "error" };
    }
    return { ok: true, datos: aDatosCatalogo(data) };
  } catch (e) {
    unstable_rethrow(e);
    console.error("catalogo_publico (red):", e);
    return { ok: false, motivo: "sin_conexion" };
  }
}

export async function cotizar(items: ItemCarrito[], zona: Zona | null): Promise<Resultado<CotizacionServidor>> {
  if (!isSupabaseConfigured) return { ok: false, motivo: "sin_configurar" };
  try {
    const { data, error } = await clientePublico().rpc("catalogo_cotizar", {
      p_items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })),
      p_zona: zona,
    });
    if (error) {
      console.error("catalogo_cotizar:", error.message);
      return { ok: false, motivo: "error" };
    }
    const whatsapp = typeof data?.whatsapp === "string" && data.whatsapp ? data.whatsapp : null;
    const nombreComercial =
      typeof data?.nombre_comercial === "string" && data.nombre_comercial ? data.nombre_comercial : "Libres Pet Shop";
    return { ok: true, datos: { ...aCotizacion(data), whatsapp, nombreComercial } };
  } catch (e) {
    unstable_rethrow(e);
    console.error("catalogo_cotizar (red):", e);
    return { ok: false, motivo: "sin_conexion" };
  }
}
