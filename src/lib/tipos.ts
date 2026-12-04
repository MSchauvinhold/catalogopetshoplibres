/**
 * Tipos del catálogo. Espejo de lo que devuelven las funciones SQL catalogo_publico() y
 * catalogo_cotizar() (supabase/migrations/20261125120000_catalogo_web.sql).
 */

export type EstadoStock = "disponible" | "ultimas" | "sin_stock";

/** Zonas de envío. "Barrio" usa el precio delivery_barrios del inventario. */
export const ZONAS = ["Centro", "Barrio"] as const;
export type Zona = (typeof ZONAS)[number];

export const MEDIOS_PAGO = ["Efectivo", "Transferencia"] as const;
export type MedioPago = (typeof MEDIOS_PAGO)[number];

export const NOMBRE_MEDIO_PAGO: Record<MedioPago, string> = {
  Efectivo: "Efectivo",
  Transferencia: "Transferencia bancaria",
};

export interface ProductoCatalogo {
  /** Id real del producto en el inventario. */
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string | null;
  precio: number;
  /** Solo viene si es mayor al precio actual (promoción). */
  precio_anterior: number | null;
  imagen_url: string | null;
  mas_vendido: boolean;
  destacado: boolean;
  orden: number | null;
  /** Unidades enteras disponibles según el stock del inventario. */
  unidades: number;
  estado_stock: EstadoStock;
}

export interface AjustesPublicos {
  nombre_comercial: string;
  whatsapp: string | null;
  direccion: string | null;
  horarios: string | null;
  informacion: string | null;
  banner_titulo: string | null;
  banner_subtitulo: string | null;
  banner_imagen_url: string | null;
}

export interface DatosCatalogo {
  activo: boolean;
  ajustes: AjustesPublicos;
  /** null = no está configurado en el inventario. */
  delivery: Record<Zona, number | null>;
  productos: ProductoCatalogo[];
}

export type TipoProblema = "no_disponible" | "sin_stock" | "stock_insuficiente";

export interface ProblemaCarrito {
  producto_id: string;
  nombre: string | null;
  tipo: TipoProblema;
  disponibles: number;
}

export interface LineaCotizada {
  producto_id: string;
  nombre: string;
  precio_unitario: number;
  cantidad: number;
  subtotal: number;
  disponibles: number;
}

export interface Cotizacion {
  ok: boolean;
  error: string | null;
  problemas: ProblemaCarrito[];
  lineas: LineaCotizada[];
  subtotal: number;
  delivery: number;
  total: number;
  zona: Zona | null;
}

export interface ItemCarrito {
  id: string;
  cantidad: number;
}

/** Máximo de unidades de un mismo producto por pedido (además del stock). */
export const MAXIMO_POR_PRODUCTO = 99;
