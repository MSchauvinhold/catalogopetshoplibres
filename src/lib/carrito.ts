import { subtotalCentavos } from "./dinero";
import { MAXIMO_POR_PRODUCTO, type ItemCarrito, type ProblemaCarrito, type ProductoCatalogo } from "./tipos";

/**
 * Lógica pura del carrito. El carrito solo guarda id y cantidad: el nombre, el precio y el
 * stock se leen SIEMPRE del catálogo vigente, así un precio viejo guardado en el navegador
 * nunca llega al pedido.
 */

export function maximoPermitido(p: Pick<ProductoCatalogo, "unidades" | "estado_stock">): number {
  if (p.estado_stock === "sin_stock") return 0;
  return Math.max(0, Math.min(p.unidades, MAXIMO_POR_PRODUCTO));
}

/** Suma `cantidad` unidades (sin pasar el stock). Devuelve los ítems nuevos y cuántas se sumaron. */
export function agregar(
  items: ItemCarrito[],
  producto: Pick<ProductoCatalogo, "id" | "unidades" | "estado_stock">,
  cantidad = 1,
): { items: ItemCarrito[]; agregadas: number } {
  const max = maximoPermitido(producto);
  const actual = items.find((i) => i.id === producto.id)?.cantidad ?? 0;
  const nueva = Math.min(max, actual + cantidad);
  const agregadas = Math.max(0, nueva - actual);
  if (agregadas === 0) return { items, agregadas: 0 };
  return {
    items: actual > 0 ? items.map((i) => (i.id === producto.id ? { ...i, cantidad: nueva } : i)) : [...items, { id: producto.id, cantidad: nueva }],
    agregadas,
  };
}

/** Fija la cantidad (0 = quitar). */
export function fijarCantidad(items: ItemCarrito[], id: string, cantidad: number, max = MAXIMO_POR_PRODUCTO): ItemCarrito[] {
  const c = Math.max(0, Math.min(Math.floor(cantidad), max, MAXIMO_POR_PRODUCTO));
  if (c === 0) return items.filter((i) => i.id !== id);
  return items.map((i) => (i.id === id ? { ...i, cantidad: c } : i));
}

export function quitar(items: ItemCarrito[], id: string): ItemCarrito[] {
  return items.filter((i) => i.id !== id);
}

export function contarUnidades(items: ItemCarrito[]): number {
  return items.reduce((s, i) => s + i.cantidad, 0);
}

export interface LineaCarrito {
  producto: ProductoCatalogo;
  cantidad: number;
  subtotalCentavos: number;
}

/** Une el carrito con el catálogo vigente. Ignora ids que ya no están publicados. */
export function lineasDe(items: ItemCarrito[], porId: Map<string, ProductoCatalogo>): LineaCarrito[] {
  const lineas: LineaCarrito[] = [];
  for (const it of items) {
    const producto = porId.get(it.id);
    if (!producto) continue;
    lineas.push({ producto, cantidad: it.cantidad, subtotalCentavos: subtotalCentavos(producto.precio, it.cantidad) });
  }
  return lineas;
}

export function subtotalDe(lineas: LineaCarrito[]): number {
  return lineas.reduce((s, l) => s + l.subtotalCentavos, 0);
}

export interface Ajuste {
  nombre: string;
  texto: string;
}

/**
 * Ajusta el carrito al catálogo vigente (al abrir la página o al recibir datos nuevos):
 * quita lo que ya no se publica o no tiene stock y baja cantidades que pasan el stock.
 */
export function ajustarAlCatalogo(
  items: ItemCarrito[],
  porId: Map<string, ProductoCatalogo>,
): { items: ItemCarrito[]; ajustes: Ajuste[] } {
  const ajustes: Ajuste[] = [];
  const nuevos: ItemCarrito[] = [];
  for (const it of items) {
    const p = porId.get(it.id);
    if (!p) {
      ajustes.push({ nombre: "Un producto", texto: "ya no está disponible y se quitó del carrito" });
      continue;
    }
    const max = maximoPermitido(p);
    if (max === 0) {
      ajustes.push({ nombre: p.nombre, texto: "se quedó sin stock y se quitó del carrito" });
      continue;
    }
    if (it.cantidad > max) {
      ajustes.push({ nombre: p.nombre, texto: `solo tiene ${max} disponibles: se ajustó la cantidad` });
      nuevos.push({ id: it.id, cantidad: max });
      continue;
    }
    nuevos.push(it);
  }
  return { items: nuevos, ajustes };
}

/** Aplica los problemas que informó el servidor al validar el pedido. */
export function aplicarProblemas(
  items: ItemCarrito[],
  problemas: ProblemaCarrito[],
  porId: Map<string, ProductoCatalogo>,
): { items: ItemCarrito[]; ajustes: Ajuste[] } {
  let nuevos = items;
  const ajustes: Ajuste[] = [];
  for (const pr of problemas) {
    const nombre = pr.nombre ?? porId.get(pr.producto_id)?.nombre ?? "Un producto";
    if (pr.tipo === "stock_insuficiente" && pr.disponibles > 0) {
      nuevos = fijarCantidad(nuevos, pr.producto_id, pr.disponibles);
      ajustes.push({ nombre, texto: `solo tiene ${pr.disponibles} disponibles: se ajustó la cantidad` });
    } else {
      nuevos = quitar(nuevos, pr.producto_id);
      ajustes.push({
        nombre,
        texto: pr.tipo === "sin_stock" ? "se quedó sin stock y se quitó del carrito" : "ya no está disponible y se quitó del carrito",
      });
    }
  }
  return { items: nuevos, ajustes };
}

/** Lee el carrito guardado sin confiar en su contenido. */
export function parsearGuardado(raw: string | null): ItemCarrito[] {
  if (!raw) return [];
  try {
    const datos = JSON.parse(raw) as unknown;
    if (!Array.isArray(datos)) return [];
    const items: ItemCarrito[] = [];
    const vistos = new Set<string>();
    for (const d of datos.slice(0, 60)) {
      if (typeof d !== "object" || d === null) continue;
      const { id, cantidad } = d as Record<string, unknown>;
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || vistos.has(id)) continue;
      if (typeof cantidad !== "number" || !Number.isInteger(cantidad) || cantidad < 1) continue;
      vistos.add(id);
      items.push({ id, cantidad: Math.min(cantidad, MAXIMO_POR_PRODUCTO) });
    }
    return items;
  } catch {
    return [];
  }
}
