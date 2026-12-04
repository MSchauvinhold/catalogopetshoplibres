import { normalizarBusqueda } from "./texto";
import type { ProductoCatalogo } from "./tipos";

/** Filtros y orden del catálogo. Corren sobre los productos reales ya cargados (sin ir al servidor). */

export const ORDENES = {
  destacados: "Destacados primero",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
  nombre: "Nombre (A-Z)",
} as const;
export type Orden = keyof typeof ORDENES;

export interface Filtros {
  busqueda: string;
  categoria: string | null;
  soloDisponibles: boolean;
}

/** Busca por nombre, descripción y categoría; todas las palabras tienen que aparecer. */
export function filtrar(productos: ProductoCatalogo[], f: Filtros): ProductoCatalogo[] {
  const palabras = normalizarBusqueda(f.busqueda).split(" ").filter(Boolean);
  return productos.filter((p) => {
    if (f.categoria && p.categoria !== f.categoria) return false;
    if (f.soloDisponibles && p.estado_stock === "sin_stock") return false;
    if (palabras.length === 0) return true;
    const texto = normalizarBusqueda(`${p.nombre} ${p.descripcion ?? ""} ${p.categoria}`);
    return palabras.every((w) => texto.includes(w));
  });
}

const porNombre = (a: ProductoCatalogo, b: ProductoCatalogo) => a.nombre.localeCompare(b.nombre, "es");
// Los que no tienen stock van al final en cualquier orden: se ven, pero no estorban.
const conStockPrimero = (a: ProductoCatalogo, b: ProductoCatalogo) =>
  Number(a.estado_stock === "sin_stock") - Number(b.estado_stock === "sin_stock");

export function ordenar(productos: ProductoCatalogo[], orden: Orden): ProductoCatalogo[] {
  const copia = [...productos];
  switch (orden) {
    case "precio_asc":
      return copia.sort((a, b) => conStockPrimero(a, b) || a.precio - b.precio || porNombre(a, b));
    case "precio_desc":
      return copia.sort((a, b) => conStockPrimero(a, b) || b.precio - a.precio || porNombre(a, b));
    case "nombre":
      return copia.sort((a, b) => conStockPrimero(a, b) || porNombre(a, b));
    default:
      return copia.sort(
        (a, b) =>
          conStockPrimero(a, b) ||
          Number(b.destacado) - Number(a.destacado) ||
          Number(b.mas_vendido) - Number(a.mas_vendido) ||
          (a.orden ?? 10_000) - (b.orden ?? 10_000) ||
          porNombre(a, b),
      );
  }
}

/** Categorías con al menos un producto publicado, en orden alfabético. */
export function categoriasDe(productos: ProductoCatalogo[]): { nombre: string; cantidad: number }[] {
  const mapa = new Map<string, number>();
  for (const p of productos) mapa.set(p.categoria, (mapa.get(p.categoria) ?? 0) + 1);
  return [...mapa.entries()]
    .map(([nombre, cantidad]) => ({ nombre, cantidad }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
