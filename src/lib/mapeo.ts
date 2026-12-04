import type {
  AjustesPublicos,
  Cotizacion,
  DatosCatalogo,
  EstadoStock,
  LineaCotizada,
  ProblemaCarrito,
  ProductoCatalogo,
  TipoProblema,
  Zona,
} from "./tipos";

/* Convierte el JSON de las funciones SQL en tipos del catálogo, sin confiar en su forma. */

const num = (v: unknown, def = 0): number => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : def;
};
const numONull = (v: unknown): number | null => (v == null ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const txt = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

const ESTADOS: EstadoStock[] = ["disponible", "ultimas", "sin_stock"];

export function aProducto(f: unknown): ProductoCatalogo | null {
  const o = obj(f);
  if (typeof o.id !== "string" || typeof o.nombre !== "string") return null;
  const estado = ESTADOS.includes(o.estado_stock as EstadoStock) ? (o.estado_stock as EstadoStock) : "sin_stock";
  return {
    id: o.id,
    nombre: o.nombre,
    categoria: txt(o.categoria) ?? "Otros",
    descripcion: txt(o.descripcion),
    precio: num(o.precio),
    precio_anterior: numONull(o.precio_anterior),
    imagen_url: txt(o.imagen_url),
    mas_vendido: o.mas_vendido === true,
    destacado: o.destacado === true,
    orden: numONull(o.orden),
    unidades: Math.max(0, Math.floor(num(o.unidades))),
    estado_stock: estado,
  };
}

export function aDatosCatalogo(f: unknown): DatosCatalogo {
  const o = obj(f);
  const a = obj(o.ajustes);
  const d = obj(o.delivery);
  const ajustes: AjustesPublicos = {
    nombre_comercial: txt(a.nombre_comercial) ?? "Libres Pet Shop",
    whatsapp: txt(a.whatsapp),
    direccion: txt(a.direccion),
    horarios: txt(a.horarios),
    informacion: txt(a.informacion),
    banner_titulo: txt(a.banner_titulo),
    banner_subtitulo: txt(a.banner_subtitulo),
    banner_imagen_url: txt(a.banner_imagen_url),
  };
  const productos = Array.isArray(o.productos)
    ? o.productos.map(aProducto).filter((p): p is ProductoCatalogo => p !== null)
    : [];
  return {
    activo: o.activo === true,
    ajustes,
    delivery: { Centro: numONull(d.Centro), Barrio: numONull(d.Barrio) },
    productos,
  };
}

const TIPOS: TipoProblema[] = ["no_disponible", "sin_stock", "stock_insuficiente"];

export function aCotizacion(f: unknown): Cotizacion {
  const o = obj(f);
  const problemas: ProblemaCarrito[] = Array.isArray(o.problemas)
    ? o.problemas.map((p) => {
        const x = obj(p);
        return {
          producto_id: String(x.producto_id ?? ""),
          nombre: txt(x.nombre),
          tipo: TIPOS.includes(x.tipo as TipoProblema) ? (x.tipo as TipoProblema) : "no_disponible",
          disponibles: Math.max(0, Math.floor(num(x.disponibles))),
        };
      })
    : [];
  const lineas: LineaCotizada[] = Array.isArray(o.lineas)
    ? o.lineas.map((l) => {
        const x = obj(l);
        return {
          producto_id: String(x.producto_id ?? ""),
          nombre: String(x.nombre ?? ""),
          precio_unitario: num(x.precio_unitario),
          cantidad: Math.floor(num(x.cantidad)),
          subtotal: num(x.subtotal),
          disponibles: Math.floor(num(x.disponibles)),
        };
      })
    : [];
  const zona = o.zona === "Centro" || o.zona === "Barrio" ? (o.zona as Zona) : null;
  return {
    ok: o.ok === true,
    error: txt(o.error),
    problemas,
    lineas,
    subtotal: num(o.subtotal),
    delivery: num(o.delivery),
    total: num(o.total),
    zona,
  };
}

/** Mensajes para el cliente según el código de error de catalogo_cotizar(). */
export function textoError(codigo: string | null | undefined): string {
  switch (codigo) {
    case "catalogo_inactivo":
      return "El catálogo no está recibiendo pedidos en este momento.";
    case "carrito_vacio":
      return "Tu carrito está vacío.";
    case "demasiados_productos":
      return "El pedido tiene demasiados productos distintos. Dividilo en dos pedidos.";
    case "zona_invalida":
      return "La zona de entrega no es válida.";
    case "delivery_no_configurado":
      return "El costo de envío para esa zona no está configurado. Elegí retiro en el local o escribinos por WhatsApp.";
    case "item_invalido":
    case "item_duplicado":
      return "Hay un problema con los productos del carrito. Revisalo y probá de nuevo.";
    case "carrito_con_cambios":
      return "Algunos productos cambiaron de disponibilidad. Actualizamos tu carrito.";
    case "whatsapp_no_configurado":
      return "El comercio todavía no configuró su WhatsApp para recibir pedidos.";
    case "demasiados_intentos":
      return "Hiciste muchos intentos seguidos. Esperá un minuto y probá de nuevo.";
    case "sin_conexion":
      return "No pudimos conectarnos. Revisá tu internet y probá de nuevo.";
    default:
      return "No pudimos procesar el pedido. Probá de nuevo en unos segundos.";
  }
}
