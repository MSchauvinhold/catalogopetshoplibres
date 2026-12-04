import { cotizar } from "@/lib/catalogo-servidor";
import { ipDe, leerJson, permitido } from "@/lib/limite";
import { limpiarItems, validarZona } from "@/lib/pedido";
import type { Cotizacion } from "@/lib/tipos";

/**
 * Valida el carrito contra el inventario (precio, stock, publicación) y calcula el delivery
 * configurado. No guarda nada ni toca el stock.
 * Body: { items: [{ producto_id, cantidad }], zona: "Centro" | "Barrio" | null }
 */
export async function POST(request: Request) {
  if (!permitido(`cotizar:${ipDe(request)}`, 30)) {
    return Response.json({ error: "demasiados_intentos" }, { status: 429 });
  }
  const cuerpo = await leerJson(request);
  const datos = typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as Record<string, unknown>) : {};
  const items = limpiarItems(datos.items);
  if (!items) return Response.json({ error: "item_invalido" }, { status: 400 });
  const zona = datos.zona == null ? null : validarZona(datos.zona);
  if (datos.zona != null && !zona) return Response.json({ error: "zona_invalida" }, { status: 400 });

  const r = await cotizar(items, zona);
  if (!r.ok) return Response.json({ error: r.motivo === "sin_conexion" ? "sin_conexion" : "error" }, { status: 503 });
  // Solo lo que el navegador necesita (sin el número receptor).
  const c = r.datos;
  const cotizacion: Cotizacion = {
    ok: c.ok,
    error: c.error,
    problemas: c.problemas,
    lineas: c.lineas,
    subtotal: c.subtotal,
    delivery: c.delivery,
    total: c.total,
    zona: c.zona,
  };
  const status = cotizacion.ok || cotizacion.error === "carrito_con_cambios" ? 200 : 422;
  return Response.json(cotizacion, { status });
}
